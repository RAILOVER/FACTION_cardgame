import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { cards } from "../lib/catalog";
import type { DamageKind, DuelStep, GameView, Side } from "../lib/engine";
import { CardFace, type Gem } from "./card";
import { SignatureSound, signatureMoves } from "./signature";
import { soundCue } from "./game-audio";

type Phase = "reveal" | "effect" | "land";
type Effect = { hero: string; side: Side; gem?: Gem; label: string; negative: boolean; kind: "heal" | "damage" | "debuff" | "death" | "boost" | "absorption";
  damage?: DamageKind; part: Partial<DuelStep> };
const labels = { hp: "PV", attack: "Attaque", defense: "Défense", spirit: "Esprit" };
const signed = (delta: number) => `${delta < 0 ? "−" : "+"}${Math.abs(delta)}`;

export function stepEffects(step?: DuelStep): Effect[] {
  if (!step) return [];
  const effects: Effect[] = step.impacts.filter(({ delta }) => delta !== 0).map(impact =>
    ({ hero: impact.hero, side: impact.side, gem: "hp", label: `PV ${signed(impact.delta)}`, negative: impact.delta < 0,
      kind: impact.delta < 0 ? "damage" : "heal", damage: impact.damage ?? (step.label.endsWith(" · Frappe") ? "strike" : "direct"),
      part: { impacts: [impact] } }));
  const changes = step.statChanges ?? [];
  for (const change of changes) {
    const { hero, side, stat, delta } = change;
    if (stat === "spi" && delta === 1 && step.absorption?.side === side && step.absorption.hero === hero) continue;
    const gem = stat === "def" ? "defense" : stat === "spi" ? "spirit" : "attack";
    const max = stat === "amin" ? changes.find(change => change.side === side && change.hero === hero && change.stat === "amax") : undefined;
    if (stat === "amax" && changes.some(change => change.side === side && change.hero === hero && change.stat === "amin")) continue;
    const amount = max && max.delta !== delta ? `${signed(delta)}/${signed(max.delta)}` : signed(delta);
    effects.push({ hero, side, gem, label: `${labels[gem]} ${amount}`, negative: delta < 0, kind: delta < 0 ? "debuff" : "boost",
      part: { statChanges: max ? [change, max] : [change] } });
  }
  for (const target of step.conditions ?? []) effects.push({ ...target, negative: true, kind: "debuff", part: { conditions: [target] } });
  for (const target of step.defeated ?? []) effects.push({ ...target, label: "Éliminé", negative: true, kind: "death", part: { defeated: [target] } });
  if (step.absorption) effects.push({ ...step.absorption, gem: "spirit", label: "+1 Esprit permanent", negative: false, kind: "absorption",
    part: { absorption: step.absorption, statChanges: changes.filter(change => change.stat === "spi" && change.delta === 1 &&
      change.side === step.absorption?.side && change.hero === step.absorption.hero) } });
  return effects;
}

