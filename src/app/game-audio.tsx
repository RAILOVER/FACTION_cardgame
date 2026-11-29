import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

type Cue = "select" | "engage" | "play" | "land" | "boost" | "damage" | "heal" | "debuff" | "death" | "draw" | "discard" | "win" | "loss";
const level = createContext(.4);
export const useSoundLevel = () => useContext(level);
let audio: AudioContext | undefined, master: GainNode | undefined;

function voice(notes: number[], gap: number, length: number, gain: number, type: OscillatorType) {
  if (audio?.state !== "running" || !master) return;
  const ctx = audio, destination = master, start = ctx.currentTime + .012;
  notes.forEach((note, i) => {
    const time = start + i * gap, osc = ctx.createOscillator(), envelope = ctx.createGain();
    osc.type = type; osc.frequency.value = 440 * 2 ** ((note - 69) / 12);
    envelope.gain.setValueAtTime(.0001, time);
    envelope.gain.exponentialRampToValueAtTime(gain, time + .035);
    envelope.gain.exponentialRampToValueAtTime(.0001, time + length);
    osc.connect(envelope).connect(destination);
    osc.start(time); osc.stop(time + length);
  });
}

const cues: Record<Cue, [number[], number, number, number, OscillatorType]> = {
  select: [[52, 62], .04, .15, .08, "triangle"],
  engage: [[40], 0, .10, .09, "triangle"],
  play: [[51, 64], .04, .17, .07, "triangle"],
  land: [[35], 0, .11, .12, "triangle"],
  boost: [[67, 74, 83], .045, .26, .12, "sine"],
  damage: [[39, 29], .028, .14, .17, "triangle"],
  heal: [[60, 67, 72, 76], .053, .48, .13, "sine"],
  debuff: [[60, 54, 41], .056, .22, .14, "triangle"],
  death: [[43, 36, 31], .095, .48, .14, "triangle"],
  draw: [[69, 73], .07, .27, .14, "triangle"],
  discard: [[42], 0, .12, .11, "triangle"],
  win: [[50, 57, 62, 66, 74], .12, .74, .17, "triangle"],
  loss: [[65, 60, 57, 50], .14, .72, .15, "sine"],
};

const textures = {
  select: [.19, 420, 1550, .28],
  engage: [.17, 2350, 1050, .28],
  play: [.19, 850, 2450, .28],
  land: [.075, 440, 160, .22],
  boost: [.21, 1800, 4300, .19],
  debuff: [.24, 1420, 290, .23],
  damage: [.19, 3400, 230, .48],
  death: [.42, 680, 145, .25],
  draw: [.16, 2500, 720, .31],
  discard: [.26, 2500, 420, .33],
  win: [.42, 520, 2600, .18],
  loss: [.42, 1350, 400, .19],
} as const;

export function soundCue(cue: Cue) {
  voice(...cues[cue]);
  if (!(cue in textures) || audio?.state !== "running" || !master) return;
  const [duration, startHz, endHz, gain] = textures[cue as keyof typeof textures];
  const start = audio.currentTime + .012;
  const buffer = audio.createBuffer(1, Math.round(audio.sampleRate * duration), audio.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const noise = audio.createBufferSource(), filter = audio.createBiquadFilter(), envelope = audio.createGain();
  noise.buffer = buffer; filter.type = "bandpass"; filter.Q.value = .8;
  filter.frequency.setValueAtTime(startHz, start);
  filter.frequency.exponentialRampToValueAtTime(endHz, start + duration);
  envelope.gain.setValueAtTime(.0001, start);
  envelope.gain.exponentialRampToValueAtTime(gain, start + .014);
  envelope.gain.exponentialRampToValueAtTime(.0001, start + duration);
  noise.connect(filter).connect(envelope).connect(master);
  noise.start(start);
}

const tracks = {
  menu: [
    [38, 57, 62, 65, 69], [34, 57, 62, 65, 72], [41, 60, 65, 69, 72], [36, 55, 60, 64, 67],
    [38, 57, 62, 65, 74], [34, 58, 62, 65, 69], [43, 58, 62, 67, 72], [33, 57, 61, 64, 69],
  ],
  combat: [
    [38, 50, 57, 65, 62], [38, 50, 58, 60, 57], [35, 47, 54, 58, 62], [33, 45, 57, 61, 64],
    [38, 50, 57, 62, 65], [41, 53, 60, 67, 65], [34, 46, 53, 62, 65], [33, 45, 52, 58, 61],
  ],
};

export function GameAudio({ mode, children, controlsHost }: { mode: keyof typeof tracks | "result"; children: ReactNode; controlsHost?: HTMLElement | null }) {
  const [volume, setVolume] = useState(.4), [muted, setMuted] = useState(false), [ready, setReady] = useState(false);
  useEffect(() => {
    const stored = localStorage.getItem("faction-audio-volume");
    if (stored !== null && Number.isFinite(+stored)) setVolume(Math.max(0, Math.min(1, +stored)));
    setMuted(localStorage.getItem("faction-audio-muted") === "true");
    setReady(true);
    const activate = () => {
      if (!window.AudioContext) return;
      audio ??= new AudioContext();
      if (!master) { master = audio.createGain(); master.gain.value = 0; master.connect(audio.destination); }
      if (audio.state !== "running") void audio.resume().catch(() => {});
    };
    window.addEventListener("pointerdown", activate);
    window.addEventListener("keydown", activate);
    return () => { window.removeEventListener("pointerdown", activate); window.removeEventListener("keydown", activate); };
  }, []);
  useEffect(() => {
    if (!ready) return;
    localStorage.setItem("faction-audio-volume", String(volume));
    localStorage.setItem("faction-audio-muted", String(muted));
  }, [ready, muted, volume]);
  useEffect(() => {
    let bar = 0;
    const timedBar = () => {
      if (audio?.state !== "running" || !master) return;
      master.gain.setTargetAtTime(muted ? 0 : volume, audio.currentTime, .035);
      if (mode === "result" || muted || volume === 0 || document.hidden) return;
      const [bass, ...line] = tracks[mode][bar++ % tracks[mode].length];
      const combat = mode === "combat";
      voice([bass, bass + 12], combat ? .58 : 1.2, combat ? .9 : 1.85, .08, "triangle");
      voice(line, combat ? .27 : .52, combat ? .84 : 1.52, .062, "sine");
    };
    timedBar();
    const clock = setInterval(timedBar, mode === "combat" ? 1160 : mode === "menu" ? 2320 : 300);
    return () => clearInterval(clock);
  }, [mode, muted, volume]);
  const controls = <div className="audio-control" data-mode={mode} role="group" aria-label="Son du jeu">
      <button type="button" aria-pressed={muted} aria-label="Couper le son" title={muted ? "Rétablir le son" : "Couper le son"} onClick={() => setMuted(v => !v)}>{muted ? "♪̸" : "♪"}</button>
      <input type="range" min="0" max="1" step=".05" value={volume} aria-label="Volume du jeu" onChange={e => setVolume(e.target.valueAsNumber)} />
    </div>;
  return <level.Provider value={muted ? 0 : volume}>
    {children}
    {controlsHost ? createPortal(controls, controlsHost) : controls}
  </level.Provider>;
}
