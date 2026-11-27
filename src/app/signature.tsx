import { useEffect, type CSSProperties } from "react";
import { cards, heroes } from "../lib/catalog";
import type { DuelStep } from "../lib/engine";

const moves: Record<string, [string, string, string]> = {
  B23: ["✦", "#69e6ff", "pulse"], B24: ["·", "#b2c4dd", "silence"],
  B25: ["✒", "#8eacff", "slash"], B26: ["✧", "#ffd199", "slash"],
  B27: ["◫", "#a9ddff", "guard"], B28: ["ϟ", "#92cdff", "pulse"],
  B29: ["⨯", "#c5a8ff", "slash"], B30: ["◎", "#a8ffd9", "guard"],
  R23: ["⚔", "#ffd191", "slash"], R24: ["✦", "#ffae5e", "pulse"],
  R25: ["❯", "#d9c0ff", "slash"], R26: ["◇", "#ff925e", "guard"],
  R27: ["⌑", "#edd2a0", "guard"], R28: ["◔", "#c1a0c8", "silence"],
  V24: ["☾", "#bbb4ff", "silence"], V25: ["✺", "#ffb35e", "pulse"],
  V26: ["◉", "#d0ff91", "guard"], V27: ["◈", "#e0ffb4", "pulse"],
  V28: ["❧", "#afff9f", "guard"], V29: ["⟋", "#c7ff87", "slash"],
  V30: ["☂", "#95f1ff", "pulse"], V31: ["✴", "#e3ffce", "guard"],
};

function SignatureMove({ id, index }: { id: string; index: number }) {
  const [glyph, color, motion] = moves[id];
  useEffect(() => {
    let audio: HTMLAudioElement | undefined;
    const timer = setTimeout(() => {
      audio = new Audio(`/sfx/${id}.mp3`);
      audio.volume = .65;
      void audio.play().catch(() => {});
    }, index * 1250);
    return () => { clearTimeout(timer); audio?.pause(); };
  }, [id, index]);

  return <div className={`signature-scene signature-${motion}`} key={id}
    style={{ "--accent": color, "--signature-delay": `${index * 1250}ms` } as CSSProperties}>
    <span aria-hidden="true">{glyph}</span>
    <small>{heroes[cards[id].signature!].name} · Signature</small>
    <strong role="status">{cards[id].name}</strong>
  </div>;
}

export function SignatureReveal({ steps }: { steps: DuelStep[] }) {
  return steps.flatMap(({ card, cancelled }) => !cancelled && card && Object.hasOwn(moves, card) ? [card] : [])
    .map((id, i) => <SignatureMove key={`${id}-${i}`} id={id} index={i} />);
}
