import { canUse, cards, deckLimit, heroes, starterDecks, validDeck, type Deck } from "../src/lib/catalog";
import { options, perform, start, type Pick, type Side, type State } from "../src/lib/engine";

const alternate = (name: string, index: number, ids: (string | [string])[]): Deck => ({
  name, heroes: starterDecks[index].heroes, cards: ids.flatMap(id => typeof id === "string" ? Array.from({ length: Math.min(2, deckLimit(id)) }, () => id) : id),
});
const variants = [
  alternate("Ophir · Garde de l’archive", 0, ["B01", ["B03"], "B04", "B17", "B18", "B39", ["B05"], "N04", ["B22"], "B37", "B38", "B27"]),
  { ...alternate("Skald · Raideurs du fjord", 1, [["R17"], ["R08"], ["R02"], ["R09"], ["R29"], ["R05"], "R30", ["R34"], "R21", ["N11"], "R36", "N14", ["R35"], "R22", "R26", ["R37"]]), heroes: ["RP4", "RP5", "RP3"] },
  { ...alternate("Xibalba · Portée des jaguars", 2, [["V32"], ["V11"], "V13", "V15", "V16", ["V14"], ["V23"], ["V20"], "V21", ["V08"], ["V38"], ["V06"], "V04", "V26", ["V01"]]), heroes: ["VP1", "VP7", "VP3"] },
];
const brothers = alternate("Ophir · Frères de la Tour", 0, ["B01", "B03", "B04", ["B13"], ["B14"], "B23", "B18", "B38", "N04", "B39", ["B07"]]);
const mixed = [
  { ...brothers, heroes: ["BP7", "BP8", "BP2"], cards: [...brothers.cards, "B40", "B17"] },
  { ...alternate("Skald · Équipage de Runa", 1, ["R01", ["R02"], ["R38"], ["R21"], ["R30"], "R13", ["R15"], ["R34"], ["R36"], ["R37"], "N04", ["N05"], "N19", ["R08"], ["R18"], "R24"]), heroes: ["RP1", "RP5", "RP3"] },
  { ...alternate("Xibalba · Veilleurs du seuil", 2, ["V01", "V04", "V05", ["V06"], ["V38"], "V13", "V15", "V16", ["N01"], ["V20"], "N04", ["N05"], "V28"]), heroes: ["VP8", "VP2", "VP3"] },
];
function natureSignature(name: string, hero: string, signature: string): Deck {
  const deck = starterDecks[2];
  const replacements = { V26: signature, V05: "V23", V08: "N17", V04: "V14", V06: "V33" };
  return {
    ...deck, name, heroes: [hero, "VP3", "VP1"],
    cards: deck.cards.map((id, i) => deck.cards[i + 1] !== id && Object.hasOwn(replacements, id) ? replacements[id as keyof typeof replacements] : id),
  };
}
const newSignatures = [
  { ...mixed[0], name: "Ophir · Rien à signaler", cards: mixed[0].cards.map(id => ({ B23: "B24", B13: "B17", B14: "B05", B40: "B22", B07: "B37" } as Record<string, string>)[id] ?? id) },
  natureSignature("Xibalba · Les Dormeurs", "VP7", "V24"),
  natureSignature("Xibalba · La Sève", "VP8", "V25"),
];
const collection = Object.fromEntries(Object.keys({ ...heroes, ...cards }).map(id => [id, deckLimit(id)]));
const sides = [0, 1] as const;
const other = (i: Side): Side => i === 0 ? 1 : 0;
type Policy = "tempo" | "endurance";
const cardStats = process.argv.includes("--card-stats");
const samples = () => ({ games: 0, score: 0 });
const commonPlays = {
  B: ["B01", "B03", "B04", "B05", "B08", "B13", "B14", "B16", "B18", "B39"],
  R: ["R01", "R02", "R05", "R09", "R13", "R15", "R29", "R34", "R36", "R37"],
  V: ["V01", "V04", "V05", "V06", "V13", "V15", "V16", "V20", "V32", "V38"],
};