export function useDuelReplay(duel: GameView["duel"]) {
  const steps = (duel?.steps ?? []).filter(step => step.card || step.draws || stepEffects(step).length);
  const [{ index, phase, segment }, setFrame] = useState<{ index: number; phase: Phase; segment: number }>({ index: 0, phase: "reveal", segment: 0 });
  const step = steps[index], id = step?.card;
  const move = id && !step.cancelled ? signatureMoves[id] : undefined;
  const effects = stepEffects(step);
  const showingEffect = !!step && (!id || phase === "effect");
  const signature = !!move && showingEffect && segment === 0;
  const draw = showingEffect && segment === Number(!!move) ? step.draws : undefined;
  const count = Math.max(0, segment + 1 - Number(!!move) - Number(!!step?.draws));
  const effect = showingEffect && count > 0 ? effects[count - 1] : undefined;
  const segments = Math.max(1, effects.length + Number(!!move) + Number(!!step?.draws));
  const duration = !step ? 0 : id && phase === "reveal" ? 1500 : phase === "land" ? 300 : signature ? 3100 : draw ? Math.max(680, 560 + (draw - 1) * 160) :
    effect?.kind === "death" ? 900 : effect?.kind === "absorption" ? 1000 : id ? 650 : 680;
  useEffect(() => {
    if (!duration) return;
    const timer = setTimeout(() => setFrame(current => {
      if (current.index !== index || current.phase !== phase || current.segment !== segment) return current;
      if (showingEffect && segment + 1 < segments) return { index, phase, segment: segment + 1 };
      if (!id || phase === "land") return { index: index + 1, phase: "reveal", segment: 0 };
      return { index, phase: phase === "reveal" ? "effect" : "land", segment: 0 };
    }), duration);
    return () => clearTimeout(timer);
  }, [duration, id, index, phase, segment, segments, showingEffect]);
  const playFrame = useEffectEvent(() => {
    if (!step) return;
    if (id && phase === "reveal") soundCue("play");
    if (id && phase === "land") {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) soundCue("land");
      else {
        const landing = setTimeout(() => soundCue("land"), 265);
        return () => clearTimeout(landing);
      }
    }
    if (!showingEffect) return;
    if (draw) soundCue("draw");
    if (effect) soundCue(effect.kind === "absorption" ? "boost" : effect.kind);
  });
  useEffect(() => playFrame(), [duration, index, phase, segment]);
  const completed = steps.slice(0, index), applied = [...completed];
  const visibleEffects = showingEffect ? effects.slice(0, count) : [];
  if (phase === "land" && step) applied.push(step);
  else if (showingEffect) applied.push({ ...step,
    impacts: visibleEffects.flatMap(item => item.part.impacts ?? []),
    statChanges: visibleEffects.flatMap(item => item.part.statChanges ?? []),
    conditions: visibleEffects.flatMap(item => item.part.conditions ?? []),
    defeated: visibleEffects.flatMap(item => item.part.defeated ?? []),
    absorption: visibleEffects.find(item => item.part.absorption)?.part.absorption,
    draws: segment >= Number(!!move) ? step.draws : undefined,
  });
  const values = duel?.opening?.map(({ hero, hp, stats }, side) => {
    const next = { ...stats };
    for (const entry of applied) {
      for (const impact of entry.impacts) {
        if (impact.side === side && impact.hero === hero) hp += impact.delta;
      }
      for (const change of entry.statChanges ?? []) {
        if (change.side === side && change.hero === hero) next[change.stat] += change.delta;
      }
    }
    return { hp, stats: next };
  });
  const remaining = steps.slice(index + Number(!!step));
  return { index, segment, step, phase, move, signature, draw, values, applied, completed, effects: effect ? [effect] : [],
    pendingDefeats: [...(phase === "land" ? [] : effects.slice(visibleEffects.length).flatMap(item => item.part.defeated ?? [])),
      ...remaining.flatMap(entry => entry.defeated ?? [])],
    pendingAbsorptions: [...(step?.absorption && phase !== "land" && !visibleEffects.some(item => item.part.absorption) ? [step.absorption] : []),
      ...remaining.flatMap(entry => entry.absorption ? [entry.absorption] : [])],
    revealed: steps.slice(0, index).filter(entry => entry.card).length };
}

