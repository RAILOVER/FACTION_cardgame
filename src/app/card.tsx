import { useLayoutEffect, useRef, type ReactNode } from "react";
import { cards, factions, heroPassive, heroes, type Card, type Class, type Hero, type Race } from "../lib/catalog";
import type { ProposalDraft } from "../lib/card-proposals";
import type { DuelStats } from "../lib/engine";

const rarities = { base: "Base", common: "Courante", rare: "Rare", ultra: "Ultra rare", signature: "Signature" };
export const emblems = { B: "ophir", R: "skald", V: "xibalba", N: "neutral" } as const;
const cardKinds = {
  Action: ["action", "✦"], Objet: ["item", "◆"], Arme: ["equipment", "⚔"],
  Armure: ["equipment", "⛨"], Bijou: ["equipment", "◇"], Familier: ["familiar", "✿"],
  Sortilège: ["spell", "✧"], Théurgie: ["theurgy", "☼"],
};
const artCrops: Record<string, { inset?: string; position?: string; fit?: "contain" | "cover" }> = {
  B23: { inset: "8% 2% var(--art-end)", position: "center", fit: "contain" },
  B40: { inset: "8% 4% var(--art-end)", position: "center", fit: "contain" },
  V23: { position: "center 42%" },
  V39: { position: "center 36%" },
};
const raceMarks: Record<Race, string> = {
  Humain: "humain", Sylvain: "sylvain", Esprit: "esprit", Jaguar: "jaguar", Serpentin: "serpentin",
};
const classMarks: Record<Class, string> = {
  Mage: "mage", Combattant: "combattant", Maraudeur: "maraudeur", Prêtre: "pretre",
};

function Insignia({ id, compact }: { id: string; compact?: boolean }) {
  const size = compact ? 64 : 192;
  if (id === emblems.N) return <img src="/ui/emblem-neutral.webp" alt="" />;
  return <img src={`/ui/hero-medallions/${id}-${size}.webp`} width={size} height={size} alt="" />;
}

function IdentityMedallion<T extends string>({ names, marks, label, compact, className }: {
  names: readonly T[]; marks: Record<T, string>; label: string; compact?: boolean; className?: string;
}) {
  if (!names.length) return null;
  const list = names.join(" · ");
  return <span className={className} role="img" aria-label={`${label} : ${list}`} title={list}>
    {names.length > 1 ? <svg className="medallion-cross" viewBox="0 0 48 48" aria-hidden="true">
      <circle cx="24" cy="24" r="22" fill="#451e16" stroke="#d5a259" strokeWidth="3" />
      <path fill="#ffe6aa" d="M20 9h8l-1 10 8-6 4 7-9 4 9 4-4 7-8-6 1 10h-8l1-10-8 6-4-7 9-4-9-4 4-7 8 6z" />
    </svg> : <Insignia id={marks[names[0]]} compact={compact} />}
  </span>;
}

function HeroIdentity({ hero }: { hero: Hero }) {
  const faction = factions[hero.faction].name;
  return <span className="duelist-medallions" role="group" aria-label="Faction, races et classes">
    <span role="img" aria-label={`Faction : ${faction}`} title={`Faction : ${faction}`}><Insignia id={emblems[hero.faction]} compact /></span>
    <IdentityMedallion names={hero.races} marks={raceMarks} label="Race" compact />
    <IdentityMedallion names={hero.classes} marks={classMarks} label="Classe" compact />
  </span>;
}

function HeroCardMarks({ hero, compact }: { hero: Hero; compact?: boolean }) {
  const faction = factions[hero.faction].name;
  return <span className="hero-marks">
    <span className={compact ? "hero-faction-mark compact-emblem" : "hero-faction-mark"} role="img" aria-label={faction} title={faction}>
      <Insignia id={emblems[hero.faction]} compact={compact} />
    </span>
    <IdentityMedallion names={hero.races} marks={raceMarks} label="Race" className="hero-race-mark" compact={compact} />
    <IdentityMedallion names={hero.classes} marks={classMarks} label="Classe" className="hero-class-mark" compact={compact} />
  </span>;
}

