import type { ReactNode } from "react";
import { cards, factions, heroes } from "../lib/catalog";

const emblems = { B: "♜", R: "ᛟ", V: "✹", N: "◇" };
const rarities = { base: "Base", common: "Courante", rare: "Rare", ultra: "Ultra rare", signature: "Signature" };

export function CardArt({ id, portrait, eager }: { id: string; portrait?: boolean; eager?: boolean }) {
  return <img key={id} className="art" src={`/cards/${id}${portrait ? "-arena" : ""}.webp`}
    width={portrait ? 640 : 744} height={portrait ? 960 : 600} alt="" loading={eager || portrait ? "eager" : "lazy"}
    decoding="async" onError={e => { e.currentTarget.dataset.unavailable = ""; }} />;
}

type CardProps = {
  id: string;
  count?: number;
  hp?: number;
  portrait?: boolean;
  eager?: boolean;
  children?: ReactNode;
};

export function CardFace({ id, count, hp, portrait, eager, children }: CardProps) {
  const hero = Object.hasOwn(heroes, id) ? heroes[id] : undefined;
  const card = cards[id], entry = hero ?? card;
  const order = hero?.order;
  const effect = hero ? hero.ability : card.text;
  const faction = entry.faction === "N" ? "Neutre" : factions[entry.faction].name;
  const fullPortrait = hero && portrait;
  return <span className={`card ${hero ? "hero-card" : "scene-card"} f${entry.faction} rarity-${entry.rarity}`}>
    <span className="card-picture">
      <CardArt id={id} portrait={!!fullPortrait} eager={eager} />
      <span className="card-crest" title={faction} aria-label={faction}>{emblems[entry.faction]}</span>
      <span className="card-name"><strong>{entry.name}</strong><span className="gem" role="img" aria-label={rarities[entry.rarity]} title={rarities[entry.rarity]} /></span>
      {hero && <span className="stats" aria-label="Caractéristiques">
      <span><small>PV</small><b>{hp === undefined ? hero.hp : `${Math.max(0, hp)}/${hero.hp}`}</b></span>
      <span><small>Attaque</small><b>{hero.amin}–{hero.amax}</b></span>
      <span><small>Défense</small><b>{hero.def}</b></span>
      <span><small>Esprit</small><b>{hero.spi}</b></span>
      </span>}
    </span>
    <span className="card-kind">{hero ? [hero.races.join(" – "), hero.classes.join(" – ")].join(" · ") : [card.type, card.slot !== card.type && card.slot].filter(Boolean).join(" · ")}</span>
    <span className="card-body">
      {!hero && card.signature && <span className="signature-label">Signature · {heroes[card.signature].name}</span>}
      {!hero && (card.restriction || card.race) && <span>Réservé : {[card.restriction, card.race].filter(Boolean).join(" + ")}.</span>}
      {order && <span className="card-order"><b>Ordre</b> {order}</span>}
      {effect && <span>{effect}</span>}
      {hero && <em>{hero.flavor}</em>}
    </span>
    {count !== undefined && <span className="card-count">×{count}</span>}
    {children}
  </span>;
}

export function CardTile({ id, count, children }: CardProps) {
  return <article className="card-tile" tabIndex={0}><CardFace id={id} count={count} />{children}</article>;
}

export function CardFlip({ id, count }: CardProps) {
  return <div className="card-flip"><div className="card-back" aria-hidden="true">✦</div><CardFace id={id} count={count} eager /></div>;
}
