"use client";

import { createClient, type Session, type SupabaseClient } from "@supabase/supabase-js";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { boosterHeroPercent, canUse, cards, cardTarget, deckLimit, factions, heroPassive, heroes, isActiveCard, isActiveHero, starterDecks, validDeck, type Deck, type Faction } from "../lib/catalog";
import type { GameView, Pick } from "../lib/engine";
import { CardArt, CardFace, CardFlip, CardTile, HeroStats, emblems, useFitCardText } from "./card";
import { CardCreator } from "./card-creator";
import { DuelEffects, DuelImpact, DuelReplay, replayBoard, stepEffects, useDuelReplay } from "./duel-replay";
import { issueRecoveryCode, RecoveryCode, RecoveryForm } from "./account-recovery";
import { GameAudio, soundCue } from "./game-audio";
import { FriendsPanel, useFriendsPresence } from "./friends-panel";
import { decodeDeckCode, encodeDeckCode } from "../lib/deck-code";

type Mission = { id: "play" | "win"; title: string; goal: number; progress: number; reward_coins: number; reward_boosters: number; rewarded_at: string | null };
type Profile = { id: string; pseudo: string; avatar_url: string | null; collection: Record<string, number>; decks: Record<string, Deck>; wins: number; coins: number; boosters: number; missions: Mission[] };
type View = GameView & { id: string; version: number; mode: string; names?: string[]; avatars?: (string | null)[]; wins?: number[]; clockOffset?: number };
type Lobby = { code?: string; queued?: boolean; match?: string };
type Leader = { pseudo: string; wins: number };
type History = { id: string; mode: string; result: string; reason: string };
type RecentOpponent = { id: string; pseudo: string; avatar_url: string | null };
const config = { url: process.env.NEXT_PUBLIC_SUPABASE_URL, key: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY };
const nameOf = (id: string) => (heroes[id] ?? cards[id])?.name ?? id;
const cardTypes = ["Héros", "Action", "Objet", "Arme", "Armure", "Bijou", "Familier", "Sortilège", "Théurgie"] as const;
const rarityNames = { base: "Base", common: "Courante", rare: "Rare", ultra: "Ultra rare", signature: "Signature" } as const;
const tabs = ["Jouer", "Partie privée", "Collection", "Decks", "Boosters", "Classement", "Profil", "Créateur de cartes"] as const;
type Tab = typeof tabs[number];
const menuIcons = { Collection: "collection", Decks: "decks", Boosters: "boosters", Classement: "classement", Profil: "profil", "Créateur de cartes": "decks" };

function Auth({ db, report, onSignup }: { db: SupabaseClient; report: (s: string) => void; onSignup: (session: Session) => void }) {
  const [signup, setSignup] = useState(false), [busy, setBusy] = useState(false), [recover, setRecover] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); report("");
    const data = new FormData(e.currentTarget), pseudo = String(data.get("identifier")).trim().normalize("NFKC");
    const password = String(data.get("password"));
    try {
      if (signup && !/^[\p{L}\p{N}][\p{L}\p{N} _'-]{1,23}$/u.test(pseudo)) { report("Pseudo invalide : 2 à 24 caractères."); return; }
      const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(pseudo.toLowerCase()));
      const alias = Array.from(new Uint8Array(digest).slice(0, 20), x => x.toString(16).padStart(2, "0")).join("");
      const email = !signup && pseudo.includes("@") ? pseudo : `${alias}@identifiant.faction.invalid`;
      const result = signup ? await db.auth.signUp({ email, password, options: { data: { pseudo } } }) : await db.auth.signInWithPassword({ email, password });
      if (result.error || !result.data.session) report(signup ? "Inscription impossible. Essayez un autre identifiant." : "Identifiant ou mot de passe invalide.");
      else if (signup) onSignup(result.data.session);
    } finally { setBusy(false); }
  }
  if (recover) return <RecoveryForm close={() => setRecover(false)} />;
  return <section className="panel auth">
    <h2>{signup ? "Créer un compte" : "Entrer dans l’arène"}</h2>
    <form onSubmit={submit}>
      <label>Identifiant<input name="identifier" autoComplete="username" minLength={2} maxLength={signup ? 24 : 254} required /></label>
      <label>Mot de passe<input name="password" type="password" autoComplete={signup ? "new-password" : "current-password"} minLength={6} required /></label>
      <button className="primary" disabled={busy}>{signup ? "Créer un compte" : "Se connecter"}</button>
    </form>
    <button className="subtle" onClick={() => setSignup(!signup)}>{signup ? "Déjà un compte ? Se connecter" : "Pas encore de compte ? S’inscrire"}</button>
    {!signup && <button className="subtle" onClick={() => { report(""); setRecover(true); }}>Mot de passe oublié</button>}
  </section>;
}

function CardBrowserPreview({ id }: { id?: string }) {
  return id && <aside className="card-browser-preview" aria-label="Aperçu de la carte"><CardFace id={id} eager expanded browserPreview /></aside>;
}

