"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import type { FriendLobby, FriendPlayer, FriendsState, Friendship } from "../lib/friends";
import styles from "./friends-panel.module.css";

async function friendsRequest<T>(token: string, command: object): Promise<T> {
  const response = await fetch("/api/friends", {
    method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify(command),
  });
  const value = await response.json();
  if (!response.ok) throw Error(value.error ?? "Le service d’amis est indisponible.");
  return value;
}

export function useFriendsPresence(token?: string) {
  useEffect(() => {
    if (!token) return;
    const heartbeat = () => {
      if (!document.hidden) void friendsRequest(token, { action: "heartbeat" }).catch(() => {});
    };
    heartbeat();
    const interval = window.setInterval(heartbeat, 30_000);
    document.addEventListener("visibilitychange", heartbeat);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", heartbeat);
    };
  }, [token]);
}

function Avatar({ src }: { src: string | null }) {
  return <img alt="" src={src || "/cards/BP1.webp"} onError={event => {
    if (event.currentTarget.getAttribute("src") !== "/cards/BP1.webp") event.currentTarget.src = "/cards/BP1.webp";
  }} />;
}

export function FriendsPanel({ token, deckId, onLobby }: {
  token: string; deckId: string; onLobby: (lobby: FriendLobby) => void;
}) {
  const [snapshot, setSnapshot] = useState<FriendsState>();
  const [term, setTerm] = useState(""), [results, setResults] = useState<FriendPlayer[]>();
  const [busy, setBusy] = useState(false), [error, setError] = useState(""), [message, setMessage] = useState("");
  const [connection, setConnection] = useState(true);
  const generation = useRef(0);
  const refresh = useCallback(async () => {
    const current = ++generation.current;
    try {
      const state = await friendsRequest<FriendsState>(token, { action: "list" });
      if (current === generation.current) { setSnapshot(state); setConnection(true); }
    } catch {
      if (current === generation.current) setConnection(false);
    }
  }, [token]);
  useEffect(() => {
    void refresh();
    const update = () => { if (!document.hidden) void refresh(); };
    const interval = window.setInterval(update, 5_000);
    document.addEventListener("visibilitychange", update);
    return () => {
      ++generation.current;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", update);
    };
  }, [refresh]);

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError(""); setMessage(""); setResults(undefined);
    try {
      const { players } = await friendsRequest<{ players: FriendPlayer[] }>(token, { action: "search", term });
      setResults(players);
    } catch (failure) { setError((failure as Error).message); }
    finally { setBusy(false); }
  }

  async function act(action: string, target: string, confirmation: string) {
    setBusy(true); setError(""); setMessage("");
    try {
      const lobby = await friendsRequest<FriendLobby>(token, { action, target, deckId });
      if (lobby.code || lobby.match) onLobby(lobby);
      setMessage(confirmation);
      await refresh();
    } catch (failure) { setError((failure as Error).message); }
    finally { setBusy(false); }
  }

  function member(friend: Friendship) {
    const { pseudo, status, incoming, online, id } = friend;
    return <li key={id} className={styles.row}>
      <div className={styles.identity}><Avatar src={friend.avatar} /><strong>{pseudo}</strong></div>
      {status === "accepted" ? <>
        <span className={styles.presence} data-online={online && connection}>{!connection ? "Présence inconnue" : online ? "En ligne" : "Hors ligne"}</span>
        <div className={styles.actions}>
          <button disabled={busy} type="button" aria-label={`Inviter ${pseudo} à un duel`} onClick={() => void act("invite", id, `Invitation envoyée à ${pseudo}.`)}>Inviter</button>
          <button disabled={busy} type="button" aria-label={`Retirer ${pseudo} de mes amis`} onClick={() => void act("remove", id, `${pseudo} a été retiré de vos amis.`)}>Retirer</button>
        </div>
      </> : incoming ? <div className={styles.actions}>
        <button disabled={busy} type="button" aria-label={`Accepter la demande de ${pseudo}`} onClick={() => void act("accept", id, `${pseudo} fait partie de vos amis.`)}>Accepter</button>
        <button disabled={busy} type="button" aria-label={`Refuser la demande de ${pseudo}`} onClick={() => void act("decline", id, "Demande refusée.")}>Refuser</button>
      </div> : <>
        <span>{status === "declined" ? "Demande refusée" : "Demande envoyée"}</span>
        <button disabled={busy} type="button" aria-label={status === "declined" ? `Effacer la demande à ${pseudo}` : `Annuler la demande à ${pseudo}`}
          onClick={() => void act("remove", id, status === "declined" ? "Demande effacée." : "Demande annulée.")}>{status === "declined" ? "Effacer" : "Annuler"}</button>
      </>}
    </li>;
  }

  const accepted = snapshot?.friends.filter(friend => friend.status === "accepted") ?? [];
  const requests = snapshot?.friends.filter(friend => friend.status !== "accepted") ?? [];
  return <section className={styles.panel} aria-label="Amis">
    <h3>Amis</h3>
    {!connection && <p role="alert">Le service d’amis est indisponible.</p>}
    {error && <p role="alert">{error}</p>}
    {message && <p role="status">{message}</p>}
    <form onSubmit={search}>
      <label>Pseudo d’un joueur<input value={term} onChange={event => { setTerm(event.target.value); setResults(undefined); }}
        required minLength={2} maxLength={24} disabled={busy} /></label>
      <button disabled={busy || term.trim().length < 2}>Rechercher</button>
    </form>
    {results && (results.length ? <ul aria-label="Résultats de recherche">{results.map(player => <li key={player.id} className={styles.row}>
      <div className={styles.identity}><Avatar src={player.avatar} /><strong>{player.pseudo}</strong></div>
      <button disabled={busy || !snapshot || snapshot.friends.some(friend => friend.player === player.id)} type="button"
        aria-label={`Ajouter ${player.pseudo} comme ami`} onClick={() => void act("request", player.id, `Demande envoyée à ${player.pseudo}.`)}>Ajouter</button>
    </li>)}</ul> : <p>Aucun joueur avec ce pseudo.</p>)}
    {!!snapshot?.invites.length && <>
      <h3>Invitations au duel</h3>
      <ul aria-label="Invitations au duel">{snapshot.invites.map(invite => <li key={invite.id} className={styles.row}>
        <strong>{invite.pseudo}</strong>
        <div className={styles.actions}>
          <button disabled={busy} type="button" aria-label={`Rejoindre le salon de ${invite.pseudo}`}
            onClick={() => void act("joinInvite", invite.id, "")}>Rejoindre</button>
          <button disabled={busy} type="button" aria-label={`Refuser le duel de ${invite.pseudo}`}
            onClick={() => void act("dismissInvite", invite.id, "Invitation refusée.")}>Refuser</button>
        </div>
      </li>)}</ul>
    </>}
    {!!requests.length && <><h3>Demandes d’amitié</h3><ul aria-label="Demandes d’amitié">{requests.map(member)}</ul></>}
    {accepted.length ? <ul aria-label="Liste d’amis">{accepted.map(member)}</ul> :
      connection && <p>{snapshot ? "Aucun ami pour le moment." : "Chargement des amis…"}</p>}
  </section>;
}