function random(seed: number) {
  let state = seed >>> 0;
  return (max: number) => {
    state = (state + 0x6d2b79f5) >>> 0;
    let z = Math.imul(state ^ state >>> 15, state | 1);
    z ^= z + Math.imul(z ^ z >>> 7, z | 61);
    return Math.floor(((z ^ z >>> 14) >>> 0) / 4294967296 * max);
  };
}
const median = (max: number) => Math.floor((max - 1) / 2);
type Fighter = State["players"][Side]["line"][number];

function roughStats(f: Fighter, initiative: boolean) {
  const h = heroes[f.id];
  let attack = (h.amin + h.amax) / 2, def = h.def, spirit = h.spi + (f.lastingSpirit ?? 0);
  for (const { id, active, forgeLevel } of Object.values(f.attached)) if (active) {
    const { gear, gearWhen } = cards[id];
    for (const bonus of [gear, gearWhen?.[initiative ? "initiative" : "defense"], forgeLevel ? gearWhen?.forged : undefined]) {
      attack += bonus?.attack ?? 0;
      def += bonus?.defense ?? 0;
      spirit += bonus?.spirit ?? 0;
    }
    attack += forgeLevel ?? 0;
  }
  return { attack, def, spirit };
}

function pairChoice(s: State, policy: Policy) {
  const own = s.players[s.active], enemy = s.players[other(s.active)];
  const pairs: { move: { kind: "pair"; own: number; enemy: number }; value: number }[] = [];
  own.line.forEach((f, a) => enemy.line.forEach((g, b) => {
    if (f.dead || f.tilted || g.dead || g.tilted) return;
    const x = roughStats(f, true), y = roughStats(g, false), h = heroes[f.id], foe = heroes[g.id];
    const legal = own.hand.filter(id => canUse(h, cards[id]) && (id !== "N05" || Object.keys(g.attached).length));
    const spells = legal.filter(id => cards[id].type === "Sortilège");
    const pressure = Math.max(0, x.attack - y.def, (spells.length > 1 ? 7 : spells.length ? 5 : 0) - y.spirit);
    const danger = Math.max(0, y.attack - x.def);
    const order = (h.orderTurns.includes(s.turn) ? .55 : 0) - (foe.orderTurns.includes(s.turn) ? .35 : 0);
    const value = Math.min(g.hp, pressure) - (policy === "endurance" ? 1.1 : .8) * Math.min(f.hp, danger) +
      (pressure + 2 >= g.hp ? 2.6 : 0) - (danger + 2 >= f.hp ? 2.3 : 0) +
      Math.min(2.5, legal.length * .48) + order + .04 * (f.hp - g.hp);
    pairs.push({ move: { kind: "pair", own: a, enemy: b }, value });
  }));
  const ranked = pairs.sort((a, b) => b.value - a.value);
  if (ranked.length === 1) return ranked[0].move;
  return ranked.slice(0, 2).map(pair => ({
    ...pair, forecast: playChoice(perform(s, s.active, pair.move, 0, median), s.active, policy).value + .12 * pair.value,
  })).sort((a, b) => b.forecast - a.forecast)[0].move;
}

