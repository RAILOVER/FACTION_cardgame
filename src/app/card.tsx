import type { ReactNode } from "react";
import { cards, factions, heroes, isActiveHero, type Hero } from "../lib/catalog";
import type { DuelStats } from "../lib/engine";

const rarities = { base: "Base", common: "Courante", rare: "Rare", ultra: "Ultra rare", signature: "Signature" };
export const emblems = { B: "ophir", R: "skald", V: "xibalba", N: "neutral" } as const;
const cardKinds = {
  Action: ["action", "✦"], Objet: ["item", "◆"], Arme: ["equipment", "⚔"],
  Armure: ["equipment", "⛨"], Bijou: ["equipment", "◇"], Familier: ["familiar", "✿"],
  Sortilège: ["spell", "✧"], Théurgie: ["theurgy", "☼"],
};

export function CardArt({ id, eager, arena }: { id: string; eager?: boolean; arena?: boolean }) {
  const hero = Object.hasOwn(heroes, id);
  const art = arena && isActiveHero(id) ? `${id}-arena` : id === "V39" ? "V28" : id;
  return <img key={id} className="art" src={`/cards/${art}.webp`}
    width={hero ? 640 : 744} height={hero ? 960 : 600} alt="" loading={eager ? "eager" : "lazy"}
    decoding="async" onError={e => { e.currentTarget.dataset.unavailable = ""; }} />;
}

export type Gem = "defense" | "attack" | "spirit" | "hp";

export function HeroStats({ hero, hp, large, values = hero, pulse }: { hero: Hero; hp?: number; large?: boolean; values?: DuelStats; pulse?: Gem[] }) {
  const stats = [
    ["defense", "Défense", values.def], ["attack", "Attaque", `${values.amin}/${values.amax}`],
    ["spirit", "Esprit", values.spi], ["hp", "Points de vie", Math.max(0, hp ?? hero.hp)],
  ] as const;
  return <span className={large ? "hero-stats duel-gems" : "hero-stats"} role="group" aria-label="Caractéristiques">
    {stats.map(([key, label, value]) => <span key={key} className="stat-gem" data-pulse={pulse?.includes(key) || undefined} title={`${label} : ${value}`}>
      <img src={`/ui/gem-${key}.webp`} alt={label} /><b>{value}</b>
    </span>)}
  </span>;
}

type CardProps = {
  id: string;
  count?: number;
  hp?: number;
  spiritBonus?: number;
  eager?: boolean;
  artOverlay?: ReactNode;
  compact?: boolean;
  children?: ReactNode;
};

export function CardFace({ id, count, hp, spiritBonus = 0, eager, artOverlay, compact, children }: CardProps) {
  const hero = Object.hasOwn(heroes, id) ? heroes[id] : undefined;
  const card = cards[id], entry = hero ?? card;
  const order = hero?.order;
  const effect = hero ? hero.ability : card.text;
  const reminder = !hero && [
    "Sauf mention contraire, les bonus et malus valent pour ce duel uniquement.",
    card.effects?.some(({ kind }) => kind === "direct" || kind === "flank" || kind === "strike") && "Les dégâts directs ignorent la Défense et l’Esprit.",
    card.effects?.some(({ kind }) => kind === "immunity") && "L’Immunité ne protège pas des frappes.",
    card.charges && "L’équipement perd une charge après chaque duel de son porteur ; à zéro, il est défaussé.",
    card.chainTo && (card.chainWhen ? "La condition d’Enchaînement se vérifie avant le duel." : "Après cette carte, vous pouvez jouer une deuxième carte du type indiqué, même sans pouvoir d’Enchaînement du héros."),
    card.artisan && "Aster et Styr peuvent jouer une Action après un Objet Artisan.",
  ].filter(Boolean).join(" ");
  const faction = entry.faction === "N" ? "Neutre" : factions[entry.faction].name;
  const kind = !hero ? cardKinds[card.slot ?? card.type] : undefined;
  return <span className={`card ${compact ? "card-compact" : "card-full"} ${hero ? "hero-card" : "scene-card"} f${entry.faction} rarity-${entry.rarity}`} data-wide-art={id === "B40" || undefined} data-card-kind={kind?.[0]} data-signature={card?.signature || undefined}>
    <span className="card-picture">
      {artOverlay !== undefined ? <span className="signature-picture"><CardArt id={id} eager={eager} />{artOverlay}</span> :
        <CardArt id={id} eager={eager} />}
      <img className="card-crest faction-badge" src={`/ui/emblem-${emblems[entry.faction]}-mono.webp`} alt={faction} title={faction} />
      <span className="card-name"><strong>{entry.name}</strong><span className="gem" role="img" aria-label={rarities[entry.rarity]} title={rarities[entry.rarity]} /></span>
      {hero && <HeroStats hero={hero} hp={hp} values={{ ...hero, spi: hero.spi + spiritBonus }} />}
    </span>
    <span className="card-kind">{hero ? <>
      <span className="hero-races">{hero.races.join(" – ")}</span><span className="hero-kind-separator"> · </span><span className="hero-classes">{hero.classes.join(" – ")}</span>
    </> : <><span className="card-type-icon" aria-hidden="true">{kind?.[1]}</span>{[card.type, card.slot !== card.type && card.slot].filter(Boolean).join(" · ")}</>}</span>
    <span className="card-body">
      {!hero && card.signature && <span className="signature-label"><span className="signature-seal" aria-hidden="true"><img src={`/cards/${card.signature}.webp`} alt="" loading="lazy" /></span> Signature · {heroes[card.signature].name}</span>}
      {!hero && (card.restriction || card.race) && <span>Réservé : {[card.restriction, card.race].filter(Boolean).join(" + ")}.</span>}
      {effect && <span title={reminder || undefined}>{hero && <b>Passif · </b>}{effect}</span>}
      {order && <span className="card-order"><b>Ordre · </b>{order}</span>}
      {hero && <em className="card-flavor">{hero.flavor}</em>}
    </span>
    {count !== undefined && <span className="card-count">×{count}</span>}
    {children}
  </span>;
}

export function CardTile({ id, count, deckCount, deckMax, children }: CardProps & { deckCount?: number; deckMax?: number }) {
  return <article className="card-tile" data-unowned={count === 0 || undefined} tabIndex={0}>
    <CardFace id={id} count={deckCount === undefined ? count : undefined} />
    {deckCount !== undefined && deckMax !== undefined && <span className="deck-card-count" title={`${count} exemplaire(s) possédé(s)`}>
      {deckCount >= deckMax ? "MAX" : `${deckCount}/${deckMax}`}
    </span>}
    {children}
  </article>;
}

export function CardFlip({ id, count }: CardProps) {
  return <div className="card-flip"><div className="card-back" aria-hidden="true">✦</div><CardFace id={id} count={count} eager /></div>;
}