function CollectionCards({ owned, openShop, close }: { owned: Profile["collection"]; openShop: () => void; close: () => void }) {
  const [preview, setPreview] = useState<string>();
  const [faction, setFaction] = useState("all"), [possession, setPossession] = useState("all");
  const [type, setType] = useState(""), [rarity, setRarity] = useState(""), [search, setSearch] = useState("");
  const [sort, setSort] = useState("catalog"), [list, setList] = useState(false);
  const [page, setPage] = useState(1), [destination, setDestination] = useState("");
  const collection = Object.entries({ ...heroes, ...cards }).filter(([id, entry]) => {
    if (faction !== "all" && entry.faction !== faction || rarity && entry.rarity !== rarity) return false;
    if (type && ("type" in entry ? type !== entry.type && type !== entry.slot : type !== "Héros")) return false;
    if (!entry.name.toLocaleLowerCase("fr").includes(search.trim().toLocaleLowerCase("fr"))) return false;
    const active = isActiveHero(id) || isActiveCard(id), hasCard = (owned[id] ?? 0) > 0;
    return possession === "archive" ? !active && hasCard : active && (possession === "all" || hasCard === (possession === "owned"));
  });
  const byName = ([, a]: (typeof collection)[number], [, b]: (typeof collection)[number]) => a.name.localeCompare(b.name, "fr");
  const rank = Object.keys(rarityNames);
  if (sort === "asc") collection.sort(byName);
  if (sort === "desc") collection.sort((a, b) => byName(b, a));
  if (sort === "rarity") collection.sort((a, b) => rank.indexOf(b[1].rarity) - rank.indexOf(a[1].rarity) || byName(a, b));
  if (sort === "count") collection.sort((a, b) => (owned[b[0]] ?? 0) - (owned[a[0]] ?? 0) || byName(a, b));
  const lastPage = Math.max(1, Math.ceil(collection.length / 20));
  const current = Math.min(page, lastPage);
  const go = (next: number) => { setPage(Math.min(lastPage, Math.max(1, next))); setPreview(undefined); setDestination(""); };
  const filter = (setter: (value: string) => void) => (value: string) => { setter(value); setPage(1); setDestination(""); setPreview(undefined); };
  const references = Object.values(owned).filter(count => count > 0);
  return <section className="e-window collection-panel collection-window">
    <WindowTitle title="Collection" icon="collection" close={close} />
    <div className="collection-panes">
      <aside className="collection-filters" aria-label="Filtres de collection">
        <p>Collection : {references.length} références · {references.reduce((sum, count) => sum + count, 0)} exemplaires</p>
        <div className="collection-switch">
          <button className={list ? "e-btn-secondary" : "e-btn-gold"} aria-pressed={!list} onClick={() => { setList(false); setPreview(undefined); }}>Cartes</button>
          <button className={list ? "e-btn-gold" : "e-btn-secondary"} aria-pressed={list} onClick={() => { setList(true); setPreview(undefined); }}>Liste</button>
        </div>
        <label>Rechercher<input type="search" value={search} onChange={e => filter(setSearch)(e.target.value)} /></label>
        <label>Faction<select value={faction} onChange={e => filter(setFaction)(e.target.value)}>
          <option value="all">Toutes</option><option value="B">Ophir</option><option value="R">Skald</option>
          <option value="V">Xibalba</option><option value="N">Neutre</option>
        </select></label>
        <label>Type<select value={type} onChange={e => filter(setType)(e.target.value)}>
          <option value="">Tous</option>{cardTypes.map(value => <option key={value}>{value}</option>)}
        </select></label>
        <label>Rareté<select value={rarity} onChange={e => filter(setRarity)(e.target.value)}>
          <option value="">Toutes</option>{Object.entries(rarityNames).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></label>
        <label>Possession<select value={possession} onChange={e => filter(setPossession)(e.target.value)}>
          <option value="all">Toutes</option><option value="owned">Possédées</option><option value="unowned">Non possédées</option><option value="archive">Archives possédées</option>
        </select></label>
        <label>Tri<select value={sort} onChange={e => filter(setSort)(e.target.value)}>
          <option value="catalog">Catalogue</option><option value="asc">Nom A→Z</option><option value="desc">Nom Z→A</option>
          <option value="rarity">Rareté</option><option value="count">Quantité</option>
        </select></label>
        <button className="e-btn-gold collection-shop" onClick={openShop}>Accéder à la Boutique</button>
      </aside>
      {collection.length ? list ? <ul className="collection-list" aria-label="Liste des cartes">
        {collection.slice((current - 1) * 20, current * 20).map(([id, entry]) => <li key={id} tabIndex={0}
          onFocus={() => setPreview(id)} onBlur={() => setPreview(undefined)} onMouseEnter={() => setPreview(id)} onMouseLeave={() => setPreview(undefined)}>
          <span>{entry.name}</span><span>×{owned[id] ?? 0}</span>
        </li>)}
      </ul> : <div className="catalog collection-grid">
        {collection.slice((current - 1) * 20, current * 20).map(([id]) => <CardTile key={id} id={id} count={owned[id] ?? 0} onInspect={setPreview} />)}
      </div> : <p className="collection-empty">Aucune carte pour ces filtres.</p>}
      <div className="collection-preview-pane"><CardBrowserPreview id={preview} /></div>
    </div>
    <footer className="collection-pages">
      <nav aria-label="Pages de la collection">
        <button aria-label="Page précédente" disabled={current === 1} onClick={() => go(current - 1)}>«</button>
        {Array.from({ length: lastPage }, (_, index) => index + 1).map(value => <button key={value}
          aria-label={`Page ${value}`} aria-current={value === current ? "page" : undefined} onClick={() => go(value)}>{value}</button>)}
        <button aria-label="Page suivante" disabled={current === lastPage} onClick={() => go(current + 1)}>»</button>
      </nav>
      <form onSubmit={e => { e.preventDefault(); go(Number(destination) || current); }}>
        <input aria-label="Numéro de page" type="number" min={1} max={lastPage} step={1} value={destination} onChange={e => setDestination(e.target.value)} />
        <button className="e-btn-gold">Valider</button>
      </form>
    </footer>
  </section>;
}

function deckBlocker(deck: Deck, owned: Profile["collection"]) {
  if (!deck.name.trim() || deck.name.length > 40) return "Le nom doit contenir 1 à 40 caractères.";
  if (deck.heroes.length !== 3 || new Set(deck.heroes).size !== 3) return "Sélectionnez trois héros différents.";
  if (deck.heroes.some(id => !isActiveHero(id) || !(owned[id] >= 1))) return "Un héros est indisponible ou non possédé.";
  if (deck.heroes.some(id => heroes[id].faction !== heroes[deck.heroes[0]].faction)) return "Les trois héros doivent appartenir à la même faction.";
  if (deck.cards.length !== 20) return "Le deck doit contenir 20 cartes.";
  for (const id of new Set(deck.cards)) {
    if (!isActiveCard(id)) return `Carte indisponible : ${nameOf(id)}.`;
    const count = deck.cards.filter(card => card === id).length;
    if (!(owned[id] >= count)) return `Exemplaires manquants : ${nameOf(id)}.`;
    if (count > deckLimit(id)) return `Limite d’exemplaires dépassée : ${nameOf(id)}.`;
    if (!deck.heroes.some(hero => canUse(heroes[hero], cards[id]))) return `Aucun héros ne peut jouer ${nameOf(id)}.`;
  }
  return "Le deck doit contenir exactement une signature.";
}

function DeckEditor({ profile, call, refresh, play }: { profile: Profile; call: Api; refresh: () => Promise<void>; play: (id: string) => void }) {
  const [deck, setDeck] = useState<Deck>({ name: "", heroes: [], cards: [] }), [id, setId] = useState(""), [busy, setBusy] = useState(false);
  const [faction, setFaction] = useState<Faction>();
  const [search, setSearch] = useState(""), [type, setType] = useState(""), [pool, setPool] = useState<Faction | "N" | "heroes">("heroes");
  const [rarity, setRarity] = useState(""), [ownership, setOwnership] = useState("owned"), [spread, setSpread] = useState(0);
  const [preview, setPreview] = useState<string>();
  const [code, setCode] = useState(""), [codeStatus, setCodeStatus] = useState("");
  const [browsing, setBrowsing] = useState(true), [selected, setSelected] = useState("");
  const [showcasePreview, setShowcasePreview] = useState<string>();
  const [savedId, saved] = Object.hasOwn(profile.decks, selected) ? [selected, profile.decks[selected]] :
    Object.entries(profile.decks)[0] ?? ["", undefined];
  const savedReady = validDeck(saved, profile.collection);
  const types = ["Action", "Objet", "Arme", "Armure", "Bijou", "Familier", "Sortilège", "Théurgie"];
  const identities = { B: "Lire les noms, accumuler l’Esprit, frapper par la magie.", R: "Graver des serments dans l’acier, les payer de son sang.", V: "Rappeler les noms, soigner les alliés, renvoyer les coups." };
  const matches = (name: string) => name.toLocaleLowerCase("fr").includes(search.trim().toLocaleLowerCase("fr"));
  const owns = (k: string) => !ownership || !!profile.collection[k] === (ownership === "owned");
  const compatible = pool === "heroes" ? Object.keys(heroes).filter(k =>
    isActiveHero(k) && heroes[k].faction === faction && owns(k) && (!rarity || heroes[k].rarity === rarity) && matches(heroes[k].name)) : Object.keys(cards).filter(k => {
    const card = cards[k];
    return isActiveCard(k) && owns(k) && card.faction === pool &&
      (!rarity || card.rarity === rarity) && (!type || card.type === type || card.slot === type) && matches(card.name);
  });
  const lastSpread = Math.max(0, Math.ceil(compatible.length / 8) - 1);
  const page = Math.min(spread, lastSpread);
  const missing = [3 - deck.heroes.length, 20 - deck.cards.length, Number(!deck.cards.some(k => cards[k].signature))];
  const needed = missing.map((n, i) => n ? `${n} ${["héros", n === 1 ? "carte" : "cartes", "signature"][i]}` : "").filter(Boolean);
  const distribution = types.map(t => [t, deck.cards.filter(k => (cards[k].slot ?? cards[k].type) === t).length] as const).filter(([, n]) => n);
  const allowed = validDeck(deck, profile.collection);
  const signature = deck.cards.find(k => cards[k].signature);
  function remove(k: string) {
    setDeck({ ...deck, cards: deck.cards.filter((c, i) => c !== k || i !== deck.cards.indexOf(k)) });
  }
  function removeCard(k: string) {
    remove(k);
    setPreview(undefined);
  }
  function open(nextId: string, imported?: Deck) {
    const next = imported ?? profile.decks[nextId];
    setId(nextId);
    setBrowsing(false);
    setDeck(next ? structuredClone(next) : { name: "", heroes: [], cards: [] });
    setFaction(next ? heroes[next.heroes[0]]?.faction : undefined);
    setPool("heroes"); setType(""); setSearch(""); setRarity(""); setOwnership("owned"); setSpread(0); setPreview(undefined);
  }
  function importCode() {
    const imported = decodeDeckCode(code);
    if (!imported) { setCodeStatus("Code de deck invalide ou incompatible."); return; }
    open("", imported);
    const missing = [...new Set([...imported.heroes, ...imported.cards])].filter(k =>
      (profile.collection[k] ?? 0) < imported.cards.filter(card => card === k).length + Number(imported.heroes.includes(k)));
    setCodeStatus(missing.length ? `Exemplaires manquants : ${missing.map(nameOf).join(", ")}. Modifiez le deck avant de l’enregistrer.` : "Deck importé. Enregistrez-le pour jouer.");
  }
  function choose(key: Faction, starter = false) {
    setFaction(key); setPool(starter ? key : "heroes"); setSpread(0);
    if (starter) setDeck(structuredClone(starterDecks.find(d => heroes[d.heroes[0]].faction === key)!));
  }
  function pickHero(h: string) {
    const list = deck.heroes.includes(h) ? deck.heroes.filter(x => x !== h) : deck.heroes.length < 3 ? [...deck.heroes, h] : deck.heroes;
    setDeck({ ...deck, heroes: list, cards: deck.cards.filter(k => list.some(x => canUse(heroes[x], cards[k]))) });
  }
  async function save() {
    setBusy(true);
    try { const res = await call<{ id: string }>({ op: "deck", id, deck }); setId(res.id); await refresh(); }
    finally { setBusy(false); }
  }
  function slot(k: string) {
    const count = deck.cards.filter(c => c === k).length, available = profile.collection[k] ?? 0;
    if (pool === "heroes") return <CardTile key={k} id={k} onInspect={setPreview}><button className="grimoire-add" aria-pressed={deck.heroes.includes(k)}
      aria-label={`${deck.heroes.includes(k) ? "Retirer" : "Choisir"} ${nameOf(k)}`}
      disabled={!available || (deck.heroes.length === 3 && !deck.heroes.includes(k))}
      onClick={() => pickHero(k)}><span aria-hidden="true">{deck.heroes.includes(k) ? "−" : "+"}</span></button></CardTile>;
    const usable = !!available && (cards[k].faction === faction || cards[k].faction === "N") && deck.heroes.some(h => canUse(heroes[h], cards[k]));
    const disabled = !usable || (cards[k].signature && signature ? signature === k : deck.cards.length >= 20 || count >= Math.min(deckLimit(k), available));
    return <CardTile id={k} key={k} count={available} deckCount={count} deckMax={Math.min(deckLimit(k), available)} onInspect={setPreview}>
      <button className="grimoire-add" aria-label={`Ajouter ${nameOf(k)}`} disabled={disabled} title={!usable ? "Carte indisponible pour ce deck" : undefined}
        onClick={() => setDeck({ ...deck, cards: cards[k].signature && signature ? deck.cards.map(id => id === signature ? k : id) : [...deck.cards, k] })}><span aria-hidden="true">+</span></button>
    </CardTile>;
  }
  return <section className={`panel collection-panel e-window grimoire-panel ${browsing ? "decks-window" : "grimoire-editing"}`}>
    <header className="e-window-title deck-window-title">
      <img src="/ui/decks.webp" alt="" />
      <h2>{browsing ? "Mes decks" : "Grimoire"}</h2>
      {!browsing && <button onClick={() => { setSelected(id); setBrowsing(true); }}>Mes decks</button>}
      <button onClick={() => open("")}>Nouveau deck</button>
    </header>
    {browsing && <div className="deck-workspace">
      <aside className="deck-selector" aria-label="Decks enregistrés">
      <ul>{Object.entries(profile.decks).map(([k, entry]) => {
        const group = heroes[entry.heroes[0]]?.faction;
        const ready = validDeck(entry, profile.collection);
        return <li key={k}>
          <button onClick={() => { setSelected(k); setShowcasePreview(undefined); }} aria-pressed={k === savedId} title={entry.name}>
            {group && <img src={`/ui/emblem-${emblems[group]}.webp`} alt={factions[group].name} />}
            <strong>{entry.name}</strong>
            <small className="deck-readiness" data-ready={ready}><span className="sr-only">{ready ? "Prêt à jouer" : "À compléter"}</span></small>
          </button>
        </li>;
      })}</ul></aside>
      {saved && <section className="deck-showcase" aria-label="Aperçu du deck">
        <div className="deck-showcase-content">
          <h3>{saved.name}</h3>
          <p className="deck-showcase-status">{saved.heroes.length}/3 héros · {saved.cards.length}/20 cartes</p>
          {!savedReady && <p className="grimoire-missing">{deckBlocker(saved, profile.collection)}</p>}
          <div className="deck-showcase-heroes">{saved.heroes.map((k, index) => <CardTile key={`${index}-${k}`} id={k} onInspect={setShowcasePreview} />)}</div>
          <div className="deck-showcase-cards">{[...new Set(saved.cards)].map(k => <CardTile key={k} id={k}
            count={saved.cards.filter(card => card === k).length} onInspect={setShowcasePreview} />)}</div>
        </div>
        <footer className="deck-showcase-footer">
          <button className="e-btn-gold" onClick={() => { setShowcasePreview(undefined); open(savedId); }}>Modifier ce deck</button>
          <button className="e-btn-gold" disabled={!savedReady} onClick={() => play(savedId)}>Jouer avec ce deck</button>
        </footer>
      </section>}
      <div className="deck-showcase-preview"><CardBrowserPreview id={showcasePreview} /></div>
    </div>}
    <details className="deck-library">
      <summary>Bibliothèque de decks et codes</summary>
      <div className="toolbar">
        {saved && <button disabled={!savedReady} aria-label={`Partager ${saved.name}`} onClick={() => {
            const value = encodeDeckCode(saved);
            setCode(value);
            void navigator.clipboard?.writeText(value).then(() => setCodeStatus("Code copié."), () => setCodeStatus("Sélectionnez le code pour le copier."));
            if (!navigator.clipboard) setCodeStatus("Sélectionnez le code pour le copier.");
          }}>Partager le deck sélectionné</button>}
        <label>Code de deck<input value={code} maxLength={2048} onChange={e => { setCode(e.target.value); setCodeStatus(""); }} /></label>
        <button onClick={importCode} disabled={!code.trim()}>Importer</button>
      </div>
      {codeStatus && <p role="status">{codeStatus}</p>}
    </details>
    {!browsing && (!faction ? <>
      <h3>Choisissez votre faction</h3>
      <div className="grimoire-factions">{(Object.keys(factions) as Faction[]).map(key => <article key={key} className={`f${key}`}>
        <button className="grimoire-faction" aria-label={factions[key].name} onClick={() => choose(key)}>
          <img src={`/ui/emblem-${emblems[key]}.webp`} alt="" /><strong>{factions[key].name}</strong>
        </button>
        <p>{identities[key]}</p>
        <button aria-label={`Partir du deck de départ : ${factions[key].name}`} onClick={() => choose(key, true)}>Partir du deck de départ</button>
      </article>)}</div>
    </> : <div className="grimoire">
    <div className="grimoire-book">
      <p className="grimoire-hint">Survolez une carte pour l’agrandir.</p>
      <nav className="grimoire-bookmarks" aria-label="Signets">{(["B", "R", "V", "N", "heroes"] as const).map(key =>
        <button key={key} aria-pressed={pool === key} onClick={() => { setPool(key); setSpread(0); }}>
          {key === "heroes" ? <span aria-hidden="true">♜</span> : <img src={`/ui/emblem-${emblems[key]}.webp`} alt="" />}
          {key === "heroes" ? "Héros" : key === "N" ? "Neutres" : factions[key].name}
        </button>)}</nav>
    <div className="toolbar grimoire-filters">
      <label>Rechercher une carte<input type="search" value={search} onChange={e => { setSearch(e.currentTarget.value); setSpread(0); if (pool === "heroes") setPool(faction); }} /></label>
      <label>Type<select value={type} disabled={pool === "heroes"} onChange={e => { setType(e.currentTarget.value); setSpread(0); }}>
        <option value="">Tous</option>{types.map(t => <option key={t}>{t}</option>)}
      </select></label>
      <label>Rareté<select value={rarity} onChange={e => { setRarity(e.currentTarget.value); setSpread(0); }}>
        <option value="">Toutes</option>{Object.entries({ base: "Base", common: "Courante", rare: "Rare", ultra: "Ultra rare", signature: "Signature" }).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </select></label>
      <label>Possession<select value={ownership} onChange={e => { setOwnership(e.currentTarget.value); setSpread(0); }}>
        <option value="owned">Possédées</option><option value="missing">Non possédées</option><option value="">Toutes</option>
      </select></label>
    </div>
    <div className="grimoire-page-content">{compatible.length ? <div className="grimoire-spread">{[0, 4].map(offset =>
      <div className="grimoire-leaf" key={offset}>{compatible.slice(page * 8 + offset, page * 8 + offset + 4).map(slot)}</div>)}</div> : <p className="grimoire-empty">Aucune carte dans cette page.</p>}
    </div>
    <div className="grimoire-pages">
      <button aria-label="Page précédente" disabled={!page} onClick={() => setSpread(page - 1)}>‹</button>
      <output aria-live="polite">Page {page + 1} / {lastSpread + 1}</output>
      <button aria-label="Page suivante" disabled={page === lastSpread} onClick={() => setSpread(page + 1)}>›</button>
    </div>
    </div>
    <aside className="grimoire-list" aria-label="Contenu du deck">
      <label>Nom du deck<input value={deck.name} maxLength={40} onChange={e => setDeck({ ...deck, name: e.target.value })} /></label>
      <div className="grimoire-deck-content">
      {!id && !deck.heroes.length && <button onClick={() => choose(faction, true)}>Utiliser le deck de départ</button>}
      <ol className="grimoire-heroes">{[0, 1, 2].map(i => {
        const k = deck.heroes[i];
        return <li key={i}>{k ? <button onClick={() => { pickHero(k); setPreview(undefined); }} aria-label={`Retirer ${nameOf(k)}`}
          onMouseEnter={() => setPreview(k)} onMouseLeave={() => setPreview(undefined)} onFocus={() => setPreview(k)} onBlur={() => setPreview(undefined)}><CardArt id={k} />{nameOf(k)}</button> : "Emplacement libre"}</li>;
      })}</ol>
      <h3>{deck.cards.length}/20 cartes</h3>
      <p className="signature-label">{signature ? `Signature : ${nameOf(signature)}` : "Ajoutez une signature liée à un héros du deck."}</p>
      {needed.length > 0 && <p className="grimoire-missing">Manque : {needed.join(", ")}</p>}
      <div className="grimoire-distribution">{[...distribution, ["Enchaînements", deck.cards.filter(k => cards[k].chainTo?.length || cards[k].sequel).length] as const].map(([label, n]) =>
        <label key={label}>{label}<meter min={0} max={20} value={n}>{n}/20</meter><span>{n}</span></label>)}</div>
      <ul>{[...new Set(deck.cards)].sort((a, b) => nameOf(a).localeCompare(nameOf(b), "fr")).map(k =>
        <li key={k}><button aria-label={`Retirer ${nameOf(k)}`} onClick={() => removeCard(k)}
          onKeyDown={event => { if (event.key === "Delete") { event.preventDefault(); removeCard(k); } }}
          onMouseEnter={() => setPreview(k)} onMouseLeave={() => setPreview(undefined)} onFocus={() => setPreview(k)} onBlur={() => setPreview(undefined)}>
          <CardArt id={k} /><span><strong>{nameOf(k)}</strong><small>{cards[k].slot ?? cards[k].type}</small></span><span>×{deck.cards.filter(c => c === k).length}</span><b aria-hidden="true">−</b>
        </button></li>)}</ul>
    </div>
    <div className="toolbar grimoire-footer">
      <button className="e-btn-gold" disabled={!allowed || busy} onClick={() => void save().catch(() => {})}>Enregistrer</button>
      {id.length === 36 && <button disabled={busy} onClick={() => void call({ op: "deleteDeck", id }).then(() => { open(""); return refresh(); }).catch(() => {})}>Supprimer</button>}
    </div>
    </aside>
    <div className="grimoire-preview-pane"><CardBrowserPreview id={preview} /></div>
    </div>)}
  </section>;
}

type Api = <T = unknown>(data: Record<string, unknown>, quiet?: boolean) => Promise<T>;

function ProfileAvatar({ url, hero }: { url?: string | null; hero: string }) {
  const fallback = `/cards/${hero}.webp`;
  return <img className="avatar" src={url || fallback} alt="" onError={e => {
    if (e.currentTarget.getAttribute("src") !== fallback) e.currentTarget.src = fallback;
  }} />;
}

function WindowTitle({ title, icon, close }: { title: string; icon: string; close?: () => void }) {
  return <header className="e-window-title"><img src={`/ui/${icon}.webp`} alt="" /><h2>{title}</h2>
    {close && <button type="button" aria-label={`Fermer · ${title}`} onClick={close}>×</button>}
  </header>;
}

function AccountRail({ title, heading = title, side, children }: { title: string; heading?: string; side: "left" | "right"; children: ReactNode }) {
  const contentId = useId();
  const [override, setOverride] = useState<boolean>();
  const [small, setSmall] = useState(false);
  useLayoutEffect(() => {
    const query = matchMedia("(width < 960px)");
    const update = () => setSmall(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  const expanded = override ?? !small;
  return <aside className={`account-rail account-rail--${side}`} aria-label={title} data-expanded={expanded}>
    <button className="rail-toggle" type="button" aria-expanded={expanded} aria-controls={contentId}
      aria-label={`${expanded ? "Replier" : "Ouvrir"} · ${title}`} onClick={() => setOverride(!expanded)}>
      {(side === "left") === expanded ? "‹" : "›"}
    </button>
    <div className="e-window rail-content" id={contentId} hidden={!expanded}>
      <h2>{heading}</h2>{children}
    </div>
  </aside>;
}

function AccountMissions({ profile, inCombat }: { profile: Profile; inCombat: boolean }) {
  const previous = useRef<Mission[]>(undefined);
  const [newlyRewarded, setNewlyRewarded] = useState<Mission["id"][]>([]);
  useLayoutEffect(() => {
    const last = previous.current;
    previous.current = profile.missions;
    if (!last) return;
    const completed = profile.missions.filter(mission => mission.rewarded_at &&
      last.some(prior => prior.id === mission.id && !prior.rewarded_at)).map(mission => mission.id);
    if (completed.length) setNewlyRewarded(current => [...current, ...completed]);
  }, [profile.missions]);
  useEffect(() => {
    if (inCombat || !newlyRewarded.length) return;
    const timer = window.setTimeout(() => setNewlyRewarded([]), 1500);
    return () => window.clearTimeout(timer);
  }, [inCombat, newlyRewarded]);
  return <AccountRail title="Progression" heading="Missions" side="left">
    <ul className="mission-list" aria-label="Missions">
      {profile.missions.map(({ id, title, goal, progress, reward_boosters, reward_coins, rewarded_at }) => <li className="mission-row"
        key={id} data-rewarded={!!rewarded_at} data-newly-rewarded={!inCombat && newlyRewarded.includes(id) || undefined}>
        <img className="mission-silhouette" src={id === "play" ? "/ui/combat.webp" : "/ui/classement.webp"} alt="" />
        <div className="mission-detail">
          <strong>{title}</strong>
          <div className="mission-status"><span className={rewarded_at ? "sr-only" : undefined}>{progress}/{goal}</span>{rewarded_at && <span>Récompense reçue</span>}</div>
          <progress aria-label={title} value={progress} max={goal} />
        </div>
        <span className="mission-reward">
          {reward_boosters > 0 && <img src="/ui/booster.webp" alt={`+${reward_boosters} booster`} />}
          {reward_coins > 0 && <img src="/ui/sword.webp" alt={`+${reward_coins} épées`} />}
        </span>
      </li>)}
    </ul>
    <footer className="mission-footer">
      <span>{profile.wins} {profile.wins === 1 ? "victoire" : "victoires"}</span>
      <span>{Object.values(profile.collection).filter(Boolean).length} cartes différentes</span>
    </footer>
  </AccountRail>;
}

function SocialRail({ children, onInvite }: { children: ReactNode; onInvite: () => void }) {
  return <AccountRail title="Social" side="right">
    <div className="social-slot">{children}</div>
    <button className="e-btn-gold social-invite" type="button" onClick={onInvite}>Inviter un ami</button>
  </AccountRail>;
}

async function resizeAvatar(file: File) {
  const bitmap = await createImageBitmap(file).catch(() => { throw Error("Cette image ne peut pas être ouverte."); });
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d");
  try {
    if (!ctx) throw Error("Impossible de préparer la photo.");
    const size = Math.min(bitmap.width, bitmap.height);
    ctx.drawImage(bitmap, (bitmap.width - size) / 2, (bitmap.height - size) / 2, size, size, 0, 0, 256, 256);
  } finally {
    bitmap.close();
  }
  return new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => {
    if (blob?.type === "image/webp") resolve(blob);
    else reject(Error("Impossible de préparer la photo."));
  }, "image/webp", .85));
}

type CombatExit = "menu" | "rematch" | "shop";

function MatchScore({ score, progress, outcome, local }: { score: number; progress: number; outcome: string; local: boolean }) {
  const digits = String(score).padStart(3, "0");
  return <div className="match-points" data-outcome={outcome} role="group" aria-label={local ? "Vos points totaux" : "Points totaux adverses"}>
    <span className="sr-only">{digits}</span>
    {[...digits].map((digit, place) => {
      const offset = (10 + Number(digit)) * progress;
      const step = Math.floor(offset);
      return <span key={place} className="match-digit" aria-hidden="true">
        <span style={{ transform: `translateY(-${(offset - step) * 50}%)` }}><b>{step % 10}</b><b>{(step + 1) % 10}</b></span>
      </span>;
    })}
  </div>;
}

function MatchChain({ side }: { side: "own" | "enemy" }) {
  return <svg className="match-chain" data-side={side} viewBox="0 0 48 112" aria-hidden="true">
    {[0, 1, 2, 3, 4].map(link => <g key={link} transform={`translate(${12 + link * 6} ${12 + link * 22}) rotate(-24)`}>
      {link % 2 ? <rect x="-3" y="-14" width="6" height="28" rx="3" fill="#6a5a50" stroke="#17100d" strokeWidth="3" /> : <>
        <rect x="-8" y="-14" width="16" height="28" rx="8" fill="none" stroke="#17100d" strokeWidth="7" />
        <rect x="-8" y="-14" width="16" height="28" rx="8" fill="none" stroke="#6a5a50" strokeWidth="3" />
        <path d="M-9 -7v12" stroke="#a99b8a" strokeWidth="1.5" strokeLinecap="round" /></>}
    </g>)}
  </svg>;
}

function MatchResult({ game, busy, exit, openJournal }: { game: View; busy: boolean; exit: (destination: CombatExit) => void; openJournal: () => void }) {
  const summary = game.summary;
  const swords = summary?.players[game.side].swords ?? 0;
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    if (game.winner !== "draw") soundCue(game.winner === game.side ? "win" : "loss");
  }, [game.winner, game.side]);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setProgress(1);
      return;
    }
    const start = performance.now();
    let frame: number;
    function advance(now: number) {
      const next = Math.min(1, Math.max(0, (now - start) / 1500));
      setProgress(next);
      if (next < 1) frame = requestAnimationFrame(advance);
    }
    frame = requestAnimationFrame(advance);
    return () => cancelAnimationFrame(frame);
  }, []);
  const sides = [game.side, game.side === 0 ? 1 : 0] as const;
  const won = game.winner === game.side, draw = game.winner === "draw";
  const reason = game.reason === "Abandon" ? (won ? "Ton adversaire a abandonné" : "Tu as abandonné") : game.reason;
  const score = (side: 0 | 1) => <MatchScore score={game.players[side].score} progress={progress} local={side === game.side}
    outcome={draw ? "draw" : game.winner === side ? "win" : "loss"} />;
  return <div className="match-result-scene">
    <section className="match-result" aria-label="Bilan du combat" data-counting={progress < 1}>
      <nav className="match-result-tabs" aria-label="Raccourcis du bilan">
        <button type="button" onClick={openJournal}>Journal du combat</button>
        <button type="button" disabled={busy} onClick={() => exit("shop")}>Boutique</button>
      </nav>
      <header className="match-result-banner">
        <p className="sr-only">Tour {summary?.turns ?? game.turn} · {game.mode === "private" ? "Partie privée" : "Combat"}</p>
        {sides.map((side, index) => <div key={side} className="match-profile" data-side={index === 0 ? "own" : "enemy"}>
          <ProfileAvatar url={game.avatars?.[side]} hero={game.players[side].line[0].id} />
          <span className="match-wins" aria-label={`${game.wins?.[side] ?? 0} victoires`}>{game.wins?.[side] ?? 0}</span>
          <strong className="match-player-name">{game.names?.[side] ?? (index === 0 ? "Vous" : "Adversaire")}</strong>
        </div>)}
        <div className="match-vs" aria-hidden="true"><img src="/ui/sword.webp" alt="" /><img src="/ui/sword.webp" alt="" /><b>VS</b></div>
      </header>
      <div className="match-score-band">
        <MatchChain side="own" /><MatchChain side="enemy" />
        {score(sides[0])}
        <div className="match-verdict">
          <h2>{draw ? "Égalité" : won ? "Victoire !" : "Défaite"}</h2>
          <p className="match-reward"><img src="/ui/sword.webp" alt="" />Tu gagnes +{swords} épée{swords === 1 ? "" : "s"}</p>
          {won && summary?.perfect && <strong className="match-perfect">PARFAIT</strong>}
          {reason && <p className="match-reason">{reason}.</p>}
        </div>
        {score(sides[1])}
      </div>
      <ul className="match-heroes" aria-label="Vos héros">
        {game.players[game.side].line.map(hero => {
          const { hp: max, faction, name } = heroes[hero.id];
          return <li key={hero.id}>
            <strong>{name}</strong>
            <div className="match-hp" data-dead={hero.dead || undefined}>
              <span className={`card-back match-pennant f${faction}`} aria-hidden="true"><img src={`/ui/emblem-${emblems[faction]}-mono.webp`} alt="" /></span>
              <span className="match-hp-fill" aria-hidden="true" style={{ width: `${hero.dead ? 0 : 100 * hero.hp / max}%` }} />
              <span className="match-hp-label">{hero.dead ? "Éliminé · 0 PV" : `${hero.hp}/${max}`}</span>
            </div>
            <div className="match-hero-art">{hero.dead ? <Tombstone id={hero.id} /> :
              <img src={`/cards/${hero.id}-cutout.webp`} width={640} height={960} alt="" decoding="async" />}</div>
          </li>;
        })}
      </ul>
      <footer><button className="e-btn-gold" disabled={busy} onClick={() => exit("rematch")}>Rejouer</button>
        <button className="e-btn-secondary" disabled={busy} onClick={() => exit("menu")}>Menu</button></footer>
    </section>
  </div>;
}