function viewForRollout(s: State, side: Side): State {
  const foe = other(side), enemy = s.players[foe], duelist = heroes[enemy.line[s.pair![foe]].id];
  const attached = enemy.line.flatMap(f => Object.values(f.attached).map(item => item.id));
  const revealed = (s.duel?.steps ?? []).flatMap(step => step.side === foe && step.card ? [step.card] : []);
  const observed = [...attached, ...revealed];
  const pool = [...new Set([...commonPlays[duelist.faction], "N01", "N03", "N04", "N05", ...observed])]
    .filter(id => canUse(duelist, cards[id]) && attached.filter(seen => seen === id).length < deckLimit(id) &&
      (!cards[id].signature || !revealed.includes(id)));
  const draw = random(s.turn * 7919 + s.serial * 127 + s.pair![foe] * 17);
  const hand = Array.from({ length: Math.min(pool.length, enemy.hand.length) }, () => pool.splice(draw(pool.length), 1)[0]);
  const publicPlayer = (i: Side) => ({ ...s.players[i], deck: Array<string>(s.players[i].deck.length).fill(""),
    hand: i === side ? s.players[i].hand : hand, discard: i === side ? s.players[i].discard : [] });
  return { ...s, players: [publicPlayer(0), publicPlayer(1)], log: [], duel: undefined, committed: [null, null] };
}

const move = (picks: Pick[]) => ({ kind: "play", picks });
function plans(s: State, side: Side) {
  return [[], ...options(s, side).flatMap(a => [[a], ...options(s, side, a).map(b => [a, b])])];
}

function evaluate(before: State, after: State, side: Side, picks: Pick[], policy: Policy) {
  const mine = before.players[side], foe = other(side), remaining = mine.deck.length + mine.hand.length;
  const hp = (state: State, i: Side) => state.players[i].line.reduce((n, x) => n + Math.max(0, x.hp), 0);
  const alive = (state: State, i: Side) => state.players[i].line.filter(f => !f.dead).length;
  const lastingValue = (state: State, i: Side) => {
    const player = state.players[i];
    const drawPayoffs = player.line.some(f => !f.dead && heroes[f.id].faction === "B") ? Math.min(3, player.bonusDraws ?? 0) * .35 : 0;
    return player.line.reduce((n, f) => {
      if (f.dead) return n;
      const life = Math.min(f.hp / 7, 1.4);
      const gear = Object.values(f.attached).reduce((value, a) => value +
        Math.min(a.charges ?? 3, 3) * (cards[a.id].type === "Familier" && heroes[f.id].faction === "V" ? .5 : .35) +
        .5 * (a.forgeLevel ?? 0), 0);
      const spirit = (f.lastingSpirit ?? 0) * (heroes[f.id].faction === "B" ? 1.05 : .6);
      const familiarAllies = f.id === "VP8" ? player.line.filter(a => a !== f && !a.dead && a.attached.Familier && a.hp < heroes[a.id].hp).length : 0;
      const recovery = Math.min(f.regeneration ?? 0, heroes[f.id].hp - f.hp) * (.55 + .2 * familiarAllies);
      const opposingHeroines = state.players[other(i)].line.filter(a => !a.dead && heroes[a.id].woman && !f.hypergamyCaptured?.includes(a.id)).length;
      const hypergamy = f.hypergamyUntil !== undefined && f.hypergamyUntil > state.turn ? opposingHeroines * .75 : 0;
      return n + life * (gear + spirit + recovery + hypergamy + .3 * (f.chudusDrawSpirit ?? 0)
        + (f.familiarAmbush ?? 0) * .4 - (f.poison ?? 0) * .4 - (f.delayedDamage ?? 0) * .4 - (f.wither ?? 0) * .28);
    }, drawPayoffs);
  };
  const cost = (policy === "endurance" ? 1.5 : .85) + (remaining <= 7 ? .75 : 0);
  const outcome = after.phase === "done" && typeof after.winner === "number" ? (after.winner === side ? 15 : -15) : 0;
  const drawn = (after.players[side].bonusDraws ?? 0) - (mine.bonusDraws ?? 0);
  const exhausted = (i: Side) => after.players[i].hand.length + after.players[i].deck.length < 5;
  const fatigue = after.phase !== "done" ? 2 * (Number(exhausted(foe)) - Number(exhausted(side))) : 0;
  return hp(after, side) - hp(after, foe) + 3.2 * (alive(after, side) - alive(after, foe)) +
    1.5 * (lastingValue(after, side) - lastingValue(after, foe)) + outcome + fatigue -
    picks.length * cost + (remaining > 7 ? drawn * .7 : 0);
}