export function replayBoard<T extends GameView>(game: T, opening: GameView | undefined, replay: ReturnType<typeof useDuelReplay>): T {
  if (!replay.step) return game;
  const remaining = (game.duel?.steps ?? []).filter(step => !replay.completed.includes(step));
  const currentDraw = replay.applied[replay.completed.length]?.draws ?? 0;
  const pendingDraws = (side: number) => remaining.reduce((total, step) => total + (step.side === side ? step.draws ?? 0 : 0), 0)
    - (replay.step?.side === side ? currentDraw : 0);
  const closed = replay.applied.some(step => step.label === "Fin du duel");
  const activated = replay.applied.some(step => step.label === "Activation des attaches");
  const hand = game.hand.slice(0, Math.max(0, game.hand.length - pendingDraws(game.side)));
  const players = game.players.map((player, side) => {
    const before = opening?.players[side];
    const draws = pendingDraws(side);
    let discardCount = before?.discardCount ?? Math.max(0, player.discardCount - remaining.filter(step => step.side === side && step.card).length);
    const line = player.line.map((final, index) => {
      const original = before?.line[index];
      const belongs = (target: { side: number; hero: string }) => target.side === side && target.hero === final.id;
      const hp = replay.values?.[side]?.hp !== undefined && game.pair?.[side] === index ? replay.values[side].hp :
        (original?.hp ?? final.hp - (game.duel?.steps ?? []).flatMap(step => step.impacts).filter(belongs).reduce((total, hit) => total + hit.delta, 0)) +
        replay.applied.flatMap(step => step.impacts).filter(belongs).reduce((total, hit) => total + hit.delta, 0);
      const attached = { ...(original?.attached ?? final.attached) };
      if (!original) {
        for (const step of remaining) {
          const slot = step.card && cards[step.card].slot;
          if (slot && step.target && belongs(step.target) && attached[slot]?.id === step.card) delete attached[slot];
        }
      }
      for (const [stepIndex, step] of replay.applied.entries()) {
        if (step.target && belongs(step.target) && step.card && !step.cancelled) {
          for (const item of Object.keys(attached) as (keyof typeof attached)[]) {
            if (attached[item]?.id === step.target.attachment) {
              delete attached[item];
              discardCount++;
            }
          }
          const slot = cards[step.card].slot;
          if (slot) {
            if (original && attached[slot]) discardCount++;
            const item = final.attached[slot];
            attached[slot] = {
              id: step.card, serial: item?.id === step.card ? item.serial : -stepIndex - 1,
              active: true,
            };
          }
        }
        if (step.defeated?.some(belongs)) {
          discardCount += Object.values(attached).filter(item =>
            !player.line.some(ally => ally.id !== final.id && Object.values(ally.attached).some(kept => kept.serial === item.serial))
          ).length;
          for (const slot of Object.keys(attached) as (keyof typeof attached)[]) delete attached[slot];
        }
      }
      const pendingSpirit = replay.pendingAbsorptions.filter(belongs).length;
      const dead = final.dead && !replay.pendingDefeats.some(belongs);
      const conditions = replay.applied.flatMap(step => step.conditions ?? []).filter(belongs).map(condition => condition.label);
      if (activated && !dead) for (const slot of Object.keys(attached) as (keyof typeof attached)[]) {
        const item = attached[slot];
        if (item && item.serial === final.attached[slot]?.serial) attached[slot] = final.attached[slot];
      }
      const base = original ?? final;
      const unchangedReserve = !original && game.pair?.[side] !== index &&
        !remaining.some(step => step.conditions?.some(belongs));
      return { ...base, hp: Math.max(0, hp), attached, dead, lastingSpirit: (final.lastingSpirit ?? 0) - pendingSpirit,
        poison: closed || unchangedReserve ? final.poison : original?.poison,
        regeneration: closed || unchangedReserve ? final.regeneration : original?.regeneration,
        delayedDamage: closed || unchangedReserve ? final.delayedDamage : original?.delayedDamage,
        wither: closed || unchangedReserve ? final.wither : original?.wither,
        sleepTurn: conditions.includes("Sommeil") ? final.sleepTurn : base.sleepTurn,
        chudusDrawSpirit: draws ? original?.chudusDrawSpirit : final.chudusDrawSpirit };
    });
    if (before) discardCount += replay.applied.filter(step => step.side === side && step.card && (step.cancelled || !cards[step.card].slot)).length;
    return { ...player, line, deckCount: player.deckCount + draws, handCount: Math.max(0, player.handCount - draws),
      bonusDraws: Math.max(0, player.bonusDraws - remaining.reduce((total, step) =>
        total + (step.side === side && (step.label === "Pioche" || step.card) ? step.draws ?? 0 : 0), 0)
        + (replay.step?.side === side && (replay.step.label === "Pioche" || replay.step.card) ? currentDraw : 0)),
      discardCount: Math.min(player.discardCount, discardCount) };
  });
  return { ...game, players, hand };
}

export function DuelEffects({ effects }: { effects: Effect[] }) {
  const kinds = new Set(effects.map(effect => effect.kind));
  const aura = kinds.has("death") ? "death" : kinds.has("debuff") ? "debuff" : kinds.has("boost") ? "boost" : kinds.has("heal") ? "heal" : undefined;
  return effects.length > 0 && <>
    {aura && <span className="duel-aura" data-aura={aura} aria-hidden="true">
      <svg viewBox="0 0 120 100" fill="none">
        <ellipse cx="60" cy="78" rx="42" ry="12" />
        <ellipse cx="60" cy="78" rx="29" ry="8" />
        {aura !== "death" && <path d={aura === "debuff"
          ? "M45 25v30l-8-8m8 8 8-8m21-16v30l-8-8m8 8 8-8"
          : "M45 57V27l-8 8m8-8 8 8m21 16V21l-8 8m8-8 8 8"} />}
      </svg>
    </span>}
    <div className="duel-effects" role="status">
      {effects.map(({ label, negative, gem, kind }, i) =>
        <span key={i} className="duel-float" data-negative={negative || undefined} data-gem={gem} data-effect={kind}>{label}</span>)}
    </div>
  </>;
}