type ArenaProps = { view: View; call: Api; update: (g: View) => void; exit: (destination: CombatExit) => Promise<void>; onFinish: () => void };

function CombatWindow({ error, audioHost, ...props }: ArenaProps & { error: string; audioHost: (host: HTMLDivElement | null) => void }) {
  const { view } = props;
  const [journal, setJournal] = useState(false);
  const [quitting, setQuitting] = useState(false);
  const windowRef = useRef<HTMLDialogElement>(null);
  useEffect(() => { windowRef.current?.showModal(); }, []);
  async function quit() {
    if (view.phase !== "done" && !window.confirm("Quitter le combat ? La partie sera perdue.")) return;
    setQuitting(true);
    try {
      if (view.phase !== "done") {
        const result = await props.call<View>({ op: "act", id: view.id, phase: view.phase, turn: view.turn, action: { kind: "resign" } });
        props.update(result);
      }
      await props.exit("menu");
    } catch {
      setQuitting(false);
    }
  }
  return <dialog ref={windowRef} className="combat-screen" aria-labelledby="combat-title"
    onCancel={event => { event.preventDefault(); }}>
    <header className="combat-titlebar">
      <span id="combat-title" className="sr-only">Arène · {view.mode === "private" ? "Partie privée" : "Combat"}</span>
      <div className="combat-tabs" role="group" aria-label="Affichage du combat">
        <button type="button" autoFocus aria-pressed={!journal} onClick={() => setJournal(false)}>Combat</button>
        <button type="button" aria-pressed={journal} onClick={() => setJournal(true)}>Journal</button>
      </div>
      <div className="combat-audio-host" ref={audioHost} />
      <button type="button" className="combat-close" aria-label="Quitter le combat" disabled={quitting} onClick={() => void quit()}>×</button>
    </header>
    <div className="combat-board">
      {error && <p role="alert" className="error">{error}</p>}
      <MatchArena key={view.id} {...props} journal={journal} openJournal={() => setJournal(true)} />
    </div>
  </dialog>;
}

