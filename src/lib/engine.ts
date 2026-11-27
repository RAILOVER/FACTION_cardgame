import { canUse, cards, cardTarget, heroes, maxForgeLevel, type Card, type Deck, type Effect, type Slot } from "./catalog";

export type Side = 0 | 1;
type Phase = "pair" | "play" | "discard" | "done";
type Attachment = { id: string; serial: number; active: boolean; charges?: number; forgeLevel?: number };
type Fighter = { id: string; hp: number; tilted: boolean; dead: boolean; sleepTurn?: number; lastingSpirit?: number; hypergamyUntil?: number;
  hypergamyCaptured?: string[]; chudusDrawSpirit?: number;
  regeneration?: number; poison?: number; wither?: number; attached: Partial<Record<Slot, Attachment>> };
export type Pick = { index: number; target?: number };
type Player = { line: Fighter[]; hand: string[]; deck: string[]; discard: string[]; score: number; tired: boolean; missed: number; bonusDraws?: number };
type Impact = { side: Side; hero: string; delta: number };
export type DuelStats = { amin: number; amax: number; def: number; spi: number };
export type StatChange = { side: Side; hero: string; stat: keyof DuelStats; delta: number };
export type DuelStep = { label: string; side?: Side; card?: string; cancelled?: boolean; absorbed?: boolean; impacts: Impact[]; statChanges?: StatChange[]; draws?: number };
type Duel = { turn: number; steps: DuelStep[]; opening?: { hero: string; hp: number; stats: DuelStats }[] };
type Totals = { damageDealt: number; damageTaken: number; cardsPlayed: number };
export type State = {
  players: [Player, Player]; active: Side; phase: Phase; turn: number; deadline: number;
  pair: [number, number] | null; committed: [Pick[] | null, Pick[] | null];
  discarded: [number[] | null, number[] | null]; winner: Side | "draw" | null;
  reason: string | null; log: string[]; serial: number; duel?: Duel; totals?: [Totals, Totals];
};
type Command = { kind: "pair"; own: number; enemy: number } | { kind: "play"; picks: Pick[] } |
  { kind: "discard"; indices: number[] } | { kind: "resign" };
type Random = (max: number) => number;
type Stats = { amin: number; amax: number; def: number; spi: number; dealt: number; spell: boolean; heal: boolean };
const other = (i: Side): Side => i === 0 ? 1 : 0;
const sides: Side[] = [0, 1];
const slots: Slot[] = ["Arme", "Armure", "Bijou", "Familier"];
const phaseTime = { pair: 45000, play: 45000, discard: 20000 };
const announce = (s: State, text: string) => { s.log.push(text); if (s.log.length > 200) s.log.shift(); };
const setPhase = (s: State, p: Exclude<Phase, "done">, now: number) => { s.phase = p; s.deadline = now + phaseTime[p]; };