function HeroCardTraits({ hero, withOrigin }: { hero: Hero; withOrigin?: boolean }) {
  const traits = [hero.races.join(" · "), hero.classes.join(" · "), withOrigin && hero.origin].filter(Boolean);
  return <span className="hero-classes"><b>{traits.join(" — ")}</b></span>;
}

export function CardArt({ id, eager, position, fit }: { id: string; eager?: boolean; position?: string; fit?: "contain" | "cover" }) {
  const hero = Object.hasOwn(heroes, id);
  return <img key={id} className="art" src={`/cards/${id}.webp`}
    width={hero ? 640 : 744} height={hero ? 960 : 600} alt="" loading={eager ? "eager" : "lazy"}
    decoding="async" style={position || fit ? { objectPosition: position, objectFit: fit } : undefined} onError={e => { e.currentTarget.dataset.unavailable = ""; }} />;
}

export type Gem = "defense" | "attack" | "spirit" | "hp";

export function HeroStats({ hero, hp, large, values = hero, pulse, identityAt }: { hero: Hero; hp?: number; large?: boolean; values?: DuelStats; pulse?: Gem[]; identityAt?: "spirit" | "hp" }) {
  const stats = [
    ["spirit", "Esprit", values.spi, values.spi > hero.spi ? "boost" : undefined],
    ["attack", "Attaque", `${values.amin}/${values.amax}`, values.amin > hero.amin || values.amax > hero.amax ? "boost" : undefined],
    ["defense", "Défense", values.def, values.def > hero.def ? "boost" : undefined],
    ["hp", "Points de vie", `${Math.max(0, hp ?? hero.hp)}/${hero.hp}`, (hp ?? hero.hp) < hero.hp ? "wounded" : undefined],
  ] as const;
  return <span className={large ? "hero-stats duel-gems" : "hero-stats"} role="group" aria-label="Caractéristiques">
    {stats.map(([key, label, value, state]) => <span key={key} className="stat-gem" data-stat={key} data-value-state={state} data-pulse={pulse?.includes(key) || undefined} title={`${label} : ${value}`}>
      <img src={`/ui/gem-${key}.webp`} alt={label} /><b>{value}</b>
      {key === identityAt && <HeroIdentity hero={hero} />}
    </span>)}
  </span>;
}

type CardProps = {
  id: string;
  count?: number;
  hp?: number;
  spiritBonus?: number;
  stats?: DuelStats;
  eager?: boolean;
  artOverlay?: ReactNode;
  compact?: boolean;
  combat?: boolean;
  expanded?: boolean;
  inspection?: boolean;
  browserPreview?: boolean;
  pulse?: Gem[];
  children?: ReactNode;
};

type ProposalFace = Omit<CardProps, "id"> & { proposal: ProposalDraft; imageUrl?: string };

export function useFitCardText(content: string, minimum: number, enabled = true) {
  const body = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const text = body.current;
    if (!text || !enabled) return;
    const fit = () => {
      text.style.removeProperty("font-size");
      const fits = () => text.scrollHeight <= text.clientHeight && text.scrollWidth <= text.clientWidth;
      if (!text.clientHeight || fits()) return;
      let high = parseFloat(getComputedStyle(text).fontSize);
      let low = Math.min(minimum, high);
      text.style.fontSize = `${low}px`;
      if (!fits() && minimum === 4) {
        text.style.removeProperty("font-size");
        return;
      }
      for (let n = 0; n < 8; n++) {
        const size = (low + high) / 2;
        text.style.fontSize = `${size}px`;
        if (fits()) low = size;
        else high = size;
      }
      text.style.fontSize = `${low}px`;
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(text, { box: "border-box" });
    let observing = true;
    const font = getComputedStyle(text).font;
    if (font) {
      const refit = () => { if (observing) fit(); };
      void document.fonts.load(font, text.textContent ?? "").then(refit, refit);
    }
    return () => { observing = false; observer.disconnect(); };
  }, [content, minimum, enabled]);
  return body;
}