export function DuelImpact({ damage }: { damage: DamageKind }) {
  const label = { strike: "Attaque − Défense", physical: "Dégâts physiques", magic: "Dégâts magiques", direct: "Dégâts directs" }[damage];
  return <svg className="duel-impact" data-damage={damage} viewBox="0 0 140 100" aria-label={label} role="img">
    {damage === "magic" ? <><circle cx="70" cy="49" r="35" /><path d="M74 10 46 54h20l-5 35 32-49H73Z" /></> :
      damage === "direct" ? <path d="m70 12 12 27 28-8-18 24 22 21-31-3-13 18-13-18-31 3 22-21-18-24 28 8Z" /> : <>
    <ellipse className="duel-impact-ring" cx="70" cy="49" rx="46" ry="30" transform="rotate(-24 70 49)" />
    <path d="M17 79 115 13 83 45 28 79 9 88Z" />
    <path d="M37 86 131 35 103 59 52 81 24 94Z" />
    <path d="M12 55 82 8 67 28 24 53 3 67Z" />
    </>}
    <text x="70" y="96" textAnchor="middle">{label}</text>
  </svg>;
}

function AbsorptionLink({ side, hero }: { side: Side; hero: string }) {
  const svg = useRef<SVGSVGElement>(null);
  const [path, setPath] = useState("");
  useLayoutEffect(() => {
    const overlay = svg.current;
    const arena = overlay?.closest(".arena");
    if (!overlay || !arena) return;
    const measure = () => {
      const source = arena.querySelector(".duel-replay-card")?.getBoundingClientRect();
      const target = (arena.querySelector(`[data-duelist="${side}-${hero}"] [data-stat="spirit"]`) ??
        arena.querySelector(`[data-fighter="${side}-${hero}"] [data-stat="spirit"]`))?.getBoundingClientRect();
      if (!source || !target) return;
      const { left, top } = overlay.getBoundingClientRect();
      const [x, y] = [source.left + source.width / 2 - left, source.top + source.height / 2 - top];
      const [tx, ty] = [target.left + target.width / 2 - left, target.top + target.height / 2 - top];
      setPath(`M ${x} ${y} Q ${(x + tx) / 2} ${Math.min(y, ty) - 45} ${tx} ${ty}`);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(arena);
    return () => observer.disconnect();
  }, [side, hero]);
  return <svg className="duel-absorption-link" ref={svg} aria-hidden="true"><path d={path} pathLength="1" /></svg>;
}

export function DuelReplay({ replay, side }: { replay: ReturnType<typeof useDuelReplay>; side: Side }) {
  const { step, phase, move, revealed } = replay;
  const card = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const node = card.current;
    const slot = node?.closest(".arena")?.querySelector(`[data-rail-index="${revealed}"]`);
    if (!node || !slot || (phase !== "reveal" && phase !== "land")) return;
    const prefix = phase === "reveal" ? "--from" : "--rail";
    const measure = () => {
      const { offsetLeft, offsetTop, offsetWidth } = node;
      const arena = node.offsetParent?.getBoundingClientRect();
      const target = slot.getBoundingClientRect();
      if (!arena || !offsetWidth || !target.width) return;
      node.style.setProperty(`${prefix}-x`, `${target.x + target.width / 2 - arena.x - offsetLeft}px`);
      node.style.setProperty(`${prefix}-y`, `${target.y + target.height / 2 - arena.y - offsetTop}px`);
      node.style.setProperty(`${prefix}-scale`, String(target.width / offsetWidth));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(slot);
    observer.observe(node);
    return () => observer.disconnect();
  }, [phase, revealed, replay.index]);
  if (!step) return null;
  const id = step.card;
  const signature = move && replay.signature;
  return <>
    {id && <div ref={card} key={replay.index} className={`duel-replay-card${signature ? ` signature-${move[2]}` : ""}`} data-absorbed={step.absorbed || undefined}
      data-phase={phase} data-origin={step.side === side ? "own" : "enemy"} data-card={id}
      style={{ "--accent": move?.[1] } as CSSProperties}>
      {phase === "reveal" && <span className="duel-reveal-back rail-back" aria-hidden="true">◇</span>}
      <CardFace id={id} eager artOverlay={move ? signature ? <span className="signature-effect" aria-hidden="true">{move[0]}</span> : null : undefined} />
      {phase === "effect" && step.cancelled && !step.absorbed && <span className="duel-cancelled">Annulée</span>}
      {signature && <SignatureSound id={id} />}
    </div>}
    {replay.effects.some(effect => effect.kind === "absorption") && step.absorption && <AbsorptionLink {...step.absorption} />}
  </>;
}