type CombatPanelProps = ArenaProps & { journal: boolean; openJournal: () => void };
type DiscardFlight = { id: string; x: number; y: number; width: number; dx: number; dy: number };
type DiscardProps = { animateDiscard: (cards: DiscardFlight[]) => void };

function MatchArena(props: CombatPanelProps) {
  const { view } = props;
  const [discarded, setDiscarded] = useState<DiscardFlight[]>([]);
  useEffect(() => {
    if (!discarded.length) return;
    const timer = setTimeout(() => setDiscarded([]), 420 + (discarded.length - 1) * 40);
    return () => clearTimeout(timer);
  }, [discarded]);
  const decks = [view.players[0].deckCount, view.players[1].deckCount] as const;
  const previous = useRef<{ turn: number; decks: readonly [number, number] }>(undefined);
  const [refill, setRefill] = useState<readonly [number, number]>([0, 0]);
  useLayoutEffect(() => {
    const last = previous.current;
    previous.current = { turn: view.turn, decks: [decks[0], decks[1]] };
    if (view.phase !== "pair" || last?.turn === view.turn) return;
    setRefill(last ? [Math.max(0, last.decks[0] - decks[0]), Math.max(0, last.decks[1] - decks[1])] :
      [view.players[0].handCount, view.players[1].handCount]);
  }, [view.turn, view.phase, decks[0], decks[1], view.players[0].handCount, view.players[1].handCount]);
  return <>
    <TurnArena key={view.turn} {...props} refill={refill} animateDiscard={setDiscarded} />
    {discarded.length > 0 && <div className="duel-discard-flight" aria-hidden="true" hidden={props.journal}>
      {discarded.map(({ id, x, y, width, dx, dy }, index) => <div key={index}
        style={{ left: x, top: y, width, "--discard-x": `${dx}px`, "--discard-y": `${dy}px`, animationDelay: `${index * 40}ms` } as CSSProperties}>
        <CardFace id={id} eager compact combat />
      </div>)}
    </div>}
  </>;
}

function TurnArena({ journal, ...props }: CombatPanelProps & DiscardProps & { refill: readonly [number, number] }) {
  const replay = useDuelReplay(props.view.duel);
  const opening = useRef<GameView>(undefined);
  const heroOrigins = useRef(new Map<string, DOMRect>());
  useLayoutEffect(() => {
    if (props.view.phase === "pair" || props.view.phase === "play") opening.current = props.view;
  }, [props.view]);
  return <>
    <div className="combat-stage" hidden={journal}>
      <Arena key={props.view.phase} {...props} view={replayBoard(props.view, opening.current, replay)} replay={replay} heroOrigins={heroOrigins.current} />
    </div>
    {journal && <DuelHistory game={props.view} replay={replay} previousLog={opening.current?.log} />}
  </>;
}

function DuelDraw({ count, own, sound }: { count: number; own: boolean; sound?: boolean }) {
  const layer = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const node = layer.current;
    const arena = node?.closest(".arena");
    if (!node || !arena) return;
    if (sound) soundCue("draw");
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const camp = own ? "own" : "enemy";
    const source = arena.querySelector(`.duel-plate-${camp} [data-draw-source]`)?.getBoundingClientRect();
    const target = arena.querySelector(`.duel-plate-${camp} [data-draw-target]`)?.getBoundingClientRect();
    const waitingSlots = arena.querySelectorAll("[data-draw-space]");
    const slots = own ? waitingSlots.length ? [...waitingSlots] : [...arena.querySelectorAll(".hand-slot")].slice(-count) : [];
    const bounds = node.getBoundingClientRect();
    if (!source || !target) return;
    const animations = [...node.children].flatMap((card, i) => {
      const end = slots[i]?.getBoundingClientRect() ?? target;
      const x = source.x + source.width / 2 - bounds.x, y = source.y + source.height / 2 - bounds.y;
      const dx = end.x + end.width / 2 - bounds.x, dy = end.y + end.height / 2 - bounds.y;
      const duration = 375, delay = i * Math.min(80, 220 / count);
      const flight = card.animate([
        { transform: `translate(${x}px,${y}px) translate(-50%,-50%) scale(.35) rotate(-12deg)`, opacity: 1 },
        { transform: `translate(${(x + dx) / 2}px,${Math.min(y, dy) - 30}px) translate(-50%,-50%) scale(.83) rotate(8deg)`, opacity: 1, offset: .55 },
        { transform: `translate(${dx}px,${dy}px) translate(-50%,-50%) scale(${own ? 1 : .27})`, opacity: 0 },
      ], { duration, delay, easing: "ease-in-out", fill: "forwards" });
      if (waitingSlots.length || !slots[i]) return [flight];
      const arrival = slots[i].animate([{ visibility: "hidden" }, { visibility: "visible" }],
        { duration: duration + delay, easing: "step-end", fill: "both" });
      arrival.id = "hand-arrival";
      return [flight, arrival];
    });
    return () => animations.forEach(animation => animation.cancel());
  }, [count, own, sound]);
  return <div className="duel-draw" ref={layer} data-camp={own ? "own" : "enemy"} aria-hidden="true">
    {Array.from({ length: count }, (_, i) => <span className="rail-back" key={i}>◇</span>)}
  </div>;
}

function Tombstone({ id }: { id: string }) {
  return <img className="tombstone" src="/ui/fallen-reaper.svg" width={204} height={206} alt={`${heroes[id].name} · Éliminé`} />;
}

function DuelCounterIcon({ kind }: { kind: "hand" | "deck" | "discard" }) {
  return <svg viewBox="0 0 24 20" aria-hidden="true">
    {kind === "hand" && <path d="M2 6 8 3l1 2V2h6v3l1-2 6 3-5 12H7z" />}
    {kind === "deck" && <path d="M5 5h11v14H5zM8 3h11v14h-2V4H8zM11 1h11v14h-2V2h-9z" />}
    {kind === "discard" && <path d="M4 2h11v16H4zm2 4 2 3-2 3h2l1.5-2 1.5 2h2l-2-3 2-3h-2L9.5 8 8 6zm10-2 4 2-4 12z" fillRule="evenodd" />}
  </svg>;
}

function DuelControlIcon({ kind }: { kind: "play" | "discard" | "wait" }) {
  return <svg className="duel-control-icon" viewBox="0 0 48 48" aria-hidden="true" fill="none" strokeLinejoin="round">
    {kind === "play" && <>
      <path fill="#b57229" stroke="#3c2212" strokeWidth="3" d="M13 6 40 24 13 42Z" />
      <path fill="#ffd980" stroke="#fff0be" strokeWidth="2" d="M14 7 38 23 14 38Z" />
      <path stroke="#d19846" strokeWidth="2" d="M15 36 33 24 15 12" />
    </>}
    {kind === "discard" && <>
      <path fill="#7a6860" stroke="#dabb8b" strokeWidth="2" d="M8 39V21a5 5 0 0 1 10 0v18M34 39V20a5 5 0 0 1 10 0v19" />
      <path fill="#ad9781" stroke="#ffdb9b" strokeWidth="2" d="M16 39V15a9 9 0 0 1 18 0v24Z" />
      <path stroke="#3c251c" strokeWidth="2.4" strokeLinecap="round" d="M25 14v15m-5-10h10M13 23v8m-2-5h4m24-4v8m-2-5h4" />
      <path stroke="#ffe0a4" strokeWidth="2" strokeLinecap="round" d="M5 39h40" />
    </>}
    {kind === "wait" && <>
      <path fill="#51412d" stroke="#bb9d64" strokeWidth="2" d="M12 7h24v5c0 5-5 8-9 12 4 4 9 7 9 12v5H12v-5c0-5 5-8 9-12-4-4-9-7-9-12Z" />
      <path fill="#ffce72" d="M17 14h14l-7 7Zm7 15 8 8H16Z" />
      <path stroke="#ffe7a8" strokeWidth="3.5" strokeLinecap="round" d="M9 7h30M9 41h30" />
    </>}
  </svg>;
}