export function CardFace(props: CardProps | ProposalFace) {
  const { count, hp, spiritBonus = 0, stats, eager, artOverlay, compact, combat, expanded, inspection, browserPreview, pulse, children } = props;
  const id = "id" in props ? props.id : "";
  const draft = "proposal" in props ? props.proposal : undefined;
  const imageUrl = "imageUrl" in props ? props.imageUrl : undefined;
  const name = draft?.name.trim() || "Carte sans nom";
  const hero: Hero | undefined = draft?.type === "Héros" ? {
    ...draft, name, rarity: draft.rarity === "ultra" ? "ultra" : "base", ability: draft.effect,
    amin: draft.amin ?? 0, amax: draft.amax ?? 0, def: draft.def ?? 0, spi: draft.spi ?? 0,
    hp: draft.hp ?? 1, order: "", orderTurns: [],
  } : Object.hasOwn(heroes, id) ? heroes[id] : undefined;
  const card: Card = draft && draft.type !== "Héros" ? {
    name, faction: draft.faction, rarity: draft.rarity === "ultra" ? "base" : draft.rarity,
    type: draft.type, slot: draft.slot ?? undefined, text: draft.effect, unique: false, zone: false,
  } : cards[id];
  const entry = hero ?? card;
  const order = hero?.order;
  const effect = hero ? draft ? hero.ability : heroPassive(id) : card.text;
  const magical = !hero && card.effects?.some(({ kind }) => kind === "magic");
  const reminder = !hero && !draft && [
    "Sauf mention contraire, les bonus et malus valent pour ce duel uniquement.",
    card.effects?.some(({ kind }) => kind === "direct" || kind === "flank" || kind === "strike") && "Les dégâts directs ignorent la Défense et l’Esprit.",
    card.effects?.some(({ kind }) => kind === "immunity") && "L’Immunité ne protège pas des frappes.",
    card.chainTo && (card.chainWhen ? "La condition d’Enchaînement se vérifie avant le duel." : "Après cette carte, vous pouvez jouer une deuxième carte du type indiqué, même sans pouvoir d’Enchaînement du héros."),
    card.artisan && "Aster et Styr peuvent jouer une Action après un Objet Artisan.",
  ].filter(Boolean).join(" ");
  const faction = entry.faction === "N" ? "Neutre" : factions[entry.faction].name;
  const races = hero?.races ?? draft?.races ?? (card.race ? [card.race] : []);
  const kind = !hero ? cardKinds[card.slot ?? card.type] : undefined;
  const requirements = draft && !hero ? [...draft.races, ...draft.classes] : !hero && [...new Set([card.race, card.origin && `origine ${card.origin.toLowerCase()}`,
    card.type === "Sortilège" ? "Mage" : card.type === "Théurgie" ? "Prêtre" : undefined, card.restriction].filter(Boolean))];
  const crop = artCrops[id];
  const showCompactRules = !combat || !!hero;
  const compactTitle = useFitCardText(entry.name, 1, !!compact && (!!combat || !!hero));
  const body = useFitCardText([id, effect, order, requirements, expanded, inspection, hero?.classes, hero?.origin].join("|"),
    hero && !combat && !compact ? 4 : 1, !browserPreview && (!compact || !!hero));
  if (compact) return <span className={`card card-compact ${hero ? "hero-card" : "scene-card"} f${entry.faction} rarity-${entry.rarity}`}
    data-card-kind={kind?.[0]}>
    <span className="card-name compact-name">
      {!hero && <span className="compact-emblem" role="img" aria-label={faction} title={faction}><Insignia id={emblems[entry.faction]} compact /></span>}
      <strong ref={compactTitle} title={entry.name}>{entry.name}</strong>
      <span className="gem" role="img" aria-label={rarities[entry.rarity]} title={rarities[entry.rarity]} />
    </span>
    <span className="compact-art"><CardArt id={id} eager={eager} position={crop?.position} fit={crop?.fit} />
      {!hero && races.length > 0 && <span className="compact-races">
        <IdentityMedallion names={races} marks={raceMarks} label="Race" compact />
      </span>}
    </span>
    {hero && <HeroCardMarks hero={hero} compact />}
    {order && <span className="hero-order-mark" title="Ordre" aria-hidden="true">✧</span>}
    {!hero && <span className="compact-kind" title={card.slot ?? card.type}>{kind?.[1]}{!combat && ` ${card.slot ?? card.type}`}</span>}
    {showCompactRules && <span className="card-body" ref={body}>
      {hero && <HeroCardTraits hero={hero} />}
      {effect && <span className="compact-effect">{hero && <b>Passif · </b>}{effect}</span>}
      {order && <span className="compact-order"><b>Ordre · </b>{order}</span>}
    </span>}
    {hero && <HeroStats hero={hero} hp={hp} values={stats ?? { ...hero, spi: hero.spi + spiritBonus }} pulse={pulse} />}
    {count !== undefined && <span className="card-count">×{count}</span>}
    {children}
  </span>;
  return <span className={`card card-full ${hero ? "hero-card" : "scene-card"} f${entry.faction} rarity-${entry.rarity}`}
    data-expanded={expanded || inspection || undefined} data-inspection={inspection || undefined} data-card-kind={kind?.[0]} data-signature={card?.signature || undefined}>
    <span className="card-picture">
      <span className={`card-art-window${artOverlay !== undefined ? " signature-picture" : ""}`} style={crop && { inset: crop.inset }}>
        {draft ? imageUrl ? <img className="art" src={imageUrl} alt="" /> :
          <span className="proposal-art-placeholder">Sans illustration</span> :
          <CardArt id={id} eager={eager} position={crop?.position} fit={crop?.fit} />}
        {artOverlay}
      </span>
      {hero ? <HeroCardMarks hero={hero} /> : <img className="card-crest faction-badge" src={`/ui/emblem-${emblems[entry.faction]}-mono.webp`} alt={faction} title={faction} />}
      {order && <span className="hero-order-mark" title="Ordre" aria-hidden="true">✧</span>}
      <span className="card-name"><strong>{entry.name}</strong><span className="gem" role="img" aria-label={rarities[entry.rarity]} title={rarities[entry.rarity]} /></span>
      {hero && <HeroStats hero={hero} hp={hp} values={stats ?? { ...hero, spi: hero.spi + spiritBonus }} pulse={pulse} />}
    </span>
    {!hero && <span className="card-kind"><span className="card-type-icon" aria-hidden="true">{kind?.[1]}</span>{[card.type, card.slot !== card.type && card.slot].filter(Boolean).join(" · ")}</span>}
    <span className={browserPreview ? "card-body e-bubble" : "card-body"} ref={body}>
      {!hero && card.signature && <span className="signature-label"><span className="signature-seal" aria-hidden="true"><img src={`/cards/${card.signature}.webp`} alt="" loading="lazy" /></span> Signature · {heroes[card.signature].name}</span>}
      {!!requirements && requirements.length > 0 && <span>Réservé : {requirements.join(" + ")}.</span>}
      {hero && <HeroCardTraits hero={hero} withOrigin={expanded || inspection} />}
      {effect && <span title={reminder || undefined}>{hero && <b>Passif · </b>}{magical && <span className="card-magic-icon" aria-hidden="true">⚡ </span>}{effect}</span>}
      {order && <span className="card-order"><b>Ordre · </b>{order}</span>}
      {(hero || draft?.flavor) && <em className="card-flavor">{hero?.flavor ?? draft?.flavor}</em>}
    </span>
    {count !== undefined && <span className="card-count">×{count}</span>}
    {children}
  </span>;
}

export function CardTile({ id, count, deckCount, deckMax, onInspect, children }: CardProps & { deckCount?: number; deckMax?: number; onInspect?: (id?: string) => void }) {
  return <article className="card-tile" data-unowned={count === 0 || undefined} tabIndex={0}
    onMouseEnter={onInspect && (() => onInspect(id))} onMouseLeave={onInspect && (() => onInspect())}
    onFocus={onInspect && (() => onInspect(id))} onBlur={onInspect && (() => onInspect())}>
    <CardFace id={id} compact />
    {deckCount === undefined && count !== undefined && <span className="tile-count">×{count}</span>}
    {deckCount !== undefined && deckMax !== undefined && <span className="deck-card-count" title={`${count} exemplaire(s) possédé(s)`}>
      {deckCount >= deckMax ? "MAX" : `${deckCount}/${deckMax}`}
    </span>}
    {children}
  </article>;
}

export function CardFlip({ id, count }: CardProps) {
  return <div className="card-flip"><div className="card-back" aria-hidden="true">✦</div><CardFace id={id} count={count} eager /></div>;
}
