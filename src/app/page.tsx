"use client";

import { createClient, type Session, type SupabaseClient } from "@supabase/supabase-js";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { canUse, cards, deckLimit, factions, heroes, starterDecks, validDeck, type Deck, type Faction } from "../lib/catalog";
import type { GameView, Pick } from "../lib/engine";

type Profile = { id: string; pseudo: string; collection: Record<string, number>; decks: Record<string, Deck>; wins: number; coins: number; boosters: number };
type View = GameView & { id: string; version: number; mode: string };
type Lobby = { code?: string; queued?: boolean; match?: string };
type Leader = { pseudo: string; wins: number };
type History = { id: string; mode: string; result: string; reason: string };
const config = { url: process.env.NEXT_PUBLIC_SUPABASE_URL, key: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY };
const nameOf = (id: string) => (heroes[id] ?? cards[id])?.name ?? id;
const tabs = ["Jouer", "Collection", "Decks", "Boosters", "Classement", "Historique"] as const;
type Tab = typeof tabs[number];

function Art({ id }: { id: string }) {
  return <div className="art" style={{ backgroundImage: `url('/cards/${id}.webp'), url('/cards/placeholder.svg')` }} aria-hidden="true" />;
}

function CardTile({ id, count, action }: { id: string; count?: number; action?: React.ReactNode }) {
  const hero = Object.hasOwn(heroes, id) ? heroes[id] : undefined, card = cards[id], entry = hero ?? card;
  return <article className={`card f${entry.faction}`}>
    <header><strong>{entry.name}</strong><small>{hero ? hero.class : card.type}</small></header><Art id={id} />
    <div className="card-body">
      {hero && <div className="stats" aria-label="Caractéristiques"><b title="Attaque">⚔ {hero.amin}–{hero.amax}</b><b title="Défense">⬡ {hero.def}</b><b title="Esprit">✦ {hero.spi}</b><b title="Points de vie">♥ {hero.hp}</b></div>}
      <p>{hero ? hero.ability : card.text}</p>
      {hero && <em>{hero.flavor}</em>}
      <footer>{entry.rarity === "ultra" ? "Ultra rare" : entry.rarity === "rare" ? "Rare" : entry.rarity === "common" ? "Courante" : "Base"}{count !== undefined && <b>×{count}</b>}</footer>
      {action}
    </div>
  </article>;
}