function playChoice(s: State, side: Side, policy: Policy) {
  const foe = other(side), publicState = viewForRollout(s, side);
  const ownPass = perform(publicState, side, move([]), 0, median);
  const foePass = perform(publicState, foe, move([]), 0, median);
  const counter = plans(publicState, foe).reduce((best, picks) => {
    const value = evaluate(publicState, perform(ownPass, foe, move(picks), 0, median), foe, picks, policy);
    return value > best.value ? { picks, value } : best;
  }, { picks: [] as Pick[], value: -Infinity }).picks;
  const reply = counter.length ? perform(publicState, foe, move(counter), 0, median) : foePass;
  return plans(publicState, side).reduce((best, picks) => {
    const command = move(picks);
    const passValue = evaluate(publicState, perform(foePass, side, command, 0, median), side, picks, policy);
    const value = reply === foePass ? passValue :
      .35 * passValue + .65 * evaluate(publicState, perform(reply, side, command, 0, median), side, picks, policy);
    return value > best.value ? { ...command, value } : best;
  }, { ...move([]), value: -Infinity });
}

const observationTurns = 120;

function play(decks: [Deck, Deck], rng: ReturnType<typeof random>, policy: Policy, initiative: Side) {
  let s = start(decks, 0, rng, initiative);
  const sequels = new Map<string, number>();
  const seen = [new Set<string>(), new Set<string>()];
  const resolved = [new Set<string>(), new Set<string>()];
  while (s.phase !== "done" && s.turn <= observationTurns) {
    switch (s.phase) {
      case "pair":
        s = perform(s, s.active, pairChoice(s, policy), 0, rng);
        break;
      case "play": {
        const acts = sides.map(i => playChoice(s, i, policy));
        for (const i of sides) {
          if (cardStats) for (const id of s.players[i].hand) seen[i].add(id);
          const [a, b] = acts[i].picks.map(p => s.players[i].hand[p.index]);
          if (a && cards[a].sequel === b && b) sequels.set(a, (sequels.get(a) ?? 0) + 1);
        }
        for (const i of sides) s = perform(s, i, move(acts[i].picks), 0, rng);
        if (cardStats) for (const step of s.duel?.steps ?? []) {
          if (step.side !== undefined && step.card && !step.cancelled) resolved[step.side].add(step.card);
        }
        break;
      }
      case "discard":
        for (const i of sides) {
          const p = s.players[i];
          const spareCards = Math.max(0, Math.min(p.deck.length, p.deck.length + p.hand.length - 5));
          const deadDraws = p.hand.flatMap((id, n) =>
            p.line.some(f => !f.dead && canUse(heroes[f.id], cards[id])) ? [] : [n]).slice(0, spareCards);
          s = perform(s, i, { kind: "discard", indices: deadDraws }, 0, rng);
        }
    }
  }
  return { winner: s.winner, turn: s.turn, reason: s.reason, sequels, seen, resolved, complete: s.phase === "done" };
}

function numberOption(name: string, fallback: number) {
  const arg = process.argv.find(x => x.startsWith(`--${name}=`));
  const value = arg ? Number(arg.split("=")[1]) : fallback;
  if (!Number.isSafeInteger(value) || value < 1) throw Error(`--${name} attend un entier positif`);
  return value;
}
const games = numberOption("pairs", numberOption("games", 200));
const seed = numberOption("seed", 1729);
const starterGames = numberOption("starter-games", games);
const requestedPolicy = process.argv.find(a => a.startsWith("--policy="))?.split("=")[1];
const policyArg = requestedPolicy === "tempo" || requestedPolicy === "endurance" ? requestedPolicy : undefined;
if (requestedPolicy && !policyArg) throw Error("--policy=tempo ou --policy=endurance");
const decks = process.argv.includes("--starters-only") ? starterDecks :
  [...starterDecks, ...variants, ...(process.argv.includes("--mixed") ? mixed : []),
    ...(process.argv.includes("--signatures") ? newSignatures : [])];
