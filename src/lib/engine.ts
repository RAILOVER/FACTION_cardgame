import { boosterTactic, canUse, cards, cardTarget, heroes, maxForgeLevel, type Card, type Deck, type Effect, type Slot } from "./catalog";

export type Side = 0 | 1;
type Phase = "pair" | "play" | "discard" | "done";
type Attachment = { id: string; serial: number; active: boolean; charges?: number; forgeLevel?: number };
type Fighter = { id: string; hp: number; tilted: boolean; dead: boolean; sleepTurn?: number; lastingSpirit?: number; hypergamyUntil?: number;
  hypergamyCaptured?: string[]; chudusDrawSpirit?: number;
  regeneration?: number; poison?: number; delayedDamage?: number; wither?: number; familiarAmbush?: number; attached: Partial<Record<Slot, Attachment>> };
export type Pick = { index: number; target?: number };
type Player = { line: Fighter[]; hand: string[]; deck: string[]; discard: string[]; score: number; fatigue?: number; missed: number; bonusDraws?: number };
type DuelTarget = { side: Side; hero: string };
type Impact = DuelTarget & { delta: number };
export type DuelStats = { amin: number; amax: number; def: number; spi: number };
export type StatChange = { side: Side; hero: string; stat: keyof DuelStats; delta: number };
export type DuelStep = { label: string; side?: Side; card?: string; cancelled?: boolean; absorbed?: boolean; impacts: Impact[]; statChanges?: StatChange[]; draws?: number;
  absorption?: DuelTarget; defeated?: DuelTarget[]; conditions?: (DuelTarget & { label: string })[];
  target?: DuelTarget & { attachment?: string }; laterImpacts?: Impact[] };
type Duel = { turn: number; steps: DuelStep[]; opening?: { hero: string; hp: number; stats: DuelStats }[] };
type Totals = { damageDealt: number; damageTaken: number; cardsPlayed: number };
export type State = {
  players: [Player, Player]; active: Side; phase: Phase; turn: number; deadline: number;
  pair: [number, number] | null; committed: [Pick[] | null, Pick[] | null];
  discarded: [number[] | null, number[] | null]; winner: Side | "draw" | null;
  reason: string | null; log: string[]; serial: number; duel?: Duel; duelHistory?: Duel[]; totals?: [Totals, Totals];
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

export function start(decks: [Deck, Deck], now: number, rng: Random, initiative?: Side): State {
  const player = (d: Deck): Player => ({
    line: d.heroes.map(id => ({ id, hp: heroes[id].hp, dead: false, tilted: false, attached: {} })),
    hand: [], deck: shuffle(d.cards, rng), discard: [], score: 0, missed: 0,
  });
  const s: State = { players: [player(decks[0]), player(decks[1])], active: initiative ?? rng(2) as Side, phase: "pair",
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
    while (p.hand.length < 5 && p.deck.length) p.hand.push(p.deck.pop()!);
    p.fatigue = 5 - p.hand.length || undefined;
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

function chain(p: Player, h: Fighter, a: string, b: string) {
  const heroId = h.id;
  const first = cards[a], next = cards[b];
  if (first.zone && !first.chainWhen || next.zone || next.signature || first.standalone || next.standalone || first.noChainStart) return false;
  if (first.chainWhen) {
    const drawn = p.bonusDraws ?? 0;
    const conditions: Record<NonNullable<Card["chainWhen"]>, boolean> = {
      readTwo: drawn >= 2, readThree: drawn >= 3, jeweled: !!h.attached.Bijou,
      spiritFour: heroes[heroId].spi + (h.lastingSpirit ?? 0) >= 4,
      forgedTwo: (h.attached.Arme?.forgeLevel ?? 0) >= 2, lostFour: heroes[heroId].hp - h.hp >= 4,
      armed: !!h.attached.Arme, lowHP: h.hp <= 5, bonded: !!h.attached.Familier, wounded: h.hp < heroes[heroId].hp,
    };
    return conditions[first.chainWhen] && !!first.chainTo?.some(type => next.type === type || next.slot === type);
  }
  if (first.chainTo?.some(type => next.type === type || next.slot === type)) return true;
  if (heroId === "RP3" && first.banner && next.type === "Action") return true;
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
      (previous && (!p.hand[previous.index] || previous.index === index || !chain(p, h, p.hand[previous.index], id)))) return [];
    if (id === "B40" && !alive(p, "BP8")) return [];
    if (id === "B41" && !p.line.some(q => q.id === "BP8" && q.dead)) return [];
    if (id === "B23" && !alive(p, "BP7")) return [];
    if (id === "R35" && !h.attached.Arme &&
      !(previous && cards[p.hand[previous.index]].slot === "Arme") &&
      !p.hand.some(next => canUse(heroes[h.id], cards[next]) && cards[next].slot === "Armure")) return [];
    if (!cards[id].slot && cards[id].effects?.length === 1 && cards[id].effects[0].kind === "forge" && !cards[id].chainTo &&
      !(previous && cards[p.hand[previous.index]].slot === "Arme") &&
      (!h.attached.Arme || (h.attached.Arme.forgeLevel ?? 0) >= maxForgeLevel)) return [];
    const kind = cardTarget(id);
    const targets = kind === "attachment" ? Object.values(fighter(s, enemy).attached).map(a => a.serial) :
      kind === "enemy" ? ids(s, enemy, true).filter(i => s.players[enemy].line[i].id !== "BP7" || !alive(s.players[enemy], "BP8")) :
      kind === "ally" ? ids(s, side, !cards[id].targetSelf && !cards[id].attachAlly)
        .filter(i => id !== "V12" || s.players[side].line[i].attached.Familier) : [];
    return targets.length ? targets.map(target => ({ index, target })) : kind === "attachment" || cards[id].requiresTarget ? [] : [{ index }];
  });
}