function DuelControl({ kind, label, disabled, onClick }: { kind: "play" | "discard"; label: string; disabled: boolean; onClick: () => void }) {
  return <button type="button" className="duel-control" data-control={kind} aria-label={label} title={label} disabled={disabled} onClick={onClick}>
    <DuelControlIcon kind={kind} />
  </button>;
}

function useRemainingTime(deadline: number, clockOffset: number) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const timer = setInterval(tick, 125);
    return () => clearInterval(timer);
  }, [deadline]);
  return Math.max(0, deadline - (now + clockOffset));
}

function DuelTimer({ remaining, duration }: { remaining: number; duration: number }) {
  const left = Math.min(duration, remaining);
  const fraction = left / duration;
  const color = fraction > 0.5 ? "green" : fraction > 0.2 ? "orange" : "red";
  return <div className="duel-timer" data-color={color} role="progressbar" aria-label="Temps restant"
    aria-valuenow={Math.round(fraction * 100)} aria-valuetext={`${Math.ceil(left / 1000)} s`}>
    <span style={{ transform: `scaleX(${fraction})` }} />
  </div>;
}

function DuelHistory({ game, replay, previousLog }: { game: View; replay: ReturnType<typeof useDuelReplay>; previousLog?: string[] }) {
  const recent = game.duelHistory.flatMap(duel => {
    const incomplete = !!replay.step && duel.turn === game.turn;
    const completed = game.duel?.steps.flatMap((step, i) => replay.completed.includes(step) ? [i] : []) ?? [];
    return duel.steps.flatMap((step, i) => incomplete && !completed.includes(i) ? [] : [{ duel, step, i, incomplete }]);
  });
  const log = replay.step ? previousLog ?? [] : game.log;
  return <section className="duel-history" aria-label="Historique du duel" tabIndex={0}>
    <h3>Journal du combat</h3>
    {!recent.length && !log.length && <p>Aucun événement rejoué.</p>}
    <ol>{recent.map(({ duel, step, i, incomplete }) => {
      const source = step.side !== undefined ? duel.opening?.[step.side]?.hero : undefined;
      const hits = [...step.impacts, ...(incomplete ? [] : step.laterImpacts ?? [])].filter(impact => impact.delta !== 0);
      const changes = stepEffects(step).filter(effect => !["heal", "damage", "absorption"].includes(effect.kind));
      const targets = new Set([...hits, ...changes, ...step.defeated ?? [], ...(step.absorption ? [step.absorption] : step.target ? [step.target] : [])].map(item => nameOf(item.hero)));
      const recipient = step.target?.attachment ? `${nameOf(step.target.attachment)} · ` : "";
      const results = step.absorbed ? "Absorbée · +1 Esprit permanent" : step.cancelled ? "Annulée" :
        step.defeated?.length ? step.defeated.map(({ hero }) => `${nameOf(hero)} : éliminé`).join(" ; ") : [
        ...hits.map(impact => `${nameOf(impact.hero)} : ${impact.delta > 0 ? "+" : ""}${impact.delta} PV`),
        ...changes.map(effect => `${nameOf(effect.hero)} : ${effect.label}`),
        ...(step.draws ? [`Pioche : ${step.draws}`] : []),
      ].join(" ; ") || (step.target?.attachment ? "Défausse de l’attache" : step.card && cards[step.card]?.slot ? "Attache posée" : "Carte jouée");
      return <li key={`${duel.turn}-${i}`}><details>
        <summary data-card={step.card} data-player={step.side === undefined ? undefined : step.side === game.side ? "own" : "opponent"}>
          Tour {duel.turn} · {step.card ? nameOf(step.card) : step.label}
        </summary>
        <div>
          <span>Source : {source ? nameOf(source) : "Résolution du duel"}</span>
          <span>Cible : {targets.size ? recipient + [...targets].join(", ") : "—"}</span>
          <span>Résultat : {results}</span>
        </div>
      </details></li>;
    })}</ol>
    {!!log.length && <details className="duel-log"><summary>Événements du combat</summary><ol reversed>
      {log.slice().reverse().map((event, index) => <li key={log.length - index}>{event}</li>)}
    </ol></details>}
  </section>;
}

function DuelistRules({ id }: { id: string }) {
  const hero = heroes[id];
  const passive = heroPassive(id);
  const rules = useFitCardText(`${hero.name}|${passive}|${hero.order}`, 1);
  return <span ref={rules} className="duelist-order">
    <strong>{hero.name}</strong>
    {passive && <span><b>Passif · </b>{passive}</span>}
    <span><b>Ordre · </b>{hero.order}</span>
  </span>;
}

type ArenaInspection = { side: 0 | 1; index: number; engaged?: boolean } | { card: string };
type ArenaPreview = { entry: ArenaInspection; source: HTMLElement; dock: "left" | "right" };

