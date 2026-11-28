import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { cards } from "../lib/catalog";
import type { DuelStep, GameView, Side } from "../lib/engine";
import { CardFace, type Gem } from "./card";
import { SignatureSound, signatureMoves } from "./signature";
import { soundCue } from "./game-audio";

type Phase = "reveal" | "effect" | "land";
type Effect = { hero: string; side: Side; gem?: Gem; label: string; negative: boolean; kind: "heal" | "damage" | "debuff" | "death" | "boost" | "absorption" };
const labels = { hp: "PV", attack: "Attaque", defense: "Défense", spirit: "Esprit" };
const signed = (delta: number) => `${delta < 0 ? "−" : "+"}${Math.abs(delta)}`;

export function stepEffects(step?: DuelStep): Effect[] {
  if (!step) return [];
  const effects: Effect[] = step.impacts.filter(({ delta }) => delta !== 0).map(({ hero, side, delta }) =>
    ({ hero, side, gem: "hp", label: `PV ${signed(delta)}`, negative: delta < 0, kind: delta < 0 ? "damage" : "heal" }));
  const changes = step.statChanges ?? [];
  for (const { hero, side, stat, delta } of changes) {
    if (stat === "spi" && delta === 1 && step.absorption?.side === side && step.absorption.hero === hero) continue;
    const gem = stat === "def" ? "defense" : stat === "spi" ? "spirit" : "attack";
    const max = stat === "amin" ? changes.find(change => change.side === side && change.hero === hero && change.stat === "amax") : undefined;
    if (stat === "amax" && changes.some(change => change.side === side && change.hero === hero && change.stat === "amin")) continue;
    const amount = max && max.delta !== delta ? `${signed(delta)}/${signed(max.delta)}` : signed(delta);
    effects.push({ hero, side, gem, label: `${labels[gem]} ${amount}`, negative: delta < 0, kind: delta < 0 ? "debuff" : "boost" });
  }
  for (const target of step.conditions ?? []) effects.push({ ...target, negative: true, kind: "debuff" });
  for (const target of step.defeated ?? []) effects.push({ ...target, label: "Éliminé", negative: true, kind: "death" });
  if (step.absorption) effects.push({ ...step.absorption, gem: "spirit", label: "+1 Esprit permanent", negative: false, kind: "absorption" });
  return effects;
}

export function useDuelReplay(duel: GameView["duel"]) {
  const steps = (duel?.steps ?? []).filter(step => step.card || step.draws || stepEffects(step).length);
  const [{ index, phase }, setFrame] = useState<{ index: number; phase: Phase }>({ index: 0, phase: "reveal" });
  const step = steps[index], id = step?.card;
  const move = id && !step.cancelled ? signatureMoves[id] : undefined;
  const duration = !step ? 0 : !id ? step.defeated?.length ? 900 : 680 : phase === "reveal" ? 1500 : phase === "land" ? 300 : move ? 3100 : step.absorption ? 1000 : 650;
  useEffect(() => {
    if (!duration) return;
    const timer = setTimeout(() => setFrame(current => {
      if (current.index !== index || current.phase !== phase) return current;
      if (!id || phase === "land") return { index: index + 1, phase: "reveal" };
      return { index, phase: phase === "reveal" ? "effect" : "land" };
    }), duration);
    return () => clearTimeout(timer);
  }, [duration, id, index, phase]);
  const showingEffect = !!step && (!id || phase === "effect");
  useEffect(() => {
    if (!step) return;
    if (id && phase === "reveal") soundCue("play");
    if (id && phase === "land") soundCue("land");
    if (!showingEffect) return;
    if (step.draws) soundCue("draw");
    const kinds = new Set(stepEffects(step).map(effect => effect.kind));
    for (const cue of ["heal", "damage", "debuff", "death"] as const) if (kinds.has(cue)) soundCue(cue);
    if (kinds.has("boost") || kinds.has("absorption")) soundCue("boost");
  }, [step, id, phase, showingEffect]);
  const applied = steps.slice(0, index + (showingEffect || phase === "land" ? 1 : 0));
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
  return { index, step, phase, move, values, effects: showingEffect ? stepEffects(step) : [],
    pendingDefeats: steps.slice(index).flatMap(entry => entry.defeated ?? []),
    pendingAbsorptions: steps.slice(applied.length).flatMap(entry => entry.absorption ? [entry.absorption] : []),
    revealed: steps.slice(0, index).filter(entry => entry.card).length,
    skip: () => setFrame(current => current.index === index ? { index: index + 1, phase: "reveal" } : current) };
}

export function DuelEffects({ effects }: { effects: Effect[] }) {
  return effects.length > 0 && <div className="duel-effects" role="status">
    {effects.map(({ label, negative, gem, kind }, i) =>
      <span key={i} className="duel-float" data-negative={negative || undefined} data-gem={gem} data-effect={kind}>{label}</span>)}
  </div>;
}

export function DuelImpact() {
  return <svg className="duel-impact" viewBox="0 0 140 100" aria-hidden="true">
    <path d="M17 79 115 13 83 45 28 79 9 88Z" />
    <path d="M37 86 131 35 103 59 52 81 24 94Z" />
    <path d="M12 55 82 8 67 28 24 53 3 67Z" />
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
  const { step, phase, move, revealed, skip } = replay;
  const card = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const node = card.current;
    const slot = node?.closest(".arena")?.querySelector(`[data-rail-index="${revealed}"]`);
    if (!node || !slot || phase !== "land") return;
    const { offsetLeft, offsetTop, offsetWidth } = node;
    const arena = node.offsetParent?.getBoundingClientRect();
    if (!arena || !offsetWidth) return;
    const target = slot.getBoundingClientRect();
    node.style.setProperty("--rail-x", `${target.x + target.width / 2 - arena.x - offsetLeft}px`);
    node.style.setProperty("--rail-y", `${target.y + target.height / 2 - arena.y - offsetTop}px`);
    node.style.setProperty("--rail-scale", String(target.width / offsetWidth));
  }, [phase, revealed]);
  if (!step) return null;
  const id = step.card;
  const signature = move && phase === "effect";
  return <>
    <button className="duel-skip" type="button" onClick={skip}
      aria-label={`${id ? cards[id].name : step.label} · Passer l’animation`} />
    {id && <div ref={card} key={replay.index} className={`duel-replay-card${signature ? ` signature-${move[2]}` : ""}`} data-absorbed={step.absorbed || undefined}
      data-phase={phase} data-origin={step.side === side ? "own" : "enemy"} data-card={id}
      style={{ "--accent": move?.[1] } as CSSProperties}>
      <CardFace id={id} eager artOverlay={move ? signature ? <span className="signature-effect" aria-hidden="true">{move[0]}</span> : null : undefined} />
      {phase === "effect" && step.cancelled && !step.absorbed && <span className="duel-cancelled">Annulée</span>}
      {signature && <SignatureSound id={id} />}
    </div>}
    {phase === "effect" && step.absorption && <AbsorptionLink {...step.absorption} />}
  </>;
}