function finish(s: State, w: State["winner"], reason: string) {
  s.phase = "done"; s.winner = w; s.reason = reason; s.deadline = 0;
  announce(s, reason);
}

function copyState(input: State): State {
  const { duelHistory, ...state } = input;
  return { ...structuredClone(state), duelHistory };
}

export function perform(input: State, side: Side, command: unknown, now: number, rng: Random): State {
  if (input.phase === "done" || !command || typeof command !== "object" || Array.isArray(command)) throw Error("Action indisponible.");
  const c = command as Command;
  const s = copyState(input);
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
  const s = copyState(input);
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
  const spiritOnDraw = [0, 0], reflections = [0, 0], reflected = [0, 0];
  const pendingPoison = [0, 0], pendingRegen = [0, 0], pendingWither = [0, 0];
  const pendingDamage = [0, 0], recovered = [0, 0], finishers = [0, 0];
  const immune = new Set<Fighter>();
  const shelters = new Map<Fighter, number>();
  const familiarRecoveries = [false, false];
  const active = (i: Side) => i === s.active;
  const inOrder = (i: Side) => h[i].orderTurns.includes(s.turn);
  const condition = (side: Side, label: string) => (stage.conditions ??= []).push({ side, hero: f[side].id, label });
  const livingAlly = (i: Side, id: string) => s.players[i].line.some(q => q.id === id && !q.dead);
  const reserveOrder = (i: Side, id: string) => {
    const ally = alive(s.players[i], id);
    return ally && ally !== f[i] && boosterTactic(id) && heroes[id].orderTurns.includes(s.turn) ? ally : undefined;
  };
  const reinforceArmor = (fighter: Fighter) => {
    const armor = fighter.attached.Armure;
    if (armor?.charges === undefined || armor.charges >= cards[armor.id].charges! + 1) return false;
    armor.charges++;
    return true;
  };
  const attack = (i: Side, plus: number) => { stats[i].amin += plus; stats[i].amax += plus; };
  function hurt(i: Side, target: Fighter, power: number, source: "card" | "combat" = "card") {
    let dmg = Math.max(0, power);
    if (dmg && source === "card" && immune.has(target)) {
      announce(s, `${heroes[target.id].name} bloque les dégâts de la carte adverse grâce à son Immunité.`);
      return 0;
    }
    const shield = shelters.get(target);
    if (dmg && source === "card" && shield) {
      dmg = Math.max(0, dmg - shield);
      shelters.delete(target);
      announce(s, `${heroes[target.id].name} absorbe ${Math.min(power, shield)} dégât(s) de carte grâce à sa protection.`);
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
    recovered[i] += Math.max(0, Math.max(0, target.hp) - Math.max(0, old));
    if (target.hp > old) stage.impacts.push({ side: i, hero: target.id, delta: target.hp - old });
    s.players[i].score += Math.max(0, target.hp) - Math.max(0, old);
    if (target.hp > old) announce(s, `${heroes[target.id].name} récupère ${target.hp - old} PV.`);
  }
  for (const i of order) {
    const j = other(i), x = stats[i];
    if (f[i].familiarAmbush) {
      attack(i, f[i].familiarAmbush!);
      delete f[i].familiarAmbush;
    }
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
      case "RP5": {
        if (inOrder(i)) reinforceArmor(f[i]);
        break;
      }
      case "RP6": if (h[j].classes.includes("Prêtre")) attack(i, 1); if (inOrder(i)) x.def++; break;
      case "VP1": if (inOrder(i)) x.def++; break;
      case "VP2": if (inOrder(i)) x.spi++; break;
      case "VP3": if (inOrder(i)) x.def += 2; break;
      case "VP6": if (inOrder(i)) x.spi += 2; break;
      case "VP7": if (inOrder(i)) attack(j, -1); break;
    }
    if (f[i].id === "BP7" && reserveOrder(i, "BP8")) {
      x.def++;
      announce(s, "Chadus protège Chudus : +1 Défense ce duel.");
    }
    if (reserveOrder(i, "RP5") && reinforceArmor(f[i])) announce(s, `Runa recharge l’Armure de ${h[i].name}.`);
    for (const item of Object.values(f[i].attached)) if (item.active) {
      const card = cards[item.id];
      const amount = (card.openingHeal ?? 0) + (card.gearWhen?.[active(i) ? "initiative" : "defense"]?.heal ?? 0);
      if (amount) heal(i, f[i], amount);
    }
    const zouza = alive(s.players[i], "VP8");
    if (zouza && heroes.VP8.orderTurns.includes(s.turn)) zouza.regeneration = Math.max(1, zouza.regeneration ?? 0);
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
      if (item.id === "V32" && f[i].id === "VP1" && livingAlly(i, "VP2")) buff(0, 1, 0);
      if (item.id === "V01" && f[i].id === "VP2" || item.id === "V15" && f[i].id === "VP1") buff(0, 1, 0);
      const conditional = cards[item.id].gearWhen;
      const initiative = conditional?.[active(i) ? "initiative" : "defense"];
      if (initiative) buff(initiative.attack ?? 0, initiative.defense ?? 0, initiative.spirit ?? 0);
      const forged = item.forgeLevel && conditional?.forged;
      if (forged) buff(forged.attack ?? 0, forged.defense ?? 0, forged.spirit ?? 0);
    }
    if (f[i].id === "VP3" && f[i].attached.Familier) x.spi++;
    return { ...x, amin: Math.max(0, x.amin), amax: Math.max(0, x.amax), def: Math.max(0, x.def), spi: Math.max(0, x.spi) };
  }
  function magic(i: Side, amount: number, target?: Fighter, spell = true) {
    const j = other(i);
    const first = !stats[i].spell;
    if (spell) stats[i].spell = true;
    for (const defender of target ? [target] : s.players[j].line.filter(q => !q.dead)) {
      const fighting = defender === f[j];
      const spirit = fighting ? values(j).spi : heroes[defender.id].spi + (defender.lastingSpirit ?? 0) +
        Object.values(defender.attached).filter(o => o.active).reduce((a, o) => a + (cards[o.id].gear?.spirit ?? 0), 0);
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
      fullyEquipped: !!me.attached.Arme && !!me.attached.Armure, forged: !!me.attached.Arme?.forgeLevel,
      bonded: !!me.attached.Familier, jeweled: !!me.attached.Bijou, foeEquipped: Object.keys(foe.attached).length > 0, foeBonded: !!foe.attached.Familier, order: inOrder(i), sequel,
      lowHP: me.hp <= 5, highSpirit: values(i).spi >= 4, rehearsed, rehearsedHighSpirit: rehearsed && values(i).spi >= 4,
      duo, wounded: me.hp < h[i].hp, unarmed: !me.attached.Arme, unarmored: !me.attached.Armure,
      loneFoe: ids(s, j, false).length === 1, solidStrike: true, bondedAtClosing: true,
    };
    const effects = card.effects?.filter(e => !e.when || conditions[e.when]) ?? [];
    const amountOf = (kind: Effect["kind"]) => effects.reduce((sum, e) => sum + (e.kind === kind ? e.amount : 0), 0);
    const power = amountOf("magic") + amountOf("spiritMagic") * values(i).spi +
      Math.min(amountOf("magicPerDraw"), p.bonusDraws ?? 0);
    if (power) magic(i, power, card.zone ? undefined : foe, card.type === "Sortilège");
    let direct = amountOf("direct");
    for (const { kind, amount, when } of effects) switch (kind) {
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
      case "strike": later[i].push(() => { if (x.dealt >= (when === "solidStrike" ? 3 : 1)) hurt(i, foe, amount); }); break;
      case "disarm": for (const key of slots) {
        const item = foe.attached[key];
        if (item && item.serial === target) { s.players[j].discard.push(item.id); delete foe.attached[key]; break; }
      } break;
      case "woundedLine": hurt(i, foe, amount * p.line.filter(ally => !ally.dead && ally.hp > 0 && ally.hp < heroes[ally.id].hp).length); break;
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
      case "linkedRegen":
        for (const ally of p.line) if (ally !== me && !ally.dead && ally.hp > 0 && ally.attached.Familier) {
          ally.regeneration = Math.max(ally.regeneration ?? 0, amount);
        }
        break;
      case "wither": pendingWither[j] = Math.max(pendingWither[j], amount); break;
      case "poison":
        if (!immune.has(foe)) pendingPoison[j] = Math.max(pendingPoison[j], amount);
        break;
      case "delayedDamage":
        if (!immune.has(foe)) pendingDamage[j] = Math.max(pendingDamage[j], amount);
        break;
      case "healingFinish": finishers[i] += amount; break;
      case "tutorFamiliar": later[i].push(() => {
        let index = p.deck.length - 1;
        while (index >= 0 && cards[p.deck[index]]?.slot !== "Familier") index--;
        if (index < 0) return;
        const [id] = p.deck.splice(index, 1);
        if (me.attached.Familier) p.discard.push(me.attached.Familier.id);
        me.attached.Familier = { id, serial: ++s.serial, active: false, charges: cards[id].charges };
        announce(s, `${h[i].name} attache ${cards[id].name} depuis sa pioche.`);
      }); break;
      case "reflect": reflections[i] += amount; break;
      case "reflectHeal":
        later[i].push(() => {
          if (reflected[i]) heal(i, me, amount);
        });
        break;
      case "prepareFamiliar":
        later[i].push(() => {
          if (me.attached.Familier) {
            me.familiarAmbush = Math.max(amount, me.familiarAmbush ?? 0);
            announce(s, `${h[i].name} prépare son prochain duel avec son Familier.`);
          }
        });
        break;
      case "shelterFamiliar": {
        const ally = target === undefined ? undefined : p.line[target];
        if (ally?.attached.Familier) shelters.set(ally, Math.max(amount, shelters.get(ally) ?? 0));
        break;
      }
      case "shelter": shelters.set(me, Math.max(amount, shelters.get(me) ?? 0)); break;
      case "recoverFamiliar": familiarRecoveries[i] = true; break;
      case "finishAttack": attack(i, openingHP[j] <= amount ? 5 : 2); break;
      case "sleep": {
        const turn = s.turn + amount;
        if (foe.sleepTurn !== turn) condition(j, "Sommeil");
        foe.sleepTurn = turn;
        break;
      }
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
    const own = effects.filter(e => e.kind === "heal" && e.when !== "bondedAtClosing").reduce((sum, e) => sum + e.amount, 0);
    const ally = amountOf("healAlly");
    for (const e of effects) if (e.kind === "heal" && e.when === "bondedAtClosing") {
      later[i].push(() => { if (me.attached.Familier) heal(i, me, e.amount); });
    }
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
    const { id, target } = p, j = other(i), me = f[i];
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
      stage.absorption = { side: j, hero: redirect.id };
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
    if (target !== undefined) {
      const kind = cardTarget(id);
      const targetSide = kind === "ally" ? i : j;
      const targetHero = kind === "attachment" ? f[j] : s.players[targetSide].line[target];
      const attachment = kind === "attachment" ? Object.values(f[j].attached).find(a => a.serial === target)?.id : undefined;
      stage.target = { side: targetSide, hero: targetHero.id, attachment };
    } else if (slot) stage.target = { side: i, hero: bearer.id };
    announce(s, `${h[i].name} joue ${cards[id].name}.`);
    if (s.totals) s.totals[i].cardsPlayed++;
    if (slot) {
      if (bearer.attached[slot]) s.players[i].discard.push(bearer.attached[slot].id);
      const immediate = card.charges !== undefined || !!card.immediateGear;
      const item = { id, serial: ++s.serial, active: immediate, ...(card.charges === undefined ? {} : { charges: card.charges }) };
      bearer.attached[slot] = item;
      if (!immediate) later[i].push(() => { if (bearer.attached[slot] === item) item.active = true; });
    } else s.players[i].discard.push(id);
    const cardStep = stage, firstPending = later[i].length;
    applyEffects(i, card, target, n === 1 && resolvedFirst[i] && cards[revealed[i][0].id].sequel === id);
    for (let pending = firstPending; pending < later[i].length; pending++) {
      const effect = later[i][pending];
      later[i][pending] = () => {
        const firstImpact = stage.impacts.length;
        effect();
        if (stage.impacts.length > firstImpact) (cardStep.laterImpacts ??= []).push(...stage.impacts.slice(firstImpact));
      };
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
    const reflect = reflections[i] + Number(f[i].id === "VP3" && !!f[i].attached.Familier);
    if (reflect && stats[other(i)].dealt) reflected[i] = hurt(i, f[other(i)], Math.min(reflect, stats[other(i)].dealt));
    if (f[i].poison) hurt(other(i), f[i], 1);
    if (f[i].delayedDamage) hurt(other(i), f[i], f[i].delayedDamage!);
    const reserveZouza = reserveOrder(i, "VP8");
    const regeneratingFighters = [f[i], reserveZouza?.attached.Familier ? reserveZouza : undefined];
    for (const regenerating of regeneratingFighters) {
      if (!regenerating?.regeneration) continue;
      const old = regenerating.hp;
      heal(i, regenerating, 1);
      if (regenerating.id === "VP8" && regenerating.hp > old) {
        for (const ally of s.players[i].line) {
          if (ally !== regenerating && !ally.dead && ally.hp > 0 && ally.attached.Familier) heal(i, ally, 1);
        }
      }
      if (regenerating !== f[i]) regenerating.regeneration = Math.max(0, (regenerating.regeneration ?? 0) - 1) || undefined;
    }
    if (f[i].id === "VP7" && !stats[other(i)].dealt) heal(i, f[i], 1);
    if (f[i].id === "BP6" && inOrder(i) && f[i].attached.Bijou?.active) draws[i]++;
    for (const effect of later[i]) effect();
    const poisonRemaining = Math.max(0, (f[i].poison ?? 0) - 1);
    if (pendingPoison[i] > poisonRemaining) condition(i, "Poison");
    if (pendingDamage[i]) condition(i, "Dégâts différés");
    if (pendingWither[i]) condition(i, "Affaiblissement");
    f[i].poison = Math.max(poisonRemaining, pendingPoison[i]) || undefined;
    f[i].delayedDamage = pendingDamage[i] || undefined;
    f[i].regeneration = Math.max(0, (f[i].regeneration ?? 0) - 1, pendingRegen[i]) || undefined;
    f[i].wither = pendingWither[i] || undefined;
  }
  recordChanges(beforeClosing);
  for (const i of order) {
    const p = s.players[i], picked = new Set(s.committed[i]!.map(q => q.index));
    p.hand = p.hand.filter((_, n) => !picked.has(n));
    if (familiarRecoveries[i] && f[i].hp > 0 && f[i].hp < h[i].hp && !f[i].attached.Familier && p.hand.length < 5) {
      let index = p.discard.length - 1;
      while (index >= 0 && !(cards[p.discard[index]]?.type === "Familier" && canUse(h[i], cards[p.discard[index]]))) index--;
      if (index >= 0) {
        p.hand.push(...p.discard.splice(index, 1));
        announce(s, "Sak reprend un Familier de sa défausse.");
      }
    }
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
    if (f[i].hp > 0 && p.hand.length < 5) {
      const tutor = !stats[other(i)].dealt &&
        (f[i].id === "VP7" || reserveOrder(i, "VP7") && f[i].attached.Familier?.active) ? { label: "Miloudi · Appel du Familier", match: (card: Card) => card.type === "Familier" } :
        f[i].id === "BP7" && inOrder(i) ? { label: "Chudus · Marque-page", match: (card: Card) => card.type === "Action" && canUse(h[i], card) } :
        f[i].id === "RP4" && inOrder(i) && h[i].hp - f[i].hp >= 4 ? { label: "Styr · Appel du fer", match: (card: Card) => card.slot === "Arme" && canUse(h[i], card) } : undefined;
      let at = tutor ? p.deck.length - 1 : -1;
      while (tutor && at >= 0 && (!cards[p.deck[at]] || !tutor.match(cards[p.deck[at]]))) at--;
      if (tutor && at >= 0) {
        const [id] = p.deck.splice(at, 1);
        p.hand.push(id);
        step(tutor.label, i).draws = 1;
        announce(s, tutor.label);
        const chadus = f[i].id === "BP7" ? alive(p, "BP8") : undefined;
        if (chadus) chadus.chudusDrawSpirit = Math.min(3, (chadus.chudusDrawSpirit ?? 0) + 1);
      }
    }
  }
  for (const i of order) {
    const finisher = Math.min(finishers[i], recovered[i]);
    if (finisher) {
      stage = step("Fin de la saison", i);
      hurt(i, f[other(i)], finisher);
    }
    const fatigue = s.players[i].fatigue;
    if (fatigue) {
      stage = step("Fatigue · cartes manquantes", i);
      hurt(other(i), f[i], fatigue, "combat");
    }
  }
  stage = step("Usure des équipements");
  const beforeWear = snapshot();
  for (const i of order) for (const slot of slots) {
    const gear = f[i].attached[slot];
    if (!gear) continue;
    if (!gear.active) { gear.active = true; continue; }
    if (gear.charges === undefined || --gear.charges > 0) continue;
    s.players[i].discard.push(gear.id);
    delete f[i].attached[slot];
    announce(s, `${cards[gear.id].name} de ${h[i].name} est épuisé.`);
  }
  recordChanges(beforeWear);
  if (!stage.statChanges) steps.pop();
  const defeated: DuelTarget[] = [];
  sides.forEach(i => s.players[i].line.forEach(q => {
    if (!q.dead && q.hp <= 0) {
      defeated.push({ side: i, hero: q.id });
      q.dead = true; q.hp = 0;
      const sak = alive(s.players[i], "VP2");
      if (q.attached.Familier && sak && !sak.attached.Familier) {
        sak.attached.Familier = q.attached.Familier;
        delete q.attached.Familier;
        announce(s, "Sak recueille le Familier de son allié.");
      }
      s.players[i].discard.push(...Object.values(q.attached).map(a => a.id));
      q.attached = {};
      announce(s, `${heroes[q.id].name} tombe au combat.`);
    }
  }));
  if (defeated.length) step("Éliminations").defeated = defeated;
  f.forEach(q => { if (!q.dead) q.tilted = true; });
  s.duel = { turn: s.turn, opening, steps: steps.filter((entry, i) => entry.side !== undefined || entry.impacts.length || entry.statChanges?.length || entry.conditions?.length || entry.defeated?.length || i === steps.length - 1) };
  s.duelHistory = [...(s.duelHistory ?? []).filter(duel => duel.turn !== s.turn), s.duel].slice(-4);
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
  return { phase, turn, deadline, active, pair, winner, reason, log, side, duel: duel?.turn === turn ? duel : undefined, duelHistory: s.duelHistory ?? [], summary: matchSummary(s),
    players: s.players.map(({ line, deck, hand, discard, score, bonusDraws }) => ({ line, handCount: hand.length, deckCount: deck.length, discardCount: discard.length, score, bonusDraws: bonusDraws ?? 0 })),
    hand: p.hand, locked: phase === "play" ? s.committed[side] !== null : phase === "discard" ? s.discarded[side] !== null : false,
    commitments: s.committed.map(value => value !== null),
    first: options(s, side), second: Object.fromEntries(options(s, side).map(p => [p.index, options(s, side, p)])),
  };
}

export type GameView = ReturnType<typeof playerView>;