function Auth({ db, report }: { db: SupabaseClient; report: (s: string) => void }) {
  const [signup, setSignup] = useState(false), [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); report("");
    const data = new FormData(e.currentTarget), email = String(data.get("email")), password = String(data.get("password"));
    try {
      const pseudo = String(data.get("pseudo") ?? "").trim();
      if (signup && !/^[\p{L}\p{N}][\p{L}\p{N} _'-]{1,23}$/u.test(pseudo)) { report("Pseudo invalide : 2 à 24 caractères."); return; }
      const result = signup ? await db.auth.signUp({ email, password, options: { data: { pseudo } } }) : await db.auth.signInWithPassword({ email, password });
      if (result.error) report(signup ? "Inscription impossible. Vérifiez vos informations." : "Adresse e-mail ou mot de passe invalide.");
      else if (!result.data.session) report("Un lien de confirmation vous a été envoyé par e-mail.");
    } finally { setBusy(false); }
  }
  return <section className="panel auth">
    <h2>{signup ? "Créer un compte" : "Entrer dans l’arène"}</h2>
    <form onSubmit={submit}>
      {signup && <label>Pseudo<input name="pseudo" autoComplete="nickname" minLength={2} maxLength={24} required /></label>}
      <label>Adresse e-mail<input name="email" type="email" autoComplete="email" required /></label>
      <label>Mot de passe<input name="password" type="password" autoComplete={signup ? "new-password" : "current-password"} minLength={6} required /></label>
      <button className="primary" disabled={busy}>{signup ? "Créer un compte" : "Se connecter"}</button>
    </form>
    <button className="subtle" onClick={() => setSignup(!signup)}>{signup ? "Déjà un compte ? Se connecter" : "Pas encore de compte ? S’inscrire"}</button>
  </section>;
}

function DeckEditor({ profile, call, refresh }: { profile: Profile; call: Api; refresh: () => Promise<void> }) {
  const [deck, setDeck] = useState<Deck>(structuredClone(starterDecks[0])), [id, setId] = useState(""), [busy, setBusy] = useState(false);
  const [faction, setFaction] = useState<Faction>("B");
  const compatible = Object.keys(cards).filter(k => profile.collection[k] && deck.heroes.some(h => canUse(heroes[h], cards[k])));
  const allowed = validDeck(deck, profile.collection);
  function pickHero(h: string) {
    const list = deck.heroes.includes(h) ? deck.heroes.filter(x => x !== h) : deck.heroes.length < 3 ? [...deck.heroes, h] : deck.heroes;
    setDeck({ ...deck, heroes: list, cards: deck.cards.filter(k => list.some(x => canUse(heroes[x], cards[k]))) });
  }
  async function save() {
    setBusy(true);
    try { const res = await call<{ id: string }>({ op: "deck", id, deck }); setId(res.id); await refresh(); }
    finally { setBusy(false); }
  }
  return <section className="panel">
    <h2>Atelier de decks</h2>
    <div className="toolbar">
      <label>Ouvrir un deck<select value={id} onChange={e => { const next = profile.decks[e.target.value] ?? starterDecks[0]; setId(e.target.value); setDeck(structuredClone(next)); setFaction(heroes[next.heroes[0]].faction); }}>
        <option value="">Nouveau</option>{Object.entries(profile.decks).map(([k, d]) => <option key={k} value={k}>{d.name}</option>)}</select></label>
      <label>Faction<select value={faction} onChange={e => { setFaction(e.target.value as Faction); setDeck(structuredClone(starterDecks.find(d => d.heroes[0][0] === e.target.value)!)); if (id.length !== 36) setId(""); }}>
        {Object.entries(factions).map(([k, f]) => <option value={k} key={k}>{f.name}</option>)}</select></label>
      <label>Nom du deck<input value={deck.name} maxLength={40} onChange={e => setDeck({ ...deck, name: e.target.value })} /></label>
    </div>
    <div className="toolbar"><strong>{deck.heroes.length} / 3 personnages</strong>
      {Object.keys(heroes).filter(k => heroes[k].faction === faction && profile.collection[k]).map(h => <button key={h} aria-pressed={deck.heroes.includes(h)} onClick={() => pickHero(h)}>{nameOf(h)}</button>)}</div>
    <h3>{deck.cards.length} / 20 cartes</h3>
    <div className="catalog">{compatible.map(k => {
      const count = deck.cards.filter(c => c === k).length;
      return <CardTile id={k} key={k} count={count} action={<div className="toolbar">
        <button aria-label={`Retirer ${nameOf(k)}`} disabled={!count} onClick={() => setDeck({ ...deck, cards: deck.cards.filter((c, i) => c !== k || i !== deck.cards.indexOf(k)) })}>−</button>
        <button aria-label={`Ajouter ${nameOf(k)}`} disabled={deck.cards.length === 20 || count >= Math.min(deckLimit(k), profile.collection[k])} onClick={() => setDeck({ ...deck, cards: [...deck.cards, k] })}>+</button>
      </div>} />;
    })}</div>
    <div className="toolbar">
      <button className="primary" disabled={!allowed || busy} onClick={() => void save().catch(() => {})}>Enregistrer</button>
      {id.length === 36 && <button disabled={busy} onClick={() => void call({ op: "deleteDeck", id }).then(() => { setId(""); return refresh(); }).catch(() => {})}>Supprimer</button>}
    </div>
  </section>;
}

type Api = <T = unknown>(data: Record<string, unknown>, quiet?: boolean) => Promise<T>;

function Arena({ view: g, call, update, exit, onFinish }: { view: View; call: Api; update: (g: View) => void; exit: () => Promise<void>; onFinish: () => void }) {
  const [own, setOwn] = useState<number>(), [enemy, setEnemy] = useState<number>(), [picks, setPicks] = useState<Pick[]>([]), [drops, setDrops] = useState<number[]>([]);
  const [left, setLeft] = useState(0), [busy, setBusy] = useState(false), [confirm, setConfirm] = useState(false);
  const side = g.side, vs = side === 0 ? 1 : 0, active = side === g.active;
  useEffect(() => {
    const tick = () => setLeft(Math.max(0, Math.ceil((g.deadline - Date.now()) / 1000)));
    tick(); const id = setInterval(tick, 250); return () => clearInterval(id);
  }, [g.deadline]);
  useEffect(() => { if (g.phase === "done") onFinish(); }, [g.phase, onFinish]);
  function act(action: unknown) {
    setBusy(true);
    void call<View>({ op: "act", id: g.id, phase: g.phase, turn: g.turn, action }).then(update).catch(() => {}).finally(() => setBusy(false));
  }
  const line = (s: 0 | 1) => <div className="line" aria-label={s === side ? "Votre ligne" : "Ligne adverse"}>{g.players[s].line.map((f, i) =>
    <button type="button" key={f.id} className={`fighter f${heroes[f.id].faction} ${f.dead ? "dead" : f.tilted ? "tilted" : ""}`}
      aria-pressed={g.phase === "pair" ? i === (s === side ? own : enemy) : g.pair?.[s] === i}
      disabled={g.phase !== "pair" || !active || f.dead || f.tilted || busy}
      onClick={() => s === side ? setOwn(i) : setEnemy(i)}>
      <Art id={f.id} /><strong>{nameOf(f.id)}</strong><span>{f.dead ? "Éliminé" : `♥ ${f.hp}/${heroes[f.id].hp}${f.tilted ? " · Incliné" : ""}`}</span>
      <small>{Object.values(f.attached).map(a => nameOf(a.id)).join(" · ")}</small>
    </button>)}</div>;
  const choices = picks.length === 0 ? g.first : picks.length === 1 ? g.second[picks[0].index] ?? [] : [];
  const candidate = (p: Pick) => {
    if (p.target === undefined) return nameOf(g.hand[p.index]);
    if (g.hand[p.index] === "N05") {
      const attachment = Object.values(g.players[vs].line[g.pair![vs]].attached).find(o => o.serial === p.target);
      return `${nameOf(g.hand[p.index])} → ${attachment ? nameOf(attachment.id) : "Objet"}`;
    }
    const targetSide = g.hand[p.index] === "V07" ? vs : side;
    return `${nameOf(g.hand[p.index])} → ${nameOf(g.players[targetSide].line[p.target].id)}`;
  };
  return <section className="panel arena">
    <div className="toolbar arena-head"><h2>Tour {g.turn}</h2><b>{g.mode === "private" ? "Partie privée" : "Combat"}</b>
      {g.phase !== "done" && <><b>{active ? "Votre initiative" : "Initiative adverse"}</b><time>{left} s</time></>}</div>
    <small>Adversaire : {g.players[vs].handCount} en main · {g.players[vs].deckCount} en pioche · score {g.players[vs].score}</small>
    {line(vs)}<hr />{line(side)}
    <small>Vous : {g.hand.length} en main · {g.players[side].deckCount} en pioche · score {g.players[side].score}</small>
    {g.phase === "done" ? <div className="result"><h2>{g.winner === "draw" ? "Match nul" : g.winner === side ? "Victoire" : "Défaite"}</h2><p>{g.reason}</p>
      <button className="primary" disabled={busy} onClick={() => { setBusy(true); void exit().catch(() => {}).finally(() => setBusy(false)); }}>Retour à l’accueil</button></div> : <>
      {g.phase === "pair" && <div className="toolbar"><p>{active ? "Sélectionnez un personnage sur chaque ligne." : "L’adversaire choisit le duel."}</p>
        {active && <button className="primary" disabled={own === undefined || enemy === undefined || busy} onClick={() => act({ kind: "pair", own, enemy })}>Confirmer le duel</button>}</div>}
      {g.phase === "play" && <><h3>Cartes du duel</h3>
        {g.locked ? <p>Choix verrouillé. En attente de l’adversaire.</p> : <>
          <div className="toolbar">{choices.map(p => <button key={`${p.index}-${p.target}`} disabled={busy} onClick={() => setPicks([...picks, p])}>{candidate(p)}</button>)}</div>
          <p>{picks.length ? picks.map(candidate).join(" puis ") : "Vous pouvez passer ou jouer une carte."}</p>
          <div className="toolbar"><button className="primary" disabled={busy} onClick={() => act({ kind: "play", picks })}>{picks.length ? "Verrouiller les cartes" : "Passer"}</button>
            {picks.length > 0 && <button onClick={() => setPicks([])}>Effacer</button>}</div></>}
      </>}
      {g.phase === "discard" && <><h3>Défausse</h3>{g.locked ? <p>En attente de l’adversaire.</p> : <div className="toolbar">
        {g.hand.map((id, i) => <button key={i} aria-pressed={drops.includes(i)} onClick={() => setDrops(drops.includes(i) ? drops.filter(n => n !== i) : [...drops, i])}>{nameOf(id)}</button>)}
        <button className="primary" disabled={busy} onClick={() => act({ kind: "discard", indices: drops })}>{drops.length ? "Défausser" : "Garder la main"}</button>
      </div>}</>}
      <details className="hand"><summary>Consulter votre main</summary><div className="catalog">{g.hand.map((id, i) => <CardTile key={i} id={id} />)}</div></details>
      <div className="toolbar">{confirm ? <><button disabled={busy} onClick={() => act({ kind: "resign" })}>Confirmer l’abandon</button><button onClick={() => setConfirm(false)}>Continuer</button></> :
        <button className="subtle" onClick={() => setConfirm(true)}>Abandonner</button>}</div>
    </>}
    <details className="log" open><summary>Journal du combat</summary><ol reversed>{g.log.slice(-20).reverse().map((event,i) => <li key={i}>{event}</li>)}</ol></details>
  </section>;
}

export default function Home() {
  const [db, setDb] = useState<SupabaseClient | null>(null), [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null), [tab, setTab] = useState<Tab>("Jouer"), [error, report] = useState("");
  const [lobby, setLobby] = useState<Lobby>({}), [view, setView] = useState<View | null>(null), [deckId, setDeckId] = useState("B"), [code, setCode] = useState("");
  const [filter, setFilter] = useState<Faction | "N" | "all">("all"), [leaders, setLeaders] = useState<Leader[]>([]), [history, setHistory] = useState<History[]>([]);
  const [draw, setDraw] = useState<string>(), [busy, setBusy] = useState(false), [ready, setReady] = useState(false);
  const token = session?.access_token;
  useEffect(() => {
    if (!config.url || !config.key) { setReady(true); return; }
    const client = createClient(config.url, config.key);
    setDb(client);
    const { data } = client.auth.onAuthStateChange((_, next) => { setSession(next); setReady(true); if (!next) { setProfile(null); setView(null); setLobby({}); } });
    return () => data.subscription.unsubscribe();
  }, []);
  const call: Api = useCallback(async <T,>(data: Record<string, unknown>, quiet = false) => {
    try {
      const res = await fetch("/api/game", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token ?? ""}` }, body: JSON.stringify(data) });
      const value = await res.json();
      if (!res.ok) throw Error(value.error ?? "Requête impossible.");
      if (!quiet) report("");
      return value as T;
    } catch (e) { if (!quiet) report((e as Error).message); throw e; }
  }, [token]);
  const refresh = useCallback(async () => { const value = await call<{ profile: Profile }>({ op: "profile" }); setProfile(value.profile); }, [call]);
  useEffect(() => { if (token) void refresh().catch(() => {}); }, [token, refresh]);
  const matchId = view?.id ?? lobby.match;
  const matchDone = view?.phase === "done";
  const matchIdToRead = !matchDone ? matchId : undefined;
  const update = useCallback((v: View) => setView(previous => !previous || previous.id !== v.id || previous.version <= v.version ? v : previous), []);
  useEffect(() => {
    if (!token || !profile?.id || matchDone) return;
    let stopped = false;
    const poll = () => {
      if (matchIdToRead) void call<View>({ op: "view", id: matchIdToRead }, true).then(v => { if (!stopped) update(v); }).catch(() => {});
      else void call<Lobby>({ op: "lobby" }, true).then(l => { if (!stopped) setLobby(l); }).catch(() => {});
    };
    poll();
    const interval = setInterval(poll, matchIdToRead ? 1500 : 3000);
    const channel = db?.channel(`joueur-${profile.id}-${matchIdToRead ?? "lobby"}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "game_updates", filter: `player=eq.${profile.id}` }, poll).subscribe();
    return () => { stopped = true; clearInterval(interval); if (channel) void db?.removeChannel(channel); };
  }, [token, profile?.id, matchDone, matchIdToRead, call, update, db]);
  useEffect(() => {
    if (token && tab === "Classement") void call<{ leaders: Leader[] }>({ op: "leaderboard" }).then(r => setLeaders(r.leaders)).catch(() => {});
    if (token && tab === "Historique") void call<{ history: History[] }>({ op: "history" }).then(r => setHistory(r.history)).catch(() => {});
  }, [tab, call, token]);
  const onFinish = useCallback(() => { void refresh().catch(() => {}); }, [refresh]);
  function enter(op: string) {
    setBusy(true); void call<Lobby>({ op, deckId, code }).then(setLobby).catch(() => {}).finally(() => setBusy(false));
  }
  function booster(buy: boolean) {
    setBusy(true); void call<{ card: string }>({ op: "booster", buy, operation: crypto.randomUUID() })
      .then(r => { setDraw(r.card); return refresh(); }).catch(() => {}).finally(() => setBusy(false));
  }
  return <main>
    <header className="masthead"><div><small>✦ JEU DE CARTES EN LIGNE ✦</small><h1>FACTION</h1><p>Choisissez vos champions. Imposez le duel.</p></div>
      {profile && <div className="identity"><b>{profile.pseudo}</b><span>◈ {profile.coins} pièces · {profile.wins} victoire(s)</span><button className="subtle" onClick={() => void db?.auth.signOut()}>Déconnexion</button></div>}</header>
    {error && <p role="alert" className="error">{error}</p>}
    {!ready ? <p>Chargement…</p> : !db ? <p className="panel">Supabase n’est pas configuré.</p> : !session ? <>
      <Auth db={db} report={report} />
      <section className="factions">{Object.entries(factions).map(([k, f]) => <article key={k} className={`panel f${k}`}><h3>{f.name}</h3><p>{f.theme}</p></article>)}</section>
    </> : !profile ? <p>Chargement du profil…</p> : view ? <Arena key={`${view.id}-${view.turn}-${view.phase}`} view={view} call={call} update={update}
      exit={async () => { await call({ op: "ack", id: view.id }); setView(null); setLobby({}); setTab("Jouer"); }} onFinish={onFinish} /> : <>
      <nav aria-label="Menu principal">{tabs.map(t => <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>{t}</button>)}</nav>
      {lobby.match ? <p>Préparation de la partie…</p> : tab === "Jouer" && <section className="panel">
        <h2>Arène</h2><label>Votre deck<select value={Object.hasOwn(profile.decks, deckId) ? deckId : "B"} onChange={e => setDeckId(e.target.value)}>
          {Object.entries(profile.decks).map(([id, d]) => <option key={id} value={id}>{d.name}</option>)}</select></label>
        {lobby.queued ? <p>En file « Combat » : recherche d’un adversaire…</p> : <button className="primary" disabled={busy || !!lobby.code} onClick={() => enter("queue")}>Combat</button>}
        <hr /><h3>Partie privée</h3>
        {lobby.code ? <p>Code à partager : <strong data-testid="lobby-code" className="code">{lobby.code}</strong>{" "}
          <button onClick={() => void navigator.clipboard.writeText(lobby.code!).catch(() => report("Copiez le code affiché."))}>Copier le code</button></p> : <div className="toolbar">
          <button disabled={busy || !!lobby.queued} onClick={() => enter("create")}>Créer un salon</button>
          <label>Code du salon<input value={code} onChange={e => setCode(e.target.value.toUpperCase())} maxLength={8} /></label>
          <button disabled={busy || code.trim().length !== 8 || !!lobby.queued} onClick={() => enter("join")}>Rejoindre</button></div>}
        {(lobby.queued || lobby.code) && <button disabled={busy} onClick={() => enter("leave")}>Annuler l’attente</button>}
      </section>}
      {tab === "Collection" && <section className="panel"><div className="toolbar"><h2>Collection</h2><label>Faction<select value={filter} onChange={e => setFilter(e.target.value as typeof filter)}>
        <option value="all">Toutes</option><option value="N">Neutres</option>{Object.entries(factions).map(([k,f]) => <option key={k} value={k}>{f.name}</option>)}</select></label></div>
        <div className="catalog">{Object.entries({ ...heroes, ...cards }).filter(([, a]) => filter === "all" || a.faction === filter).map(([id]) =>
          <CardTile key={id} id={id} count={profile.collection[id] ?? 0} />)}</div></section>}
      {tab === "Decks" && <DeckEditor profile={profile} call={call} refresh={refresh} />}
      {tab === "Boosters" && <section className="panel"><h2>Boosters</h2>
        <p>{profile.boosters} booster(s) gratuit(s) · {profile.coins} pièces</p><p>Première partie terminée du jour : 1 booster. Une victoire : 5 pièces. Un booster : 1 carte, dont 0,5 % de chance de tirer un personnage ultra rare.</p>
        <div className="toolbar"><button className="primary" disabled={busy || profile.boosters < 1} onClick={() => booster(false)}>Ouvrir un booster gratuit</button>
          <button disabled={busy || profile.coins < 20} onClick={() => booster(true)}>Acheter et ouvrir · 20 pièces</button></div>
        {draw && <div className="draw"><h3>Carte obtenue</h3><CardTile id={draw} count={profile.collection[draw]} /></div>}
      </section>}
      {tab === "Classement" && <section className="panel"><h2>Classement</h2><p>Toutes les victoires comptent, y compris en partie privée.</p>
        <table><thead><tr><th>Rang</th><th>Pseudo</th><th>Victoires</th></tr></thead><tbody>{leaders.map((l, i) => <tr key={i}><td>{leaders.findIndex(x => x.wins === l.wins) + 1}</td><td>{l.pseudo}</td><td>{l.wins}</td></tr>)}</tbody></table></section>}
      {tab === "Historique" && <section className="panel"><h2>Historique</h2>{history.length ? <ul>{history.map(h => <li key={h.id}>{h.result} · {h.mode === "private" ? "Privé" : "Combat"} · {h.reason}</li>)}</ul> : <p>Pas encore de résultat.</p>}</section>}
    </>}
  </main>;
}
