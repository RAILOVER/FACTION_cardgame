"use client";

import { useEffect, useState, type FormEvent } from "react";
import { factions } from "../../lib/catalog";
import { proposalFactions, proposalStatuses, proposalTypes, type AdminProposal, type ProposalStatus } from "../../lib/card-proposals";
import { CardFace } from "../card";
import { ProposalPages } from "../card-creator";

const endpoint = "/api/admin/proposals";
const statuses = Object.entries(proposalStatuses);
const date = (value: string) => new Date(value).toLocaleString("fr-FR");

export default function Admin() {
  const [locked, setLocked] = useState<boolean>(), [faction, setFaction] = useState(""), [type, setType] = useState(""), [status, setStatus] = useState("");
  const [proposals, setProposals] = useState<AdminProposal[]>([]), [count, setCount] = useState(0), [offset, setOffset] = useState(0);
  const [version, setVersion] = useState(0), [busy, setBusy] = useState(false), [loading, setLoading] = useState(true);
  const [error, setError] = useState(""), [message, setMessage] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    const filters = new URLSearchParams({ faction, type, status, offset: String(offset) });
    void fetch(`${endpoint}?${filters}`, { signal: controller.signal }).then(async res => {
      if (res.status === 401) { setLocked(true); setProposals([]); return; }
      if (!res.ok) throw Error("Impossible de charger les propositions.");
      const result = await res.json();
      setLocked(false); setProposals(result.proposals); setCount(result.count);
    }).catch(() => { if (!controller.signal.aborted) setError("Impossible de charger les propositions."); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [faction, type, status, offset, version]);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    const form = event.currentTarget;
    try {
      const res = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: new FormData(form).get("password") }) });
      form.reset();
      if (!res.ok) throw Error((await res.json()).error);
      setVersion(v => v + 1);
    } catch (err) { setError((err as Error).message || "Connexion impossible."); }
    finally { setBusy(false); }
  }

  async function save(id: string, decision: ProposalStatus, comment: string) {
    setError(""); setMessage("");
    try {
      const res = await fetch(endpoint, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, status: decision, comment }) });
      if (res.status === 401) { setLocked(true); setProposals([]); }
      if (!res.ok) throw Error((await res.json()).error);
      setMessage("Décision enregistrée.");
      setVersion(v => v + 1);
    } catch (err) { setError((err as Error).message || "Échec de l’enregistrement."); }
  }

  async function logout() {
    setError(""); setMessage("");
    try {
      const res = await fetch(endpoint, { method: "DELETE" });
      if (!res.ok) throw Error();
      setLocked(true); setProposals([]); setVersion(v => v + 1);
    } catch { setError("Impossible de fermer la session."); }
  }

  return <main className="proposal-admin">
    <section className="e-window">
      <header className="e-window-title"><img src="/ui/decks.webp" alt="" /><h1>Admin · Propositions</h1></header>
      <div className="utility-body">
      {locked === undefined && loading && <p>Chargement…</p>}
      {locked && <form className="proposal-login" onSubmit={login}>
        <label>Mot de passe administrateur<input name="password" type="password" autoComplete="current-password" required maxLength={256} /></label>
        <button className="e-btn-gold" disabled={busy}>Ouvrir l’administration</button>
      </form>}
      {error && <p className="error" role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      {locked === false && <>
        <div className="toolbar">
          <label>Faction<select value={faction} onChange={e => { setFaction(e.target.value); setOffset(0); }}>
            <option value="">Toutes</option>{proposalFactions.map(f => <option key={f} value={f}>{factions[f].name}</option>)}</select></label>
          <label>Type<select value={type} onChange={e => { setType(e.target.value); setOffset(0); }}>
            <option value="">Tous</option>{proposalTypes.map(t => <option key={t}>{t}</option>)}</select></label>
          <label>Statut<select value={status} onChange={e => { setStatus(e.target.value); setOffset(0); }}>
            <option value="">Tous</option>{statuses.map(([s, label]) => <option key={s} value={s}>{label}</option>)}</select></label>
          <button className="e-btn-secondary" onClick={() => void logout()}>Fermer la session</button>
        </div>
        <div className="proposal-list">{loading ? <p>Chargement…</p> : !proposals.length ? <p>Aucune proposition.</p> :
          proposals.map(p => <Review key={`${p.id}:${p.updated_at}`} proposal={p} save={save} />)}</div>
        <ProposalPages offset={offset} count={count} change={setOffset} />
      </>}
      </div>
    </section>
  </main>;
}

function Review({ proposal: p, save }: { proposal: AdminProposal; save: (id: string, status: ProposalStatus, comment: string) => Promise<void> }) {
  const [decision, setDecision] = useState<ProposalStatus>(p.status), [comment, setComment] = useState(p.admin_comment ?? ""), [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    try { await save(p.id, decision, comment); } finally { setBusy(false); }
  }
  return <article aria-label={p.name} className="proposal-review">
    <div>
      <h2>{p.name}</h2>
      <p>Par {p.author?.pseudo ?? "Auteur inconnu"} · <time dateTime={p.created_at}>{date(p.created_at)}</time></p>
      <p>{factions[p.faction].name} · {p.type} · <strong>{proposalStatuses[p.status]}</strong></p>
      {!!p.races.length && <p>Races : {p.races.join(", ")}</p>}
      {!!p.classes.length && <p>Classes : {p.classes.join(", ")}</p>}
      <p className="proposal-note">{p.effect}</p>
      {p.flavor && <p className="proposal-note"><em>{p.flavor}</em></p>}
      <form className="proposal-decision" onSubmit={submit}>
        <label>Décision<select value={decision} onChange={e => setDecision(e.target.value as ProposalStatus)}>
          {p.status === "pending" && <option value="pending" disabled>Choisir…</option>}
          <option value="accepted">Accepter</option><option value="refused">Refuser</option><option value="to_revise">Demander une révision</option>
        </select></label>
        <label>Commentaire<textarea rows={2} maxLength={1000} value={comment} onChange={e => setComment(e.target.value)} /></label>
        <button disabled={busy || decision === "pending"} className="e-btn-gold">Enregistrer la décision</button>
      </form>
    </div>
    <aside className="proposal-preview" aria-label={`Aperçu : ${p.name}`}><CardFace proposal={p} imageUrl={p.imageUrl} expanded /></aside>
  </article>;
}