function shuffle<T>(items: T[], rng: Random) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; --i) {
    const j = rng(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function start(decks: [Deck, Deck], now: number, rng: Random): State {
  const player = (d: Deck): Player => ({
    line: d.heroes.map(id => ({ id, hp: heroes[id].hp, dead: false, tilted: false, attached: {} })),
    hand: [], deck: shuffle(d.cards, rng), discard: [], score: 0, tired: false, missed: 0,
  });
  const s: State = { players: [player(decks[0]), player(decks[1])], active: rng(2) as Side, phase: "pair",
    turn: 1, deadline: now, pair: null, committed: [null, null], discarded: [null, null], winner: null, reason: null, log: [], serial: 0,
    totals: [{ damageDealt: 0, damageTaken: 0, cardsPlayed: 0 }, { damageDealt: 0, damageTaken: 0, cardsPlayed: 0 }] };
  nextTurn(s, now);
  return s;
}

function nextTurn(s: State, now: number) {
  for (const p of s.players) {
    for (const f of p.line) {
      if ((f.hypergamyUntil ?? 0) < s.turn) {
        delete f.hypergamyUntil;
        delete f.hypergamyCaptured;
      }
      if ((f.sleepTurn ?? 0) < s.turn) delete f.sleepTurn;
    }
    if (p.line.every(f => f.dead || f.tilted)) p.line.forEach(f => { if (!f.dead) f.tilted = false; });
    p.tired = p.hand.length + p.deck.length < 5;
    while (p.hand.length < 5 && p.deck.length) p.hand.push(p.deck.pop()!);
  }
  s.pair = null;
  s.committed = [null, null];
  s.discarded = [null, null];
  setPhase(s, "pair", now);
  announce(s, `Tour ${s.turn}`);
}

const ready = (f: Fighter | undefined) => !!f && !f.dead && !f.tilted;
const fighter = (s: State, i: Side) => s.players[i].line[s.pair![i]];
const ids = (s: State, side: Side, outside: boolean) => s.players[side].line.flatMap((f, i) => !f.dead && (!outside || s.pair![side] !== i) ? [i] : []);
const alive = (p: Player, id: string) => p.line.find(f => f.id === id && !f.dead && f.hp > 0);

function chain(heroId: string, a: string, b: string) {
  const first = cards[a], next = cards[b];
  if (first.zone || next.zone || next.signature || first.standalone || next.standalone || first.noChainStart) return false;
  if (first.chainTo?.some(type => next.type === type || next.slot === type)) return true;
  if (first.signature) return false;
  if (first.sequel === b) return true;
  if (first.artisan && next.type === "Action" && ["BP6", "RP4"].includes(heroId)) return true;
  const { classes } = heroes[heroId];
  if (classes.includes("Mage") && first.type === "Sortilège" && next.type === "Sortilège") return true;
  if (classes.includes("Prêtre") && first.type === "Théurgie" && next.type === "Théurgie") return true;
  return next.type === "Action" &&
    ((["RP1", "RP4"].includes(heroId) && first.slot === "Arme") ||
     (["RP2", "RP5"].includes(heroId) && first.slot === "Armure") ||
     (["VP1", "VP4"].includes(heroId) && first.slot === "Familier"));
}

export function options(s: State, side: Side, previous?: Pick): Pick[] {
  if (!s.pair || s.phase !== "play" || s.committed[side]) return [];
  const p = s.players[side], h = fighter(s, side), enemy = other(side);
  if (h.sleepTurn === s.turn) return [];
  return p.hand.flatMap((id, index) => {
    if (!canUse(heroes[h.id], cards[id]) ||
      (previous && (!p.hand[previous.index] || previous.index === index || !chain(h.id, p.hand[previous.index], id)))) return [];
    if (id === "B40" && !alive(p, "BP8")) return [];
    if (id === "B41" && !p.line.some(q => q.id === "BP8" && q.dead)) return [];
    if ((id === "R35" || cards[id].effects?.length === 1 && cards[id].effects[0].kind === "forge" && !cards[id].chainTo) &&
      !(previous && cards[p.hand[previous.index]].slot === "Arme") &&
      (!h.attached.Arme || (h.attached.Arme.forgeLevel ?? 0) >= maxForgeLevel)) return [];
    const kind = cardTarget(id);
    const targets = kind === "attachment" ? Object.values(fighter(s, enemy).attached).map(a => a.serial) :
      kind === "enemy" ? ids(s, enemy, true).filter(i => s.players[enemy].line[i].id !== "BP7" || !alive(s.players[enemy], "BP8")) :
      kind === "ally" ? ids(s, side, id !== "V03" && !cards[id].attachAlly) : [];
    return targets.length ? targets.map(target => ({ index, target })) : kind === "attachment" ? [] : [{ index }];
  });
}

function finish(s: State, w: State["winner"], reason: string) {
  s.phase = "done"; s.winner = w; s.reason = reason; s.deadline = 0;
  announce(s, reason);
}

export function perform(input: State, side: Side, command: unknown, now: number, rng: Random): State {
  if (input.phase === "done" || !command || typeof command !== "object" || Array.isArray(command)) throw Error("Action indisponible.");
  const c = command as Command;
  const s = structuredClone(input);
  if (c.kind === "resign") {
    finish(s, other(side), "Abandon");
    return s;
  }
  if (now >= s.deadline) throw Error("Le délai est expiré.");
  switch (c.kind) {
    case "pair":
      if (s.phase !== "pair" || side !== s.active || !Number.isInteger(c.own) || !Number.isInteger(c.enemy) ||
        !ready(s.players[side].line[c.own]) || !ready(s.players[other(side)].line[c.enemy])) break;
      pair(s, c.own, c.enemy, now);
      s.players[side].missed = 0;
      return s;
    case "play":
      if (s.phase !== "play" || s.committed[side] || !Array.isArray(c.picks) || c.picks.length > 2 ||
        !c.picks.every((choice, n) => choice && typeof choice === "object" &&
          options(s, side, n === 1 ? c.picks[0] : undefined).some(o => o.index === choice.index && o.target === choice.target))) break;
      s.players[side].missed = 0;
      play(s, side, c.picks.map(p => ({ index: p.index, target: p.target })), now, rng);
      return s;
    case "discard":
      if (s.phase !== "discard" || s.discarded[side] || !Array.isArray(c.indices) || c.indices.length > 5 ||
        new Set(c.indices).size !== c.indices.length ||
        !c.indices.every(i => Number.isInteger(i) && i >= 0 && i < s.players[side].hand.length)) break;
      s.players[side].missed = 0;
      discard(s, side, c.indices, now);
      return s;
  }
  throw Error("Action ou cible non autorisée.");
}

export function advanceExpired(input: State, now: number, rng: Random): State {
  if (input.phase === "done" || input.deadline > now) return input;
  const s = structuredClone(input);
  while (s.phase !== "done" && s.deadline <= now) {
    const t = s.deadline;
    const pending = s.phase === "pair" ? [s.active] : sides.filter(i => !(s.phase === "play" ? s.committed[i] : s.discarded[i]));
    const forfeits = pending.filter(i => ++s.players[i].missed >= 3);
    if (forfeits.length) {
      finish(s, forfeits.length === 2 ? "draw" : other(forfeits[0]), "Forfait : délais expirés");
    } else if (s.phase === "pair") {
      pair(s, s.players[s.active].line.findIndex(ready), s.players[other(s.active)].line.findIndex(ready), t);
    } else if (s.phase === "play") {
      for (const i of pending) play(s, i, [], t, rng);
    } else {
      for (const i of pending) discard(s, i, [], t);
    }
  }
  return s;
}

function pair(s: State, own: number, enemy: number, now: number) {
  s.pair = s.active === 0 ? [own, enemy] : [enemy, own];
  announce(s, `${heroes[fighter(s, s.active).id].name} affronte ${heroes[fighter(s, other(s.active)).id].name}.`);
  setPhase(s, "play", now);
}

function discard(s: State, i: Side, picks: number[], now: number) {
  s.discarded[i] = picks;
  if (s.discarded.every(d => d !== null)) {
    sides.forEach(idx => {
      const p = s.players[idx], drop = new Set(s.discarded[idx]);
      p.discard.push(...p.hand.filter((_, n) => drop.has(n)));
      p.hand = p.hand.filter((_, n) => !drop.has(n));
    });
    s.turn++;
    s.active = other(s.active);
    nextTurn(s, now);
  }
}

function play(s: State, side: Side, picks: Pick[], now: number, rng: Random) {
  s.committed[side] = picks;
  if (!s.committed.every(p => p !== null)) return;
  resolve(s, rng);
  const [a, b] = s.players.map(p => p.line.some(f => !f.dead));
  const byScore = () => s.players[0].score === s.players[1].score ? "draw" : s.players[0].score > s.players[1].score ? 0 : 1;
  if (a !== b) finish(s, a ? 0 : 1, "Ligne adverse éliminée");
  else if (!a) finish(s, byScore(), "Élimination mutuelle · départage au score");
  else if (s.players.some(p => p.tired)) finish(s, s.players.every(p => p.tired) ? byScore() : s.players[0].tired ? 1 : 0, "Pioche épuisée");
  else if (s.turn >= 30) finish(s, byScore(), "Tour 30 · départage au score");
  else setPhase(s, "discard", now);
}

function resolve(s: State, rng: Random) {
  const order = [s.active, other(s.active)], f = sides.map(i => fighter(s, i));
  const openingHP = f.map(q => q.hp), sleeping = f.map(q => q.sleepTurn === s.turn);
  const h = f.map(x => heroes[x.id]);
  const steps: DuelStep[] = [];
  const step = (label: string, side?: Side, card?: string) => {
    const current: DuelStep = { label, side, card, impacts: [] };
    steps.push(current);
    return current;
  };
  let stage = step("Début du duel");
  const stats: Stats[] = h.map(x => ({ amin: x.amin, amax: x.amax, def: x.def, spi: x.spi, dealt: 0, spell: false, heal: false }));
  const later: (() => void)[][] = [[], []];
  const draws = [0, 0];
  const chudusDraws = [0, 0];
  const healOnDraw = [0, 0];
  const spiritOnDraw = [0, 0], reflections = [0, 0];
  const pendingPoison = [0, 0], pendingRegen = [0, 0], pendingWither = [0, 0];
  const immune = new Set<Fighter>();
  const active = (i: Side) => i === s.active;
  const inOrder = (i: Side) => h[i].orderTurns.includes(s.turn);
  const livingAlly = (i: Side, id: string) => s.players[i].line.some(q => q.id === id && !q.dead);
  const attack = (i: Side, plus: number) => { stats[i].amin += plus; stats[i].amax += plus; };
  function hurt(i: Side, target: Fighter, power: number, source: "card" | "combat" = "card") {
    const dmg = Math.max(0, power);
    if (dmg && source === "card" && immune.has(target)) {
      announce(s, `${heroes[target.id].name} bloque les dégâts de la carte adverse grâce à son Immunité.`);
      return 0;
    }
    target.hp -= dmg;
    stage.impacts.push({ side: other(i), hero: target.id, delta: -dmg });
    if (s.totals) {
      s.totals[i].damageDealt += dmg;
      s.totals[other(i)].damageTaken += dmg;
    }
    s.players[i].score += Math.max(0, Math.min(target.hp + dmg, dmg));
    if (dmg) announce(s, `${heroes[target.id].name} subit ${dmg} dégât(s).`);
    return dmg;
  }
  function heal(i: Side, target: Fighter, power: number) {
    const old = target.hp;
    target.hp = Math.min(heroes[target.id].hp, old + power);
    if (target.hp > old) stage.impacts.push({ side: i, hero: target.id, delta: target.hp - old });
    s.players[i].score += Math.max(0, target.hp) - Math.max(0, old);
    if (target.hp > old) announce(s, `${heroes[target.id].name} récupère ${target.hp - old} PV.`);
  }
  for (const i of order) {
    const j = other(i), x = stats[i];
    if (f[i].wither) attack(i, -f[i].wither);
    switch (f[i].id) {
      case "BP1": if (inOrder(i) || (s.players[i].bonusDraws ?? 0) >= 2) x.spi++; break;
      case "BP2": if (inOrder(i)) draws[i]++; break;
      case "BP3": if (inOrder(i)) x.spi++; if (s.turn >= 3 && !active(i)) draws[i]++; break;
      case "BP5": if (!active(i)) x.spi++; if (inOrder(i) && f[i].attached.Bijou) x.spi++; break;
      case "BP7": if (inOrder(i)) x.spi++; break;
      case "BP8":
        if (inOrder(i)) x.spi++;
        x.spi += f[i].chudusDrawSpirit ?? 0;
        delete f[i].chudusDrawSpirit;
        break;
      case "RP1": if (inOrder(i)) attack(i, 1); break;
      case "RP2": if (inOrder(i)) x.def++; break;
      case "RP3": if (h[j].classes.includes("Mage")) attack(i, 1); if (inOrder(i)) x.spi++; break;
      case "RP4": if (inOrder(i)) x.def += 2; break;
      case "RP5": if (inOrder(i)) attack(i, 2); break;
      case "RP6": if (h[j].classes.includes("Prêtre")) attack(i, 1); if (inOrder(i)) x.def++; break;
      case "VP1": if (inOrder(i)) x.def++; break;
      case "VP2": if (inOrder(i)) x.spi++; break;
      case "VP3": if (inOrder(i)) x.def += 2; break;
      case "VP6": if (inOrder(i)) x.spi += 2; break;
      case "VP7": if (inOrder(i)) attack(j, -1); break;
    }
    if (!active(i) && f[i].attached.Familier?.id === "V11" && f[i].attached.Familier.active) {
      x.def++; heal(i, f[i], 1);
    }
  }
  function values(i: Side) {
    const x = { ...stats[i] };
    x.spi += f[i].lastingSpirit ?? 0;
    const buff = (a: number, d: number, spirit: number) => { x.amin += a; x.amax += a; x.def += d; x.spi += spirit; };
    for (const ally of s.players[i].line) if (ally !== f[i] && !ally.dead && ally.hp > 0) {
      for (const item of Object.values(ally.attached)) {
        const banner = item.active && cards[item.id].banner;
        if (banner) buff(banner.attack ?? 0, banner.defense ?? 0, banner.spirit ?? 0);
      }
    }
    for (const item of Object.values(f[i].attached)) if (item.active) {
      const gear = cards[item.id].gear;
      if (gear) buff(gear.attack ?? 0, gear.defense ?? 0, gear.spirit ?? 0);
      if (item.forgeLevel) buff(item.forgeLevel, 0, 0);
      if (item.id === "B36" && f[i].id === "BP3" && livingAlly(i, "BP6")) buff(0, 2, 0);
      if (item.id === "V32" && f[i].id === "VP1" && livingAlly(i, "VP2")) buff(0, 1, 0);
      switch (item.id) {
        case "B06": case "V02": buff(0, 0, 1); break;
        case "R06": if (!active(i)) buff(1, 0, 0); break;
        case "B12": buff(0, 1, active(i) ? 0 : 1); break;
        case "R01": buff(2, 0, 0); break;
        case "R02": case "V01": buff(0, 1, 0); break;
        case "R03": buff(1, 1, 0); break;
        case "R09": buff(1, active(i) ? 1 : 0, 0); break;
        case "R12": buff(0, 0, 2); break;
      }
    }
    return { ...x, amin: Math.max(0, x.amin), amax: Math.max(0, x.amax), def: Math.max(0, x.def), spi: Math.max(0, x.spi) };
  }
  function magic(i: Side, amount: number, target?: Fighter, spell = true) {
    const j = other(i);
    const first = !stats[i].spell;
    if (spell) stats[i].spell = true;
    for (const defender of target ? [target] : s.players[j].line.filter(q => !q.dead)) {
      const fighting = defender === f[j];
      const spirit = fighting ? values(j).spi : heroes[defender.id].spi + (defender.lastingSpirit ?? 0) +
        Object.values(defender.attached).filter(o => o.active).reduce((a, o) => a + (cards[o.id].gear?.spirit ?? (o.id === "R12" ? 2 : ["B06", "V02"].includes(o.id) ? 1 : 0)), 0);
      hurt(i, defender, amount + (spell && fighting && first && f[i].id === "BP4" && inOrder(i) ? 1 : 0) - spirit);
    }
  }
  function queueHeal(i: Side, target: Fighter, amount: number, theurgy: boolean) {
    const bonus = theurgy && f[i].id === "VP5" && inOrder(i) && !stats[i].heal;
    if (theurgy) stats[i].heal = true;
    later[i].push(() => heal(i, target, amount + (bonus ? 1 : 0)));
  }
  function applyEffects(i: Side, card: Card, target: number | undefined, sequel: boolean) {
    const j = other(i), me = f[i], foe = f[j], x = stats[i], y = stats[j];
    const p = s.players[i];
    const duo = me.id === "BP7" && livingAlly(i, "BP8") || me.id === "BP8" && livingAlly(i, "BP7");
    const rehearsed = (p.bonusDraws ?? 0) >= 2;
    const conditions: Record<NonNullable<Effect["when"]>, boolean> = {
      initiative: active(i), defense: !active(i), armed: !!me.attached.Arme, armored: !!me.attached.Armure,
      fullyEquipped: !!me.attached.Arme && !!me.attached.Armure,
      bonded: !!me.attached.Familier, jeweled: !!me.attached.Bijou, foeEquipped: Object.keys(foe.attached).length > 0, order: inOrder(i), sequel,
      lowHP: me.hp <= 5, highSpirit: values(i).spi >= 4, rehearsed, rehearsedHighSpirit: rehearsed && values(i).spi >= 4,
      duo, wounded: me.hp < h[i].hp,
    };
    const effects = card.effects?.filter(e => !e.when || conditions[e.when]) ?? [];
    const amountOf = (kind: Effect["kind"]) => effects.reduce((sum, e) => sum + (e.kind === kind ? e.amount : 0), 0);
    const power = amountOf("magic") + amountOf("spiritMagic") * values(i).spi +
      Math.min(amountOf("magicPerDraw"), p.bonusDraws ?? 0);
    if (power) magic(i, power, foe, card.type === "Sortilège");
    let direct = amountOf("direct");
    for (const { kind, amount } of effects) switch (kind) {
      case "attack": attack(i, amount); break;
      case "defense": x.def += amount; break;
      case "spirit": x.spi += amount; break;
      case "lastingSpirit": me.lastingSpirit = (me.lastingSpirit ?? 0) + amount; break;
      case "hypergamy": {
        const chadus = alive(p, "BP8");
        if (chadus) {
          if ((chadus.hypergamyUntil ?? 0) < s.turn) chadus.hypergamyCaptured = [];
          chadus.hypergamyUntil = s.turn + amount;
          if (chadus === me && !s.players[j].line.some(q => !q.dead && q.hp > 0 && heroes[q.id].woman)) x.spi++;
        }
        break;
      }
      case "forge": {
        const weapon = me.attached.Arme;
        if (weapon) weapon.forgeLevel = Math.min(maxForgeLevel, (weapon.forgeLevel ?? 0) + amount);
        break;
      }
      case "foeAttack": attack(j, amount); break;
      case "foeDefense": y.def += amount; break;
      case "foeSpirit": y.spi += amount; break;
      case "immunity":
        immune.add(me);
        announce(s, `${h[i].name} gagne Immunité pour ce duel.`);
        break;
      case "direct": if (direct) { hurt(i, foe, direct); direct = 0; } break;
      case "flank": if (target !== undefined) hurt(i, s.players[j].line[target], amount); break;
      case "strike": later[i].push(() => { if (x.dealt > 0) hurt(i, foe, amount); }); break;
      case "draw": draws[i] += amount; break;
      case "healOnDraw": healOnDraw[i] += amount; break;
      case "spiritOnDraw": spiritOnDraw[i] += amount; break;
      case "bloodAttack": attack(i, Math.min(amount, h[i].hp - me.hp)); break;
      case "bloodDamage": hurt(i, foe, Math.min(amount, h[i].hp - me.hp)); break;
      case "rally": attack(i, amount * s.players[i].line.filter(q => q !== me && !q.dead && q.hp > 0 && Object.keys(q.attached).length).length); break;
      case "reinforce": {
        for (const item of [me.attached.Arme, me.attached.Armure]) if (item?.charges !== undefined) {
          item.charges = Math.min(item.charges + amount, (cards[item.id].charges ?? 1) + 1);
        }
        break;
      }
      case "regenerate": pendingRegen[i] = Math.max(pendingRegen[i], amount); break;
      case "wither": pendingWither[j] = Math.max(pendingWither[j], amount); break;
      case "poison":
        if (!immune.has(foe)) pendingPoison[j] = Math.max(pendingPoison[j], amount);
        break;
      case "reflect": reflections[i] += amount; break;
      case "finishAttack": attack(i, openingHP[j] <= amount ? 5 : 2); break;
      case "sleep": foe.sleepTurn = s.turn + amount; break;
      case "healLine":
        for (const target of s.players[i].line) if (!target.dead) queueHeal(i, target, amount, false);
        break;
      case "guardHeal":
        later[i].push(() => {
          if (stats[j].dealt) return;
          for (const ally of p.line) if (!ally.dead && (ally === me || ally.attached.Familier)) heal(i, ally, amount);
        });
        break;
      case "offering":
        me.hp -= amount;
        stage.impacts.push({ side: i, hero: me.id, delta: -amount });
        announce(s, `${h[i].name} offre ${amount} PV.`);
        break;
    }
    const own = amountOf("heal"), ally = amountOf("healAlly");
    if (own) queueHeal(i, me, own, card.type === "Théurgie");
    if (ally && target !== undefined) queueHeal(i, s.players[i].line[target], ally, card.type === "Théurgie");
  }
  const statKeys = ["amin", "amax", "def", "spi"] as const;
  const snapshot = () => sides.map(i => {
    const { amin, amax, def, spi } = values(i);
    return { amin, amax, def, spi };
  });
  const opening = snapshot().map((stats, i) => ({ hero: f[i].id, hp: openingHP[i], stats }));
  function recordChanges(before: DuelStats[]) {
    const after = snapshot();
    const changes = sides.flatMap(side => statKeys.flatMap(stat => {
      const delta = after[side][stat] - before[side][stat];
      return delta ? [{ side, hero: f[side].id, stat, delta }] : [];
    }));
    if (changes.length) stage.statChanges = changes;
  }
  const revealed = s.committed.map((p, i) => p!.map(q => ({ id: s.players[i].hand[q.index], target: q.target })));
  const attractor = (i: Side) => {
    const chadus = alive(s.players[other(i)], "BP8");
    return h[i].woman && chadus && (chadus.hypergamyUntil ?? 0) >= s.turn &&
      !chadus.hypergamyCaptured?.includes(f[i].id) ? chadus : undefined;
  };
  const cancelFirst = sides.map(i => revealed[i][0] && !attractor(i) && cards[revealed[i][0].id].effects?.some(e => e.kind === "cancel"));
  const resolvedFirst = [false, false];
  for (let n = 0; n < 2; n++) for (const i of order) {
    const p = revealed[i][n];
    if (!p) continue;
    const { id, target } = p, j = other(i), x = stats[i], y = stats[j], me = f[i], foe = f[j];
    stage = step(`${active(i) ? "A" : "B"}${n + 1} · ${h[i].name}`, i, id);
    const redirect = n === 0 ? attractor(i) : undefined;
    if (!redirect && n === 0 && cancelFirst[j]) {
      stage.cancelled = true;
      stage.label += " · Annulée";
      s.players[i].discard.push(id);
      announce(s, `${cards[id].name} est annulée.`);
      continue;
    }
    const before = snapshot();
    const card = cards[id];
    if (redirect) {
      stage.cancelled = true;
      stage.absorbed = true;
      stage.label += " · Absorbée par Chadus";
      redirect.lastingSpirit = (redirect.lastingSpirit ?? 0) + 1;
      (redirect.hypergamyCaptured ??= []).push(f[i].id);
      if (alive(s.players[j], "BP7")) chudusDraws[j]++;
      s.players[i].discard.push(id);
      if (s.totals) s.totals[i].cardsPlayed++;
      announce(s, `Chadus absorbe ${card.name} et gagne 1 Esprit permanent.`);
      recordChanges(before);
      continue;
    }
    if (n === 0) resolvedFirst[i] = true;
    const slot = card.slot;
    const bearer = card.attachAlly && target !== undefined ? s.players[i].line[target] : me;
    announce(s, `${h[i].name} joue ${cards[id].name}.`);
    if (s.totals) s.totals[i].cardsPlayed++;
    if (slot) {
      if (bearer.attached[slot]) s.players[i].discard.push(bearer.attached[slot].id);
      const immediate = card.charges !== undefined || ["B06", "R06"].includes(id);
      const item = { id, serial: ++s.serial, active: immediate, ...(card.charges === undefined ? {} : { charges: card.charges }) };
      bearer.attached[slot] = item;
      if (!immediate) later[i].push(() => { if (bearer.attached[slot] === item) item.active = true; });
    } else s.players[i].discard.push(id);
    switch (id) {
      case "N01": attack(i, 2); break;
      case "N02": x.def += 2; break;
      case "N03": x.spi += 2; break;
      case "N04": later[i].push(() => heal(i, me, 3)); break;
      case "N05": for (const key of slots) {
        const old = foe.attached[key];
        if (old && old.serial === target) { s.players[j].discard.push(old.id); delete foe.attached[key]; break; }
      } break;
      case "N06": attack(i, 1); if (!active(i)) x.def++; break;
      case "B02": magic(i, 6, foe); break;
      case "B03": magic(i, 3, foe); attack(j, -1); break;
      case "V06": x.def += 2; later[i].push(() => heal(i, me, 1)); break;
      case "B07": magic(i, 3); break;
      case "B09": y.spi--; x.spi++; break;
      case "B10": attack(j, Object.keys(foe.attached).length ? -2 : -1); break;
      case "B11": magic(i, active(i) ? 5 : 3, foe); if (!active(i)) x.def++; break;
      case "R02": x.spi++; break;
      case "R04": attack(i, active(i) ? 3 : 1); if (active(i)) x.def--; break;
      case "R05": if (!active(i)) attack(i, 2); x.def++; break;
      case "R07": attack(i, 1); later[i].push(() => { if (x.dealt >= 3) hurt(i, foe, 1); }); break;
      case "R08": if (me.attached.Armure) x.spi += 2; else x.def += 2; break;
      case "R11": if (me.attached.Arme) attack(i, 2); else x.def += 2; later[i].push(() => heal(i, me, 1)); break;
      case "V03": queueHeal(i, s.players[i].line[target!], 3, true); break;
      case "V07": attack(i, 1); if (target !== undefined) hurt(i, s.players[j].line[target], 1); break;
      case "V08": x.def++; later[i].push(() => { if (me.attached.Familier) heal(i, me, 2); }); break;
      case "V09": attack(j, -1); x.spi++; break;
      case "V10": magic(i, ids(s, j, false).length === 1 ? 4 : 3, foe); break;
      case "V12": if (active(i)) attack(i, 1); else x.def++; if (target !== undefined) later[i].push(() => heal(i, s.players[i].line[target], 2)); break;
      default: applyEffects(i, cards[id], target, n === 1 && resolvedFirst[i] && cards[revealed[i][0].id].sequel === id);
    }
    recordChanges(before);
  }
  for (const i of order) {
    const x = values(i), j = other(i);
    stage = step(`${h[i].name} · ${sleeping[i] ? "Endormi" : x.spell ? "Pas de frappe" : "Frappe"}`, i);
    if (!x.spell && !sleeping[i]) {
      stats[i].dealt = hurt(i, f[j], x.amin + rng(x.amax - x.amin + 1) - values(j).def, "combat");
      if (f[i].id === "VP4" && inOrder(i) && stats[i].dealt) hurt(i, f[j], 1, "combat");
    }
  }
  stage = step("Fin du duel");
  const beforeClosing = snapshot();
  for (const i of order) {
    if (reflections[i] && stats[other(i)].dealt) hurt(i, f[other(i)], Math.min(reflections[i], stats[other(i)].dealt));
    if (f[i].poison) hurt(other(i), f[i], 1);
    if (f[i].regeneration) {
      const old = f[i].hp;
      heal(i, f[i], 1);
      if (f[i].id === "VP8" && f[i].hp > old) {
        for (const ally of s.players[i].line) {
          if (ally !== f[i] && !ally.dead && ally.hp > 0 && ally.attached.Familier) heal(i, ally, 1);
        }
      }
    }
    if (f[i].id === "VP7" && !stats[other(i)].dealt) heal(i, f[i], 1);
    if (f[i].id === "BP6" && inOrder(i) && f[i].attached.Bijou?.active) draws[i]++;
    if (f[i].id === "VP8" && inOrder(i)) heal(i, f[i], 1);
    for (const effect of later[i]) effect();
    f[i].poison = Math.max(0, (f[i].poison ?? 0) - 1, pendingPoison[i]) || undefined;
    f[i].regeneration = Math.max(0, (f[i].regeneration ?? 0) - 1, pendingRegen[i]) || undefined;
    f[i].wither = pendingWither[i] || undefined;
  }
  recordChanges(beforeClosing);
  for (const i of order) {
    const p = s.players[i], picked = new Set(s.committed[i]!.map(q => q.index));
    p.hand = p.hand.filter((_, n) => !picked.has(n));
    const beforeDraw = p.hand.length;
    const attractedDraws = alive(p, "BP7") ? chudusDraws[i] : 0;
    const normalDrawn = Math.min(draws[i], p.deck.length, 5 - beforeDraw);
    for (let n = 0; n < draws[i] + attractedDraws && p.deck.length && p.hand.length < 5; n++) p.hand.push(p.deck.pop()!);
    const drawn = p.hand.length - beforeDraw;
    if (drawn) {
      const before = snapshot();
      stage = step("Pioche", i);
      stage.draws = drawn;
      p.bonusDraws = (p.bonusDraws ?? 0) + drawn;
      const chadus = alive(p, "BP8");
      const drawnByChudus = f[i].id === "BP7" ? drawn : drawn - normalDrawn;
      if (chadus && drawnByChudus) {
        chadus.chudusDrawSpirit = Math.min(3, (chadus.chudusDrawSpirit ?? 0) + drawnByChudus);
      }
      if (normalDrawn && healOnDraw[i]) heal(i, f[i], healOnDraw[i]);
      const spirit = (normalDrawn ? spiritOnDraw[i] : 0) +
        (f[i].id === "BP2" ? Math.floor(p.bonusDraws / 2) - Math.floor((p.bonusDraws - drawn) / 2) : 0);
      if (spirit) f[i].lastingSpirit = (f[i].lastingSpirit ?? 0) + spirit;
      recordChanges(before);
    }
    if (f[i].id === "VP7" && f[i].hp > 0 && !stats[other(i)].dealt && p.hand.length < 5) {
      let familiar = p.deck.length - 1;
      while (familiar >= 0 && cards[p.deck[familiar]]?.type !== "Familier") familiar--;
      if (familiar >= 0) {
        const [id] = p.deck.splice(familiar, 1);
        p.hand.push(id);
        step("Miloudi · Appel du Familier", i).draws = 1;
        announce(s, "Miloudi appelle un Familier.");
      }
    }
  }
  stage = step("Usure des équipements");
  const beforeWear = snapshot();
  for (const i of order) for (const slot of slots) {
    const gear = f[i].attached[slot];
    if (!gear?.active || gear.charges === undefined || --gear.charges > 0) continue;
    s.players[i].discard.push(gear.id);
    delete f[i].attached[slot];
    announce(s, `${cards[gear.id].name} de ${h[i].name} est épuisé.`);
  }
  recordChanges(beforeWear);
  if (!stage.statChanges) steps.pop();
  sides.forEach(i => s.players[i].line.forEach(q => {
    if (!q.dead && q.hp <= 0) {
      q.dead = true; q.hp = 0;
      s.players[i].discard.push(...Object.values(q.attached).map(a => a.id));
      q.attached = {};
      announce(s, `${heroes[q.id].name} tombe au combat.`);
    }
  }));
  f.forEach(q => { if (!q.dead) q.tilted = true; });
  s.duel = { turn: s.turn, opening, steps: steps.filter((entry, i) => entry.side !== undefined || entry.impacts.length || entry.statChanges?.length || i === steps.length - 1) };
}

export function matchSummary(s: State) {
  if (s.phase !== "done") return;
  const remaining = s.players.map(player => player.line.filter(hero => !hero.dead).length);
  const perfect = s.reason !== "Abandon" && typeof s.winner === "number" && remaining[s.winner] === 3;
  return { perfect, turns: s.turn, players: sides.map(side => ({ ...s.totals?.[side], remaining: remaining[side],
    swords: s.winner === side ? (perfect ? 10 : 5) : 0 })) };
}

export function playerView(s: State, side: Side) {
  const { phase, turn, deadline, active, pair, winner, reason, log, duel } = s;
  const p = s.players[side];
  return { phase, turn, deadline, active, pair, winner, reason, log, side, duel: duel?.turn === turn ? duel : undefined, summary: matchSummary(s),
    players: s.players.map(({ line, deck, hand, discard, score, bonusDraws }) => ({ line, handCount: hand.length, deckCount: deck.length, discardCount: discard.length, score, bonusDraws: bonusDraws ?? 0 })),
    hand: p.hand, locked: phase === "play" ? s.committed[side] !== null : phase === "discard" ? s.discarded[side] !== null : false,
    commitments: s.committed.map(value => value !== null),
    first: options(s, side), second: Object.fromEntries(options(s, side).map(p => [p.index, options(s, side, p)])),
  };
}

export type GameView = ReturnType<typeof playerView>;