const experiment = process.argv.find(a => a.startsWith("--variant="))?.slice("--variant=".length);
if (experiment && !["skald", "ophir"].includes(experiment)) throw Error("--variant=skald ou --variant=ophir");
const onlyPair = process.argv.find(a => a.startsWith("--match="))?.slice("--match=".length);
if (onlyPair && !decks.some((_, a) => decks.some((_, b) => a < b && onlyPair === `${a}-${b}`))) throw Error("--match attend deux indices croissants");
if (experiment) {
  const i = experiment === "skald" ? 1 : 0;
  const from = experiment === "skald" ? "N05" : "B08", to = experiment === "skald" ? "R18" : "B31";
  const list = [...decks[i].cards], index = list.indexOf(from);
  if (index < 0) throw Error(`Variante indisponible : ${from}`);
  list[index] = to;
  decks[i] = { ...decks[i], cards: list };
}
for (const deck of decks) {
  const name = deck.name;
  if (!validDeck(deck, collection)) throw Error(`Deck de simulation invalide : ${name}`);
}
const totals = decks.map(() => ({ score: 0, games: 0, starters: 0, starterGames: 0, core: 0, coreGames: 0,
  references: 0, referenceGames: 0 }));
const pairs = new Map<string, number>();
const reasons = new Map<string, number>();
let turns = 0, count = 0;
const percent = (score: number, n: number) => `${(100 * score / n).toFixed(1)} %`;
const interval = (xs: number[]) => {
  const mean = xs.reduce((sum, x) => sum + x, 0) / xs.length;
  if (xs.length < 2) return "IC 95 % indisponible (1 paire)";
  const squared = xs.reduce((sum, x) => sum + (x - mean) ** 2, 0);
  const half = 1.96 * Math.sqrt(squared / ((xs.length - 1) * xs.length));
  return `IC 95 % [${percent(Math.max(0, mean - half), 1)} – ${percent(Math.min(1, mean + half), 1)}]`;
};
console.log(`Graine ${seed} · ${starterGames} paires de graines / confrontation starter, ${games} / autre · ${policyArg ?? "tempo et endurance séparés par exécution"} · ${experiment ?? "contrôle"}`);
for (let a = 0; a < decks.length; a++) for (let b = a + 1; b < decks.length; b++) {
  if (onlyPair && onlyPair !== `${a}-${b}`) continue;
  const n = 2 * (b < starterDecks.length ? starterGames : games);
  const rng = random(seed + 101 * a + 1171 * b);
  const usage = [a, b].map(i => new Map([...new Set(decks[i].cards)].map(id =>
    [id, { resolved: samples(), held: samples() }] as const)));
  let won = 0, lost = 0, drawn = 0, unfinished = 0, eliminated = 0, pairTurns = 0, seedForPair = 0;
  let firstScore: number | undefined;
  const pairedScores: number[] = [];
  const endings = new Map<string, number>();
  for (let run = 0; run < n; run++) {
    const seat = (run % 2) as Side;
    if (seat === 0) seedForPair = rng(0x100000000);
    const result = play([decks[a], decks[b]], random(seedForPair), policyArg ?? "tempo", seat);
    if (!result.complete) {
      unfinished++;
      if (!seat) firstScore = undefined;
      continue;
    }
    const score = result.winner === 0 ? 1 : result.winner === 1 ? 0 : .5;
    if (!seat) firstScore = score;
    else if (firstScore !== undefined) pairedScores.push((firstScore + score) / 2);
    if (result.winner === 0) won++;
    else if (result.winner === 1) lost++;
    else drawn++;
    if (cardStats) for (const i of sides) {
      const side = i as Side;
      const score = result.winner === side ? 1 : result.winner === other(side) ? 0 : .5;
      for (const id of result.seen[side]) {
        const entry = usage[i].get(id)!;
        const bucket = result.resolved[side].has(id) ? entry.resolved : entry.held;
        bucket.games++;
        bucket.score += score;
      }
    }
    for (const [id, occurrences] of result.sequels) pairs.set(id, (pairs.get(id) ?? 0) + occurrences);
    const reason = result.reason ?? "Inconnue";
    if (reason.includes("éliminée") || reason.startsWith("Élimination")) eliminated++;
    endings.set(reason, (endings.get(reason) ?? 0) + 1);
    reasons.set(reason, (reasons.get(reason) ?? 0) + 1);
    turns += result.turn;
    pairTurns += result.turn;
    count++;
  }
  const completed = n - unfinished;
  for (const [i, wins] of [[a, won], [b, lost]]) {
    const opponent = i === a ? b : a, score = wins + drawn / 2;
    totals[i].score += score;
    totals[i].games += completed;
    if (opponent < starterDecks.length + variants.length) {
      totals[i].core += score;
      totals[i].coreGames += completed;
    }
    if (i >= starterDecks.length && opponent >= starterDecks.length) {
      totals[i].references += score;
      totals[i].referenceGames += completed;
    }
    if (b < starterDecks.length) {
      totals[i].starters += score;
      totals[i].starterGames += completed;
    }
  }
  const score = pairedScores.length ? percent(pairedScores.reduce((a, b) => a + b, 0), pairedScores.length) : "—";
  const average = completed ? (pairTurns / completed).toFixed(1) : "—";
  console.log(`${decks[a].name} vs ${decks[b].name} : ${score} · ${interval(pairedScores)} · ${pairedScores.length} paires complètes · ${won} V / ${lost} D / ${drawn} N · éliminations ${percent(eliminated, n)} · ${average} tours (parties terminées) · ${unfinished} non terminées après ${observationTurns} tours · ${[...endings].map(([key, value]) => `${key} : ${value}`).join(" / ")}`);
  if (cardStats) for (const i of sides) {
    console.log(`  ${decks[i === 0 ? a : b].name} · carte : résolution si vue ; score résolue / vue sans résolution`);
    for (const [id, { resolved, held }] of usage[i]) {
      const rate = (x: ReturnType<typeof samples>) => x.games ? percent(x.score, x.games) : "—";
      const seen = resolved.games + held.games;
      console.log(`  ${id}: ${seen ? percent(resolved.games, seen) : "—"} ; ${rate(resolved)} (${resolved.games}) / ${rate(held)} (${held.games})`);
    }
  }
}
for (const [i, deck] of decks.entries()) {
  const t = totals[i];
  if (!t.games) continue;
  const core = t.coreGames < t.games ? ` · contre listes de référence : ${percent(t.core, t.coreGames)} (${t.coreGames})` : "";
  const refs = t.referenceGames ? ` · contre toutes les autres références : ${percent(t.references, t.referenceGames)} (${t.referenceGames})` : "";
  console.log(`${deck.name} : ${percent(t.score, t.games)} (${t.games})${t.starterGames ? ` · contre starters : ${percent(t.starters, t.starterGames)} (${t.starterGames})` : ""}${core}${refs}`);
}
for (const faction of ["B", "R", "V"]) {
  const team = totals.filter((_, i) => heroes[decks[i].heroes[0]].faction === faction);
  const n = team.reduce((n, t) => n + t.games, 0);
  if (n) console.log(`${faction} · tous archétypes : ${percent(team.reduce((n, t) => n + t.score, 0), n)}`);
}
console.log(`Diptyques joués : ${[...pairs].map(([id, n]) => `${id} → ${cards[id].sequel} : ${n}`).join(" · ")}`);
console.log(`${count} parties · ${(turns / count).toFixed(1)} tours en moyenne · ${[...reasons].map(([reason, n]) => `${reason} : ${n}`).join(" · ")}`);
