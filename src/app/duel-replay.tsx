import { useEffect, useState, type CSSProperties } from "react";
import { cards, heroes } from "../lib/catalog";
import type { DuelStep, GameView, Side } from "../lib/engine";
import { CardFace, type Gem } from "./card";
import { SignatureSound, signatureMoves } from "./signature";
import { soundCue } from "./game-audio";

type Phase = "reveal" | "effect" | "land";
type Effect = { hero: string; side: Side; gem: Gem; label: string; negative: boolean };
const labels = { hp: "PV", attack: "Attaque", defense: "Défense", spirit: "Esprit" };
const signed = (delta: number) => `${delta < 0 ? "−" : "+"}${Math.abs(delta)}`;

export function stepEffects(step?: DuelStep): Effect[] {
  if (!step) return [];
  const effects: Effect[] = step.impacts.filter(({ delta }) => delta !== 0).map(({ hero, side, delta }) =>
    ({ hero, side, gem: "hp", label: `PV ${signed(delta)}`, negative: delta < 0 }));
  const changes = step.statChanges ?? [];
  for (const { hero, side, stat, delta } of changes) {
    const gem = stat === "def" ? "defense" : stat === "spi" ? "spirit" : "attack";
    const max = stat === "amin" ? changes.find(change => change.side === side && change.stat === "amax") : undefined;
    if (stat === "amax" && changes.some(change => change.side === side && change.stat === "amin")) continue;
    const amount = max && max.delta !== delta ? `${signed(delta)}/${signed(max.delta)}` : signed(delta);
    effects.push({ hero, side, gem, label: `${labels[gem]} ${amount}`, negative: delta < 0 });
  }
  return effects;
}

export function useDuelReplay(duel: GameView["duel"]) {
  const steps = (duel?.steps ?? []).filter(step => step.card || step.draws || step.impacts.some(({ delta }) => delta) || step.statChanges?.length);
  const [{ index, phase }, setFrame] = useState<{ index: number; phase: Phase }>({ index: 0, phase: "reveal" });
  const step = steps[index], id = step?.card;
  const move = id && !step.cancelled ? signatureMoves[id] : undefined;
  const duration = !step ? 0 : !id ? 680 : phase === "reveal" ? 1500 : phase === "land" ? 300 : move ? 3100 : 650;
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
    if (!showingEffect) return;
    if (step.draws) soundCue("draw");
    if (step.impacts.some(x => x.delta < 0)) soundCue("damage");
    if (step.impacts.some(x => x.delta > 0)) soundCue("heal");
    if (step.statChanges?.some(x => x.delta > 0)) soundCue("boost");
    if (step.cancelled || step.statChanges?.some(x => x.delta < 0) ||
      (id && cards[id].effects?.some(x => x.kind === "wither" || x.kind === "poison"))) soundCue("debuff");
  }, [step, id, phase, showingEffect]);
  const applied = steps.slice(0, index + (showingEffect || phase === "land" ? 1 : 0));
  const values = duel?.opening?.map(({ hero, hp, stats }, side) => {
    const next = { ...stats };
    for (const entry of applied) {
      for (const impact of entry.impacts) {
        if (impact.side === side && impact.hero === hero) hp += impact.delta;
      }
      for (const change of entry.statChanges ?? []) {
        if (change.side === side) next[change.stat] += change.delta;
      }
    }
    return { hp, stats: next };
  });
  return { index, step, phase, move, values, effects: showingEffect ? stepEffects(step) : [],
    revealed: steps.slice(0, index).filter(entry => entry.card).length,
    skip: () => setFrame(current => current.index === index ? { index: index + 1, phase: "reveal" } : current) };
}

export function DuelEffects({ effects }: { effects: Effect[] }) {
  return effects.length > 0 && <div className="duel-effects" role="status">
    {effects.map(({ label, negative, gem }, i) =>
      <span key={i} className="duel-float" data-negative={negative || undefined} data-gem={gem}>{label}</span>)}
  </div>;
}

export function DuelReplay({ replay, side, cardCount }: { replay: ReturnType<typeof useDuelReplay>; side: Side; cardCount: number }) {
  const { step, phase, move, revealed, skip } = replay;
  if (!step) return null;
  const id = step.card;
  const signature = move && phase === "effect";
  return <>
    <button className="duel-skip" type="button" onClick={skip}
      aria-label={`${id ? cards[id].name : step.label} · Passer l’animation`} />
    {id && <div key={replay.index} className={`duel-replay-card${signature ? ` signature-${move[2]}` : ""}`}
      data-phase={phase} data-origin={step.side === side ? "own" : "enemy"} data-card={id}
      style={{ "--rail-offset": `${(revealed - (cardCount - 1) / 2) * 3.2}rem`, "--accent": move?.[1] } as CSSProperties}>
      <CardFace id={id} eager artOverlay={move ? signature ? <span className="signature-effect" aria-hidden="true">{move[0]}</span> : null : undefined} />
      {phase === "effect" && step.cancelled && <span className="duel-cancelled">{step.absorbed ? "Absorbée par Chadus" : "Annulée"}</span>}
      {signature && <SignatureSound id={id} />}
    </div>}
  </>;
}