function Arena({ view: g, call, update, exit, onFinish, replay, refill, heroOrigins, openJournal, animateDiscard }: Omit<CombatPanelProps, "journal"> & DiscardProps & {
  replay: ReturnType<typeof useDuelReplay>; refill: readonly [number, number]; heroOrigins: Map<string, DOMRect>;
}) {
  const [own, setOwn] = useState<number>(), [enemy, setEnemy] = useState<number>(), [picks, setPicks] = useState<Pick[]>([]), [drops, setDrops] = useState<number[]>([]);
  const [targetCard, setTargetCard] = useState<number>();
  const [attachmentPanel, setAttachmentPanel] = useState<string>();
  const [hovered, setHovered] = useState<ArenaPreview>(), [focused, setFocused] = useState<ArenaPreview>();
  const pointerFocus = useRef<HTMLElement | null>(null);
  const [engaged, setEngaged] = useState<{ id: string; x: number; y: number; width: number }[]>([]);
  const arena = useRef<HTMLElement>(null);
  const [busy, setBusy] = useState(false);
  const clockOffset = g.clockOffset ?? 0;
  const remaining = useRemainingTime(g.deadline, clockOffset);
  const expired = remaining === 0;
  const side = g.side, vs = side === 0 ? 1 : 0, active = side === g.active;
  const selecting = g.phase === "pair";
  const fighting = g.phase === "play" || !!replay.step;
  const duelistIndex = (s: 0 | 1) => fighting ? g.pair?.[s] : selecting ? (s === side ? own : enemy) : undefined;
  const showDuelistRules = g.phase !== "done" && !replay.step?.card;
  const preview = hovered?.source.isConnected ? hovered : focused?.source.isConnected ? focused : undefined;
  const inspected = preview?.entry;
  const detail = inspected && "side" in inspected && (!inspected.engaged || duelistIndex(inspected.side) === inspected.index)
    ? g.players[inspected.side].line[inspected.index] : undefined;
  const detailValues = inspected && "side" in inspected && g.pair?.[inspected.side] === inspected.index ? replay.values?.[inspected.side] : undefined;
  const inspect = (entry: ArenaInspection) => {
    const read = (source: HTMLElement): ArenaPreview => {
      const field = arena.current!.getBoundingClientRect(), card = source.getBoundingClientRect();
      return { entry, source, dock: card.left - field.left > field.right - card.right ? "left" : "right" };
    };
    return {
      onPointerEnter: (event: React.PointerEvent<HTMLElement>) => setHovered(read(event.currentTarget)),
      onPointerLeave: () => setHovered(undefined),
      onPointerDown: (event: React.PointerEvent<HTMLElement>) => {
        pointerFocus.current = event.currentTarget;
        setFocused(undefined);
      },
      onPointerUp: () => { pointerFocus.current = null; },
      onPointerCancel: () => { pointerFocus.current = null; },
      onFocus: (event: React.FocusEvent<HTMLElement>) => {
        if (pointerFocus.current === event.currentTarget) return;
        setHovered(undefined);
        setFocused(read(event.currentTarget));
      },
      onBlur: () => setFocused(undefined),
    };
  };
  const drawn = replay.step?.side === side ? replay.draw ?? 0 : 0;
  useEffect(() => { if (g.phase === "done") onFinish(); }, [g.phase, onFinish]);
  useLayoutEffect(() => {
    if (!selecting) return;
    const measure = () => {
      arena.current?.querySelectorAll<HTMLElement>("[data-fighter]").forEach(item => {
        const rect = item.querySelector(".fighter .card")?.getBoundingClientRect();
        if (rect?.width && rect.height) heroOrigins.set(item.dataset.fighter!, rect);
      });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [heroOrigins, selecting]);
  useLayoutEffect(() => {
    if (!(selecting || g.phase === "play" && !active) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    arena.current?.querySelectorAll<HTMLElement>("[data-duelist] .duelist-portrait:not([data-flip])").forEach(portrait => {
      const source = heroOrigins.get(portrait.parentElement!.dataset.duelist!);
      const dest = portrait.getBoundingClientRect();
      if (!source || !dest.height || !dest.width) return;
      portrait.style.setProperty("--hero-x", `${source.x + (source.width - dest.width) / 2 - dest.x}px`);
      portrait.style.setProperty("--hero-y", `${source.y + (source.height - dest.height) / 2 - dest.y}px`);
      portrait.style.setProperty("--hero-scale", String(source.height / dest.height));
      portrait.dataset.flip = "true";
    });
  }, [active, enemy, g.pair, g.phase, heroOrigins, own, selecting]);
  useLayoutEffect(() => {
    if (!engaged.length || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    arena.current?.querySelectorAll<HTMLElement>(".rail-own").forEach((slot, i) => {
      if (!engaged[i]) return;
      const { x, y, width } = slot.getBoundingClientRect();
      slot.animate([{ transform: `translate(${engaged[i].x - x}px,${engaged[i].y - y}px) scale(${engaged[i].width / width})` }, { transform: "none" }],
        { duration: 360, easing: "cubic-bezier(.22,.7,.35,1)" });
    });
  }, [engaged]);
  if (g.phase === "done" && !replay.step) return <MatchResult game={g} busy={busy} openJournal={openJournal} exit={destination => {
    setBusy(true); void exit(destination).catch(() => {}).finally(() => setBusy(false));
  }} />;
  function act(action: unknown, onAccepted?: () => void) {
    if (Date.now() + clockOffset >= g.deadline) return;
    setBusy(true);
    void call<View>({ op: "act", id: g.id, phase: g.phase, turn: g.turn, action })
      .then(view => { onAccepted?.(); update(view); }).catch(() => setEngaged([])).finally(() => setBusy(false));
  }
  const choices = picks.length === 0 ? g.first : picks.length === 1 ? g.second[picks[0].index] ?? [] : [];
  const canAct = !busy && !g.locked && !replay.step && !expired;
  const targets = !g.locked && targetCard !== undefined ? choices.filter(p => p.index === targetCard) : [];
  const targetKind = targetCard === undefined ? undefined : cardTarget(g.hand[targetCard]);
  function chooseTarget(p: Pick) {
    if (!canAct) return;
    setPicks([...picks, p]); setTargetCard(undefined);
  }
  function engage() {
    setHovered(undefined);
    setFocused(undefined);
    setEngaged(picks.map(p => {
      const rect = arena.current?.querySelectorAll(".hand-slot > .card")[p.index]?.getBoundingClientRect();
      return { id: g.hand[p.index], x: rect?.x ?? 0, y: rect?.y ?? 0, width: rect?.width ?? 1 };
    }));
    if (picks.length) soundCue("engage");
    act({ kind: "play", picks });
  }
  function discard() {
    const field = arena.current;
    const bounds = field?.closest(".combat-board")?.getBoundingClientRect();
    const target = field?.querySelector(".duel-plate-own [data-discard-target]")?.getBoundingClientRect();
    const hand = field?.querySelectorAll(".hand-slot > .card");
    const flights = bounds && target && !matchMedia("(prefers-reduced-motion: reduce)").matches ? drops.flatMap(index => {
      const box = hand?.[index]?.getBoundingClientRect();
      if (!box?.width) return [];
      return [{ id: g.hand[index], x: box.left - bounds.left, y: box.top - bounds.top, width: box.width,
        dx: target.left + target.width / 2 - box.left - box.width / 2, dy: target.top + target.height / 2 - box.top - box.height / 2 }];
    }) : [];
    act({ kind: "discard", indices: drops }, () => {
      if (!drops.length) return;
      setHovered(undefined);
      setFocused(undefined);
      soundCue("discard");
      if (flights.length) animateDiscard(flights);
    });
  }
  const fighterTarget = (s: 0 | 1, index: number) =>
    targetKind !== "attachment" && s === (targetKind === "enemy" ? vs : side) ? targets.find(p => p.target === index) : undefined;
  const attachments = (s: 0 | 1, i: number) => {
    const f = g.players[s].line[i];
    const attached = Object.values(f.attached);
    if (!attached.length) return null;
    const fighterKey = `${s}-${f.id}`, panelId = `attachments-${fighterKey}`;
    const attachmentTarget = (serial: number) => targetKind === "attachment" && s === vs && g.pair?.[s] === i ? targets.find(p => p.target === serial) : undefined;
    const targeting = targets.length > 0 && targetKind === "attachment";
    const stackSelectable = canAct && attached.some(a => attachmentTarget(a.serial));
    const panelOpen = attached.length > 3 && attachmentPanel === fighterKey;
    const attachmentCards = (items: typeof attached) => items.map(a => {
      const pick = attachmentTarget(a.serial);
      const selectable = !!pick && canAct;
      const title = `${nameOf(a.id)}${a.forgeLevel ? ` · Forge +${a.forgeLevel}` : ""}`;
      return <div className="attachment-item" key={a.serial}>
        <button type="button" className="attachment-mini" data-target={targeting ? selectable ? "legal" : "illegal" : undefined}
          data-unselectable={targeting && !selectable || undefined}
          title={title} aria-label={pick ? `Cibler ${nameOf(a.id)}` : title} aria-disabled={targeting ? !selectable : undefined}
          {...inspect({ card: a.id })}
          onClick={selectable ? () => { setAttachmentPanel(undefined); chooseTarget(pick); } : undefined}>
          <CardArt id={a.id} eager />{!!a.forgeLevel && <b>+{a.forgeLevel}</b>}
        </button>
      </div>;
    });
    return <div className="fighter-attachments" data-open={panelOpen || undefined}
      aria-label={`Attaches de ${nameOf(f.id)}`} role="group" onKeyDown={e => {
        if (e.key !== "Escape" || !panelOpen) return;
        e.currentTarget.querySelector<HTMLButtonElement>(".attachment-stack")?.focus();
        setAttachmentPanel(undefined);
      }}>
      {attachmentCards(attached.slice(0, 3))}
      {attached.length > 3 && <>
        <button type="button" className="attachment-stack" aria-expanded={panelOpen} aria-controls={panelOpen ? panelId : undefined}
          aria-label={`Voir les ${attached.length} attaches de ${nameOf(f.id)}`}
          data-target={targeting ? stackSelectable ? "legal" : "illegal" : undefined}
          data-unselectable={targeting && !stackSelectable || undefined}
          onClick={() => setAttachmentPanel(panelOpen ? undefined : fighterKey)}>
          <CardArt id={attached[3].id} eager /><b aria-hidden="true">+{attached.length - 3}</b>
        </button>
        {panelOpen && <div className="attachment-panel" id={panelId} role="group" aria-label={`Liste des attaches de ${nameOf(f.id)}`}>
          <strong>{nameOf(f.id)}</strong><div className="attachment-panel-cards">{attachmentCards(attached)}</div>
        </div>}
      </>}
    </div>;
  };
  const line = (s: 0 | 1) => <div className="line" role="group" aria-label={s === side ? "Votre ligne" : "Ligne adverse"}>{g.players[s].line.map((f, i) => {
    if (duelistIndex(s) === i) return null;
    const effects = replay.effects.filter(effect => effect.side === s && effect.hero === f.id);
    const spiritBonus = f.lastingSpirit ?? 0;
    const dead = f.dead;
    const status = dead ? "Éliminé" : f.sleepTurn === g.turn ? "Endormi" : f.tilted ? "Incliné" : "";
    const target = fighterTarget(s, i);
    const canChoose = !!target || g.phase === "pair" && active && !f.tilted;
    const selectable = canAct && !dead && canChoose;
    return <div key={f.id} className={`fighter-item f${heroes[f.id].faction}`} data-fighter={`${s}-${f.id}`} data-target={!dead && targets.length && targetKind !== "attachment" ? selectable ? "legal" : "illegal" : undefined} data-falling={effects.some(effect => effect.kind === "death") || undefined}>
      <button type="button" className={`fighter f${heroes[f.id].faction} ${dead ? "dead" : f.tilted ? "tilted" : ""}`}
      aria-label={[nameOf(f.id), dead ? "" : `${f.hp} PV`, status].filter(Boolean).join(" · ")}
      aria-pressed={g.phase === "pair" ? i === (s === side ? own : enemy) : g.pair?.[s] === i}
      aria-disabled={!selectable} data-unselectable={!dead && !selectable || undefined} tabIndex={dead ? -1 : undefined}
      {...(!dead ? inspect({ side: s, index: i }) : {})}
      onClick={() => {
        if (!selectable) return;
        if (target) { chooseTarget(target); return; }
        if (i === (s === side ? own : enemy)) return;
        const rect = arena.current?.querySelector(`[data-fighter="${s}-${f.id}"] .fighter .card`)?.getBoundingClientRect();
        if (rect?.width && rect.height) heroOrigins.set(`${s}-${f.id}`, rect);
        setHovered(undefined);
        setFocused(undefined);
        soundCue("select");
        if (s === side) setOwn(i); else setEnemy(i);
      }}>
      {dead ? <Tombstone id={f.id} /> : <CardFace id={f.id} hp={f.hp} spiritBonus={spiritBonus} pulse={effects.flatMap(effect => effect.gem ? [effect.gem] : [])} eager compact combat>
        {status && <small className="fighter-status">{status}</small>}
      </CardFace>}
    </button><div className="fighter-markers">
      {!f.dead && ([
        ["✦", spiritBonus, "Esprit permanent"],
        ["✚", f.regeneration, "Régénération : +1 PV à la fin de chaque duel restant"],
        ["◉", f.poison, "Poison : 1 dégât direct à la fin de chaque duel restant"],
        ["◉", f.delayedDamage, "Dégâts directs à la fin du prochain duel"],
        ["↑", f.familiarAmbush, "Sève du revers : bonus d’Attaque au début du prochain duel"],
        ["↓", f.wither, "Affaiblissement : malus d’Attaque au prochain duel"],
        ["☾", f.sleepTurn === g.turn ? 1 : undefined, "Sommeil : ni carte ni frappe ce tour"],
        ["✧", f.hypergamyUntil === undefined || f.hypergamyUntil < g.turn ? undefined : f.hypergamyUntil - g.turn + 1, "Hypergamy : tours restants, tour actuel inclus"],
        ["◇", f.chudusDrawSpirit, "Il prend tout : Esprit réservé pour le prochain duel de Chadus"],
      ] as const).map(([icon, value, label]) => !!value && <span className="fighter-condition" key={label} title={`${label} · ${value}`} aria-label={`${label} · ${value}`} tabIndex={0}>{icon}<b>{value}</b></span>)}
    </div>
    {!dead && attachments(s, i)}
    {effects[0]?.kind === "damage" && <DuelImpact key={`hit-${replay.index}-${replay.segment}`} damage={effects[0].damage!} />}
    <DuelEffects key={`${replay.index}-${replay.segment}`} effects={effects} />
    </div>;
  })}</div>;
  const candidate = (p: Pick) => {
    if (p.target === undefined) return nameOf(g.hand[p.index]);
    const kind = cardTarget(g.hand[p.index]);
    if (kind === "attachment") {
      const attachment = Object.values(g.players[vs].line[g.pair![vs]].attached).find(o => o.serial === p.target);
      return `${nameOf(g.hand[p.index])} → ${attachment ? nameOf(attachment.id) : "Objet"}`;
    }
    const targetSide = kind === "enemy" ? vs : side;
    return `${nameOf(g.hand[p.index])} → ${nameOf(g.players[targetSide].line[p.target].id)}`;
  };
  const duelHero = (s: 0 | 1) => {
    const roster = g.players[s].line;
    const selected = duelistIndex(s);
    if (selected === undefined) return null;
    const hero = roster[selected];
    const stats = heroes[hero.id];
    const values = replay.values?.[s];
    const effects = replay.effects.filter(effect => effect.side === s && effect.hero === hero.id);
    const dead = hero.dead;
    const target = fighterTarget(s, selected);
    const illegal = targets.length > 0 && targetKind !== "attachment" && !(target && canAct);
    return <div key={`${s}-${hero.id}`} className={`duel-hero f${stats.faction}`} data-camp={s === side ? "own" : "enemy"}
      data-duelist={`${s}-${hero.id}`} data-falling={effects.some(effect => effect.kind === "death") || undefined}>
      {dead ? <Tombstone id={hero.id} /> :
        <div className="duelist-portrait" tabIndex={0} aria-label={`Examiner ${stats.name}`} data-unselectable={illegal || undefined}
          {...inspect({ side: s, index: selected, engaged: true })}>
          <img className="art" src={`/cards/${hero.id}-cutout.webp`} width={640} height={960} alt="" decoding="async" />
        </div>}
      {!dead && target && <button type="button" className="duelist-target" data-target={canAct ? "legal" : undefined} aria-disabled={!canAct} data-unselectable={!canAct || undefined}
        {...inspect({ side: s, index: selected, engaged: true })}
        onClick={() => chooseTarget(target)}>Cibler {stats.name}</button>}
      {!dead && fighting && attachments(s, selected)}
      {!dead && <HeroStats key={effects.length ? replay.index : "idle"} hero={stats} hp={values?.hp ?? hero.hp} values={values?.stats ?? { ...stats, spi: stats.spi + (hero.lastingSpirit ?? 0) }} pulse={effects.flatMap(effect => effect.gem ? [effect.gem] : [])} large identityAt={s === side ? "hp" : "spirit"} />}
      {effects[0]?.kind === "damage" && <DuelImpact key={`hit-${replay.index}-${replay.segment}`} damage={effects[0].damage!} />}
      <DuelEffects key={`effects-${replay.index}-${replay.segment}`} effects={effects} />
      {showDuelistRules && !dead && <DuelistRules id={hero.id} />}
    </div>;
  };
  const plate = (s: 0 | 1) => <div className={`duel-plate duel-plate-${s === side ? "own" : "enemy"}`}>
    <span className="duel-profile"><ProfileAvatar url={g.avatars?.[s]} hero={g.players[s].line[0].id} />
      {g.wins && <span className="duel-wins" title="Victoires">{g.wins[s]}</span>}
    </span>
    <div className="plate-info"><strong>{g.names?.[s] ?? (s === side ? "Vous" : "Adversaire")}</strong>
      <span className="duel-play-order">Ordre de jeu · {s === g.active ? 1 : 2}</span>
    </div>
    <div className="plate-counters">
      <span data-draw-target title="Cartes en main"><DuelCounterIcon kind="hand" />{g.players[s].handCount}</span>
      <span data-draw-source title="Cartes en pioche"><DuelCounterIcon kind="deck" />{g.players[s].deckCount}</span>
      <span data-discard-target title="Cartes défaussées"><DuelCounterIcon kind="discard" />{g.players[s].discardCount}</span>
    </div>
  </div>;
  const committed = g.duel?.steps.filter(step => step.card) ?? [];
  const canChain = g.phase === "play" && !g.locked && picks.length > 0 && (g.second[picks[0].index]?.length ?? 0) > 0;
  const rail = (owner: 0 | 1) => {
    if (!fighting) return null;
    const steps = committed.flatMap((step, i) => step.side === owner ? [{ step, i }] : []);
    const first = Math.max(0, steps.reduce((last, { i }, index) => i <= replay.revealed ? index : last, 0) - 1);
    return <div className="rail-row" data-camp={owner === side ? "own" : "enemy"} role="group"
      aria-label={owner === side ? "Vos cartes engagées" : "Cartes adverses engagées"}>{steps.length ? steps.slice(first, first + 2).filter(({ i }, n) => n === 0 || i <= replay.revealed).map(({ step, i }) => i < replay.revealed ?
      <span className="rail-card" key={i} data-rail-index={i} title={step.label} tabIndex={0}
        {...inspect({ card: step.card! })}><span className="rail-surface"><CardFace id={step.card!} eager compact combat /></span></span> :
      <span className="rail-card" key={i} data-rail-index={i} aria-hidden="true"><span className="rail-surface rail-back">◇</span></span>) :
      owner === vs ? <span className="rail-card" aria-label="Engagement adverse">
        <span className={g.phase === "play" && g.commitments[vs] ? "rail-surface rail-back" : "rail-placeholder rail-back"}>1</span>
      </span> :
        Array.from({ length: canChain || picks.length > 1 || engaged.length > 1 ? 2 : 1 }, (_, i) => {
          const id = engaged[i]?.id ?? g.hand[picks[i]?.index];
          return <span className="rail-card rail-own" key={i} aria-label={`Engagement ${i + 1}${id ? ` · ${nameOf(id)}` : ""}`}
            {...(id ? { tabIndex: engaged[i] ? 0 : undefined, ...inspect({ card: id }) } : {})}>
            {id ? <span className="rail-surface"><CardFace id={id} eager compact combat /></span> : <span className="rail-placeholder rail-back">{i + 1}</span>}
            {id && !engaged[i] && canAct && <button type="button" className="hand-pick" aria-label={`Retirer ${nameOf(id)}`}
              onClick={() => { setPicks(picks.slice(0, i)); setTargetCard(undefined); setHovered(undefined); setFocused(undefined); }} />}
          </span>;
        })}</div>;
  };
  const waiting = selecting ? !active : g.locked;
  const status = replay.step ? "Résolution du duel" : expired ? "Temps écoulé" : waiting ? "En attente de l’adversaire…" :
    selecting ? "Choisissez vos héros" : g.phase === "play" ? "Choisissez vos cartes" : "Défaussez ou gardez votre main";
  return <section className="arena arena-canvas" ref={arena}>
    {plate(vs)}{plate(side)}
    <div className="duel-roster enemy-roster">{line(vs)}{rail(vs)}</div>
    <div className="duel-roster own-roster">{line(side)}{rail(side)}</div>
    <div className="duel-champions">{duelHero(vs)}{duelHero(side)}</div>
    <div className="arena-rail">
      <div className="arena-turn">
        <h2>Tour {g.turn}</h2>
        <span className="initiative"><b aria-hidden="true">{active ? 1 : 2}</b>
          <span className="sr-only">{active ? "Votre initiative" : "Initiative adverse"}</span></span>
      </div>
      <div className={`duel-status${selecting && !replay.step ? " duel-selection-hint" : ""}`}>
        <strong role="status">{status}</strong>
        {selecting && !replay.step && <span>Le joueur à l’initiative choisit les deux héros. L’autre découvre ses choix à la validation.</span>}
      </div>
      {(g.phase !== "done" || replay.step) && <div className="duel-phase-control">
        {replay.step || expired ? null :
          waiting ?
          <span className="duel-control" data-control="wait" role="status" aria-label="En attente de l’adversaire" title="En attente de l’adversaire"><DuelControlIcon kind="wait" /></span> :
          g.phase === "pair" ? <DuelControl kind="play" label="Confirmer le duel" disabled={own === undefined || enemy === undefined || busy} onClick={() => act({ kind: "pair", own, enemy })} /> :
          g.phase === "play" ? <DuelControl kind="play" label={picks.length ? "Verrouiller les cartes" : "Passer"} disabled={busy || targets.length > 0} onClick={engage} /> :
          <DuelControl kind="discard" label={drops.length ? "Défausser" : "Garder la main"} disabled={busy} onClick={discard} />}
      </div>}
    </div>
    {preview && (detail && !detail.dead || inspected && "card" in inspected) && <aside className="arena-detail" data-dock={preview.dock}>
      {detail ? <CardFace id={detail.id} hp={detailValues?.hp ?? detail.hp} spiritBonus={detail.lastingSpirit} stats={detailValues?.stats} eager inspection combat />
        : "card" in preview.entry && <CardFace id={preview.entry.card} eager inspection combat />}
    </aside>}
    {g.phase !== "done" && <>
      <div className="arena-actions">
        {g.phase === "play" && !g.locked && <>
          {targets.length > 0 && <div className="toolbar"><b>Choisissez une cible</b>{targets.map(p => <button key={`${p.index}-${p.target}`} disabled={busy} onClick={() => chooseTarget(p)}>{candidate(p)}</button>)}<button onClick={() => setTargetCard(undefined)}>Annuler le ciblage</button></div>}
          {picks.length > 0 && <p>{picks.map(candidate).join(" puis ")}</p>}
        </>}
      </div>
    </>}
    {(g.phase !== "done" || replay.step) &&
      <div className="hand" role="group" aria-label="Votre main">
      {!replay.step && <DuelTimer remaining={remaining} duration={g.phaseDuration} />}
      {g.hand.map((id, i) => {
        const eligible = choices.some(p => p.index === i);
        const available = canAct && (g.phase === "discard" || g.phase === "play" && eligible);
        const selected = picks.some(p => p.index === i) || drops.includes(i);
        const committed = g.phase === "play" && selected && engaged.length > 0;
        return <div key={`${i}-${id}`} className="hand-slot" title={nameOf(id)} data-engaged={committed || undefined}
          data-discarded={g.phase === "discard" && g.locked && selected || undefined} data-selected={selected} data-unselectable={!available || undefined}
          {...(!committed ? inspect({ card: id }) : {})}>
          <CardFace id={id} eager compact combat />
          <button type="button" className="hand-pick" aria-label={nameOf(id)} aria-pressed={selected} aria-disabled={!available} onClick={() => {
            if (!available) return;
            if (g.phase === "discard") setDrops(drops.includes(i) ? drops.filter(n => n !== i) : [...drops, i]);
            else {
              const variants = choices.filter(p => p.index === i);
              if (variants.length === 1 && variants[0].target === undefined) chooseTarget(variants[0]);
              else setTargetCard(i);
            }
          }} />
        </div>;
      })}
      {Array.from({ length: drawn }, (_, i) => <span key={`draw-space-${i}`} className="hand-draw-space" data-draw-space aria-hidden="true" />)}
      {Array.from({ length: Math.max(0, 5 - g.hand.length - drawn) }, (_, i) => <span key={`empty-${i}`} className="hand-empty" aria-hidden="true" />)}
      </div>}
    {g.phase === "pair" && ([side, vs] as const).map(s => refill[s] > 0 &&
      <DuelDraw key={`refill-${g.turn}-${s}`} count={refill[s]} own={s === side} sound={s === side || !refill[side]} />)}
    {!!replay.draw && replay.step?.side !== undefined &&
      <DuelDraw key={`draw-${replay.index}`} count={replay.draw} own={replay.step.side === side} />}
    <DuelReplay replay={replay} side={side} />
  </section>;
}

export default function Home() {
  const [db, setDb] = useState<SupabaseClient | null>(null), [session, setSession] = useState<Session | null>(null);
  const clientRef = useRef<SupabaseClient>(undefined);
  const [profile, setProfile] = useState<Profile | null>(null), [tab, setTab] = useState<Tab>("Jouer"), [error, report] = useState("");
  const [lobby, setLobby] = useState<Lobby>({}), [view, setView] = useState<View | null>(null), [deckId, setDeckId] = useState("B"), [code, setCode] = useState("");
  const [leaders, setLeaders] = useState<Leader[]>([]), [history, setHistory] = useState<History[]>([]);
  const [draw, setDraw] = useState<{ id: string; opening: string }>(), [revealed, setRevealed] = useState(false);
  const [busy, setBusy] = useState(false), [ready, setReady] = useState(false);
  const [combatAudioHost, setCombatAudioHost] = useState<HTMLDivElement | null>(null);
  const [recent, setRecent] = useState<{ owner: string; opponents: RecentOpponent[] }>();
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [recoveryCode, setRecoveryCode] = useState<{ owner: string; value: string }>(), [issuingCode, setIssuingCode] = useState(false);
  const token = session?.access_token;
  const accountId = profile?.id;
  useFriendsPresence(accountId ? token : undefined);
  const showRails = !!profile && tab !== "Créateur de cartes" && !(tab === "Boosters" && draw);
  async function generateCode(account: Session) {
    setIssuingCode(true); report("");
    try { setRecoveryCode({ owner: account.user.id, value: await issueRecoveryCode(account.access_token) }); }
    catch (error) { report((error as Error).message || "Créez votre code de récupération depuis Profil."); }
    finally { setIssuingCode(false); }
  }
  useEffect(() => {
    if (!config.url || !config.key) { setReady(true); return; }
    const client = clientRef.current ??= createClient(config.url, config.key);
    setDb(client);
    const { data } = client.auth.onAuthStateChange((_, next) => { setSession(next); setReady(true); if (!next) { setProfile(null); setView(null); setLobby({}); setTab("Jouer"); setRecoveryCode(undefined); } });
    return () => data.subscription.unsubscribe();
  }, []);
  const call: Api = useCallback(async <T,>(data: Record<string, unknown>, quiet = false) => {
    try {
      const res = await fetch("/api/game", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token ?? ""}` }, body: JSON.stringify(data) });
      const value = await res.json();
      if (!res.ok) throw Error(value.error ?? "Requête impossible.");
      if (!quiet) report("");
      if (typeof value.serverNow === "number") value.clockOffset = value.serverNow - Date.now();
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
    if (token && tab === "Profil") void call<{ history: History[] }>({ op: "history" }).then(r => setHistory(r.history)).catch(() => {});
  }, [tab, call, token]);
  useEffect(() => {
    if (!token || !accountId) return;
    let cancelled = false;
    void call<{ opponents: RecentOpponent[] }>({ op: "recentOpponents" }, true).then(({ opponents }) => {
      if (!cancelled) setRecent({ owner: accountId, opponents });
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [token, accountId, call, view?.phase === "done"]);
  const onFinish = useCallback(() => { void refresh().catch(() => {}); }, [refresh]);
  function enter(op: string) {
    setBusy(true); void call<Lobby>({ op, deckId, code }).then(setLobby).catch(() => {}).finally(() => setBusy(false));
  }
  function booster(buy: boolean) {
    const operation = crypto.randomUUID();
    setBusy(true); void call<{ card: string }>({ op: "booster", buy, operation })
      .then(r => { setDraw({ id: r.card, opening: operation }); return refresh(); }).catch(() => {}).finally(() => setBusy(false));
  }
  function resetBooster() { setDraw(undefined); setRevealed(false); }
  async function uploadAvatar(file: File) {
    if (!db || !profile) return;
    setUploadingAvatar(true); report("");
    try {
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 10 * 1024 * 1024)
        throw Error("Choisissez une image JPEG, PNG ou WebP de 10 Mo maximum.");
      const image = await resizeAvatar(file);
      const { error } = await db.storage.from("avatars").upload(`${profile.id}/avatar.webp`, image,
        { upsert: true, contentType: "image/webp", cacheControl: "60" });
      if (error) throw Error("Impossible d’envoyer la photo. Réessayez.");
      const { avatar_url } = await call<{ avatar_url: string }>({ op: "avatar" });
      setProfile(current => current?.id === profile.id ? { ...current, avatar_url } : current);
    } catch (err) { report((err as Error).message); }
    finally { setUploadingAvatar(false); }
  }
  const avatar = profile?.decks[deckId]?.heroes[0] ?? starterDecks[0].heroes[0];
  const shop = !!profile && tab === "Boosters";
  const openingPack = shop && !!draw;
  const landing = !!profile && tab === "Jouer";
  const opponents = recent?.owner === accountId ? recent?.opponents : undefined;
  const deckChoice = profile && <label>Votre deck<select value={Object.hasOwn(profile.decks, deckId) ? deckId : "B"} onChange={e => setDeckId(e.target.value)}>
    {Object.entries(profile.decks).map(([id, d]) => <option key={id} value={id}>{d.name}</option>)}</select></label>;
  return <GameAudio mode={view?.phase === "done" ? "result" : view ? "combat" : "menu"} controlsHost={combatAudioHost}><main inert={!!view} aria-hidden={view ? true : undefined}
    className={openingPack ? "booster-screen" : `hub-screen${session && profile ? " account-screen" : " entry-screen"}`}>
    {!openingPack && <div className="hub-clouds" aria-hidden="true"><span /><span /></div>}
    {!openingPack && <header className="masthead"><h1><img className="faction-logo" src="/faction-logo.webp" width="980" height="358" alt="FACTION" /></h1>
      {profile && <><div className="identity"><ProfileAvatar url={profile.avatar_url} hero={avatar} /><b>{profile.pseudo}</b></div>
      <div className="account-balances" role="group" aria-label="Vos réserves">
        <div className="balance-item"><span className="currency" role="img" aria-label={`${profile.coins} épées`}><img src="/ui/sword.webp" alt="" /><span>{profile.coins}</span></span>
          <button className="e-btn-gold" type="button" aria-label="Boutique · Épées" onClick={() => setTab("Boosters")}>+</button></div>
        <div className="balance-item"><span className="currency" role="img" aria-label={`${profile.boosters} ${profile.boosters === 1 ? "booster gratuit" : "boosters gratuits"}`}><img src="/ui/boosters.webp" alt="" /><span>{profile.boosters}</span></span>
          <button className="e-btn-gold" type="button" aria-label="Boutique · Boosters" onClick={() => setTab("Boosters")}>+</button></div>
      </div>
      <button className="account-signout" type="button" aria-label="Se déconnecter" title="Déconnexion" onClick={() => void db?.auth.signOut()}>⏻</button></>}</header>}
    {!view && error && <p role="alert" className="error">{error}</p>}
    {!view && recoveryCode && session?.user.id === recoveryCode.owner && <RecoveryCode code={recoveryCode.value} dismiss={() => setRecoveryCode(undefined)} />}
    {!ready ? <p>Chargement…</p> : !db ? <p className="panel">Supabase n’est pas configuré.</p> : !session ? <Auth db={db} report={report} onSignup={account => void generateCode(account)} />
    : !profile ? <p>Chargement du profil…</p> : <>
      {!openingPack && <nav className="main-menu" aria-label="Menu principal">
        <button aria-pressed={tab === "Jouer" || tab === "Partie privée"} onClick={() => setTab("Jouer")}><img src="/ui/combat.webp" alt="" /><span>Jouer</span></button>
        {(Object.entries(menuIcons) as [keyof typeof menuIcons, string][]).map(([t, icon]) => <button key={t} aria-pressed={tab === t} aria-label={t === "Créateur de cartes" ? t : undefined} onClick={() => setTab(t)}><img src={`/ui/${icon}.webp`} alt="" /><span>{t === "Boosters" ? "Boutique" : t === "Créateur de cartes" ? "Créateur" : t}</span></button>)}
      </nav>}
      {showRails && <AccountMissions key={profile.id} profile={profile} inCombat={!!view} />}
      {landing && <div className="account-home">
        <section className="e-window lobby-panel">
          <div className="account-banner"><h2>Arène</h2></div>
          <div className="lobby-actions">
          {lobby.match && !view ? <p role="status">Préparation de la partie…</p> : lobby.queued ? <p role="status">En file « Combat » : recherche d’un adversaire…</p> : <>
          <button className="primary combat-launch" disabled={busy || !!lobby.code} onClick={() => enter("queue")}><img src="/ui/combat.webp" alt="" /> Combat</button>
          <button className="private-launch e-btn-gold" onClick={() => setTab("Partie privée")}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><circle cx="16" cy="8" r="5"/><path d="m12.5 11.5-9 9m1.5-1.5 2 2m0-4 2 2"/></svg>
            Partie privée
          </button>
          </>}
          <div className="deck-active"><p>Deck : {profile.decks[deckId]?.name ?? profile.decks.B?.name}</p>
            <details className="landing-deck"><summary>Deck actif</summary>{deckChoice}</details>
          </div>
          {(lobby.queued || lobby.code) && <button className="e-btn-secondary" disabled={busy} onClick={() => enter("leave")}>Annuler l’attente</button>}
          </div>
        </section>
      </div>}
      {tab === "Partie privée" && <section className="e-window account-window private-lobby-panel" aria-label="Salon privé">
        <WindowTitle title="Partie privée" icon="combat" close={() => setTab("Jouer")} />
        <div className="utility-body private-lobby-body">
        {lobby.match && !view ? <p>Préparation de la partie…</p> : <>
        {deckChoice}
        {lobby.code ? <p>Code à partager : <strong data-testid="lobby-code" className="code">{lobby.code}</strong>{" "}
          <button className="e-btn-gold" onClick={() => void navigator.clipboard.writeText(lobby.code!).catch(() => report("Copiez le code affiché."))}>Copier le code</button></p> : <div className="toolbar">
          <button className="e-btn-gold" disabled={busy || !!lobby.queued} onClick={() => enter("create")}>Créer un salon</button>
          <label>Code du salon<input value={code} onChange={e => setCode(e.target.value.toUpperCase())} maxLength={8} /></label>
          <button className="e-btn-gold" disabled={busy || code.trim().length !== 8 || !!lobby.queued} onClick={() => enter("join")}>Rejoindre</button></div>}
        </>}
        {(lobby.queued || lobby.code) && <button className="e-btn-secondary" disabled={busy} onClick={() => enter("leave")}>Annuler l’attente</button>}
        </div>
      </section>}
      {showRails && <SocialRail onInvite={() => setTab("Partie privée")}>
        {token && !view && <FriendsPanel key={profile.id} token={token} deckId={Object.hasOwn(profile.decks, deckId) ? deckId : "B"} onLobby={setLobby} />}
        <h3>Adversaires récents</h3>
        {opponents?.length ? <ul>{opponents.map(opponent => <li key={opponent.id} className="social-row">
          <span className="social-avatar"><ProfileAvatar url={opponent.avatar_url} hero={starterDecks[0].heroes[0]} /></span><span>{opponent.pseudo}</span>
        </li>)}</ul> : <p>Aucun adversaire récent.</p>}
      </SocialRail>}
      {tab === "Collection" && <CollectionCards owned={profile.collection} openShop={() => setTab("Boosters")} close={() => setTab("Jouer")} />}
      {tab === "Decks" && <DeckEditor profile={profile} call={call} refresh={refresh} play={id => { setDeckId(id); setTab("Jouer"); }} />}
      {tab === "Créateur de cartes" && <CardCreator db={db} author={profile.id} />}
      {shop && <section className={`booster-stage${draw ? "" : " e-window booster-shop"}`} aria-label={`Ouvrir un booster · ${boosterHeroPercent} % de chance de tirer un personnage ultra rare`}>
        {!draw && <header className="e-window-title booster-shop-title"><img src="/ui/boosters.webp" alt="" /><h2>Boutique</h2>
          <button className="e-btn-secondary" aria-label="Retour au jeu" disabled={busy} onClick={() => setTab("Jouer")}>×</button>
        </header>}
        {!draw && <div className="booster-balance" role="status" aria-label={`${profile.boosters} booster(s) gratuit(s) · ${profile.coins} épées`}>
          <span><img src="/ui/boosters.webp" alt="" />{profile.boosters}</span>
          <span><img src="/ui/sword.webp" alt="" />{profile.coins}</span>
        </div>}
        <div className={`pack-display${revealed && draw && heroes[draw.id]?.rarity === "ultra" ? " ultra-reveal" : ""}`} key={draw?.opening}>
          {!draw ? <div className="pack-offer"><span className="booster-pack" aria-hidden="true"><span className="pack-half pack-top" /><span className="pack-half pack-bottom" /></span>
            <button className="e-btn-gold pack-price" disabled={busy || (profile.boosters < 1 && profile.coins < 20)}
            aria-label={profile.boosters > 0 ? "Ouvrir un booster gratuit" : "Acheter et ouvrir · 20 épées"}
            onClick={() => booster(profile.boosters < 1)}>
            {profile.boosters > 0 ? "Ouvrir · Gratuit" : <><img src="/ui/sword.webp" alt="" />20 épées</>}
          </button></div> : <>
            <div className="booster-pack opened" aria-hidden="true"><span className="pack-half pack-top" /><span className="pack-half pack-bottom" /></div>
            <span className="pack-flash" aria-hidden="true" /><img className="pack-sword" src="/ui/sword.webp" alt="" />
            {revealed && heroes[draw.id]?.rarity === "ultra" && <span className="ultra-burst" aria-hidden="true" />}
            <div className="draw">
              {revealed ? <CardFlip id={draw.id} count={profile.collection[draw.id]} /> :
                <button className={`booster-card-back drop-${(heroes[draw.id] ?? cards[draw.id]).rarity}`} aria-label="Retourner la carte" onClick={() => setRevealed(true)}>✦</button>}
            </div>
          </>}
        </div>
        {revealed && <button className="e-btn-gold booster-done" disabled={busy} onClick={resetBooster}>Terminé</button>}
      </section>}
      {tab === "Classement" && <section className="e-window account-window account-ranking" aria-label="Classement">
        <WindowTitle title="Classement" icon="classement" close={() => setTab("Jouer")} />
        <div className="utility-body"><p>Toutes les victoires comptent, y compris en partie privée.</p>
          <table><thead><tr><th scope="col">Rang</th><th scope="col">Pseudo</th><th scope="col">Victoires</th></tr></thead><tbody>{leaders.map((l, i) =>
            <tr key={i}><td>{leaders.findIndex(x => x.wins === l.wins) + 1}</td><td>{l.pseudo}</td><td>{l.wins}</td></tr>)}</tbody></table>
        </div>
      </section>}
      {tab === "Profil" && <section className="e-window account-window account-profile" aria-label="Profil">
        <WindowTitle title="Profil" icon="profil" close={() => setTab("Jouer")} />
        <div className="utility-body">
        <div className="profile-summary"><ProfileAvatar url={profile.avatar_url} hero={avatar} />
          <div><strong>{profile.pseudo}</strong><p>{profile.coins} épées · {profile.wins} victoire(s)</p></div>
        </div>
        <label>Changer la photo de profil<input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploadingAvatar} onChange={e => {
          const file = e.currentTarget.files?.[0];
          e.currentTarget.value = "";
          if (file) void uploadAvatar(file);
        }} /></label>
        {uploadingAvatar && <p role="status">Envoi de la photo…</p>}
        <h3>Historique</h3>{history.length ? <ul>{history.map(h => <li key={h.id}>{h.result} · {h.mode === "private" ? "Privé" : "Combat"} · {h.reason}</li>)}</ul> : <p>Pas encore de résultat.</p>}
        <div className="toolbar">
          <button className="e-btn-gold" disabled={issuingCode} onClick={() => void generateCode(session)}>Générer un nouveau code de récupération</button>
          <button className="e-btn-secondary" onClick={() => void db?.auth.signOut()}>Déconnexion</button>
        </div>
        </div>
      </section>}
    </>}
  </main>
    {view && <CombatWindow key={view.id} view={view} error={error} audioHost={setCombatAudioHost} call={call} update={update}
      exit={async destination => {
        await call({ op: "ack", id: view.id });
        setView(null); setLobby({}); setTab(destination === "shop" ? "Boosters" : destination === "rematch" && view.mode === "private" ? "Partie privée" : "Jouer");
        if (destination === "rematch") enter(view.mode === "private" ? "create" : "queue");
      }} onFinish={onFinish} />}
  </GameAudio>;
}
