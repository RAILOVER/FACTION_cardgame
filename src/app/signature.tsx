import { useEffect, useState, type CSSProperties } from "react";
import { cards, heroes } from "../lib/catalog";
import type { DuelStep } from "../lib/engine";

const moves: Record<string, [string, string, string]> = {
  B23: ["✦", "#69e6ff", "shock"], B24: ["✹", "#fda16e", "puff"],
  B25: ["✒", "#8eacff", "slash"], B26: ["✧", "#ffd199", "slash"],
  B27: ["◫", "#a9ddff", "guard"], B28: ["ϟ", "#92cdff", "pulse"],
  B29: ["⨯", "#c5a8ff", "slash"], B30: ["◎", "#a8ffd9", "guard"],
  R23: ["⚔", "#ffd191", "slash"], R24: ["✦", "#ffae5e", "pulse"],
  R25: ["❯", "#d9c0ff", "slash"], R26: ["◇", "#ff925e", "guard"],
  R27: ["⌑", "#edd2a0", "guard"], R28: ["◔", "#c1a0c8", "silence"],
  V24: ["Z z z", "#bbb4ff", "night"], V25: ["✺", "#ffb35e", "splash"],
  V26: ["◉", "#d0ff91", "guard"], V27: ["◈", "#e0ffb4", "pulse"],
  V28: ["❧", "#afff9f", "guard"], V29: ["⟋", "#c7ff87", "slash"],
  V30: ["☂", "#95f1ff", "pulse"], V31: ["✴", "#e3ffce", "guard"],
};

function SignatureMove({ id, next }: { id: string; next: () => void }) {
  const [glyph, color, motion] = moves[id];
  const hero = cards[id].signature!;
  useEffect(() => {
    const audio = new Audio(`/sfx/${id}.mp3`);
    audio.volume = .65;
    void audio.play().catch(() => {});
    return () => audio.pause();
  }, [id]);
  useEffect(() => {
    const timer = setTimeout(next, 4700);
    return () => clearTimeout(timer);
  }, [next]);

  return <button className={`signature-scene signature-${motion}`} type="button" onClick={next} aria-label={`${cards[id].name} · Passer l’animation`}
    style={{ "--accent": color, "--signature-art": `url(/cards/${id}.webp)` } as CSSProperties}>
    <img className="signature-hero" src={`/ui/${hero}.webp`} alt="" />
    <span className="signature-effect" aria-hidden="true">{glyph}</span>
    <small>{heroes[hero].name} · Signature</small>
    <strong role="status">{cards[id].name}</strong>
    <span className="signature-skip">Cliquer pour passer</span>
  </button>;
}

export function SignatureReveal({ steps }: { steps: DuelStep[] }) {
  const [index, setIndex] = useState(0);
  const id = steps.flatMap(({ card, cancelled }) => !cancelled && card && Object.hasOwn(moves, card) ? [card] : [])[index];
  return id ? <SignatureMove key={`${id}-${index}`} id={id} next={() => setIndex(index + 1)} /> : null;
}
