import { canUse, cards, cardTarget, deckLimit, heroes, starterDecks, validDeck, withDeckSignature, type Deck } from "../src/lib/catalog";
import { options, perform, start, type Pick, type Side, type State } from "../src/lib/engine";

const alternate = (name: string, index: number, ids: string[]): Deck => ({
  name, heroes: starterDecks[index].heroes, cards: ids.flatMap(id => Array.from({ length: Math.min(2, deckLimit(id)) }, () => id)),
});
const variants = [
  { ...alternate("Ophir · Garde de l’archive", 0, ["B01", "B11", "B16", "B17", "B18", "B03", "B12", "N04", "N05", "B08", "B15"]), heroes: ["BP4", "BP5", "BP6"] },
  { ...alternate("Skald · Raideurs du fjord", 1, ["R04", "R02", "R09", "R05", "R19", "R20", "R21", "N11", "N14", "N16", "R22"]), heroes: ["RP4", "RP5", "RP6"] },
  { ...alternate("Xibalba · Portée des jaguars", 2, ["V11", "V12", "V13", "V15", "V16", "V17", "V19", "V20", "V21", "N05", "V04"]), heroes: ["VP4", "VP5", "VP6"] },
];
const brothers = alternate("Ophir · Frères de la Tour", 0, ["B01", "B03", "B08", "B13", "B14", "B23", "B18", "B20", "N04", "N09"]);
const mixed = [
  { ...brothers, heroes: ["BP7", "BP8", "BP2"], cards: [...brothers.cards, "B15"] },
  { ...alternate("Skald · Équipage de Runa", 1, ["R01", "R02", "R06", "R13", "R15", "N03", "N04", "N05", "N07", "N08"]), heroes: ["RP1", "RP5", "RP3"] },
  { ...alternate("Xibalba · Veilleurs du seuil", 2, ["V03", "V04", "V05", "V06", "V13", "V15", "V16", "N01", "N04", "N05"]), heroes: ["VP4", "VP5", "VP3"] },
];
function natureSignature(name: string, hero: string, signature: string): Deck {
  const deck = starterDecks[2];
  const replacements = { V26: signature, V05: "V23", N05: "N17" };
  return {
    ...deck, name, heroes: [hero, "VP3", "VP1"],
    cards: deck.cards.map((id, i) => deck.cards[i + 1] !== id && Object.hasOwn(replacements, id) ? replacements[id as keyof typeof replacements] : id),
  };
}
const newSignatures = [
  { ...mixed[0], name: "Ophir · Rien à signaler", cards: mixed[0].cards.map(id => id === "B23" ? "B24" : id) },
  natureSignature("Xibalba · Les Dormeurs", "VP7", "V24"),
  natureSignature("Xibalba · La Sève", "VP8", "V25"),
];
const collection = Object.fromEntries(Object.keys({ ...heroes, ...cards }).map(id => [id, deckLimit(id)]));
const sides = [0, 1] as const;
const other = (i: Side): Side => i === 0 ? 1 : 0;
type Policy = "tempo" | "endurance";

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

function roughStats(f: Fighter) {
  const h = heroes[f.id];
  let attack = (h.amin + h.amax) / 2, def = h.def, spirit = h.spi;
  for (const { id, active } of Object.values(f.attached)) if (active) {
    const gear = cards[id].gear;
    attack += gear?.attack ?? ({ R01: 2, R03: 1, R09: 1 } as Record<string, number>)[id] ?? 0;
    def += gear?.defense ?? ({ B12: 1, R02: 1, R03: 1, V01: 1 } as Record<string, number>)[id] ?? 0;
    spirit += gear?.spirit ?? ({ B06: 1, R06: 1, R12: 2, V02: 1 } as Record<string, number>)[id] ?? 0;
  }
  return { attack, def, spirit };
}

function pairChoice(s: State, policy: Policy) {
  const own = s.players[s.active], enemy = s.players[other(s.active)];
  let best = -Infinity, choice = { kind: "pair", own: 0, enemy: 0 };
  own.line.forEach((f, a) => enemy.line.forEach((g, b) => {
    if (f.dead || f.tilted || g.dead || g.tilted) return;
    const x = roughStats(f), y = roughStats(g), h = heroes[f.id], foe = heroes[g.id];
    const legal = own.hand.filter(id => canUse(h, cards[id]) && (id !== "N05" || Object.keys(g.attached).length));
    const spells = legal.filter(id => cards[id].type === "Sortilège");
    const pressure = Math.max(0, x.attack - y.def, (spells.length > 1 ? 7 : spells.length ? 5 : 0) - y.spirit);
    const danger = Math.max(0, y.attack - x.def);
    const order = (h.orderTurns.includes(s.turn) ? .55 : 0) - (foe.orderTurns.includes(s.turn) ? .35 : 0);
    const value = Math.min(g.hp, pressure) - (policy === "endurance" ? 1.1 : .8) * Math.min(f.hp, danger) +
      (pressure + 2 >= g.hp ? 2.6 : 0) - (danger + 2 >= f.hp ? 2.3 : 0) +
      Math.min(2.5, legal.length * .48) + order + .04 * (f.hp - g.hp);
    if (value > best) { best = value; choice = { kind: "pair", own: a, enemy: b }; }
  }));
  return choice;
}

function viewForRollout(s: State, side: Side): State {
  const publicPlayer = (i: Side) => ({ ...s.players[i], deck: [], hand: i === side ? s.players[i].hand : [] });
  return { ...s, players: [publicPlayer(0), publicPlayer(1)], log: [], duel: undefined, committed: [null, null] };
}

function playChoice(s: State, side: Side, policy: Policy) {
  const mine = s.players[side], foe = other(side), publicState = viewForRollout(s, side);
  const first = options(publicState, side);
  const move = (picks: Pick[]) => ({ kind: "play", picks });
  const plans = [[], ...first.flatMap(a => [[a], ...options(publicState, side, a).map(b => [a, b])])];
  const remaining = mine.deck.length + mine.hand.length;
  const hp = (state: State, i: Side) => state.players[i].line.reduce((n, x) => n + Math.max(0, x.hp), 0);
  const alive = (state: State, i: Side) => state.players[i].line.filter(f => !f.dead).length;
  const gearWorth = (state: State, i: Side) => state.players[i].line.reduce((n, f) => n + Object.keys(f.attached).length * Math.min(f.hp / 7, 1.4), 0);
  let best = -Infinity, choice: Pick[] = [];
  for (const picks of plans) {
    const half = perform(publicState, side, move(picks), 0, median);
    const after = perform(half, foe, move([]), 0, median);
    const cost = (policy === "endurance" ? 1.5 : .85) + (remaining <= 7 ? .75 : 0);
    const outcome = after.reason === "Ligne adverse éliminée" ? (after.winner === side ? 15 : -15) : 0;
    const result = hp(after, side) - hp(after, foe) + 3.2 * (alive(after, side) - alive(after, foe)) +
      1.5 * (gearWorth(after, side) - gearWorth(after, foe)) + outcome - picks.length * cost;
    const readiness = picks.length === 0 && first.length === 0 ? 0 : picks.reduce((n, pick) =>
      n + (cardTarget(mine.hand[pick.index]) === "attachment" ? .025 : 0), 0);
    if (result + readiness > best) { best = result + readiness; choice = picks; }
  }
  return move(choice);
}

function play(decks: [Deck, Deck], rng: ReturnType<typeof random>, policy: Policy) {
  let s = start(decks, 0, rng);
  const sequels = new Map<string, number>();
  while (s.phase !== "done") {
    switch (s.phase) {
      case "pair":
        s = perform(s, s.active, pairChoice(s, policy), 0, rng);
        break;
      case "play": {
        const acts = sides.map(i => playChoice(s, i, policy));
        for (const i of sides) {
          const [a, b] = acts[i].picks.map(p => s.players[i].hand[p.index]);
          if (a && cards[a].sequel === b && b) sequels.set(a, (sequels.get(a) ?? 0) + 1);
        }
        for (const i of sides) s = perform(s, i, acts[i], 0, rng);
        break;
      }
      case "discard":
        for (const i of sides) {
          const p = s.players[i];
          const deadDraws = p.deck.length > 3 ? p.hand.flatMap((id, n) =>
            p.line.some(f => !f.dead && canUse(heroes[f.id], cards[id])) ? [] : [n]) : [];
          s = perform(s, i, { kind: "discard", indices: deadDraws }, 0, rng);
        }
    }
  }
  return { winner: s.winner, turn: s.turn, reason: s.reason, sequels };
}

function numberOption(name: string, fallback: number) {
  const arg = process.argv.find(x => x.startsWith(`--${name}=`));
  const value = arg ? Number(arg.split("=")[1]) : fallback;
  if (!Number.isSafeInteger(value) || value < 1) throw Error(`--${name} attend un entier positif`);
  return value;
}
const games = numberOption("games", 200);
const seed = numberOption("seed", 1729);
const starterGames = numberOption("starter-games", games);
const requestedPolicy = process.argv.find(a => a.startsWith("--policy="))?.split("=")[1];
const policyArg = requestedPolicy === "tempo" || requestedPolicy === "endurance" ? requestedPolicy : undefined;
if (requestedPolicy && !policyArg) throw Error("--policy=tempo ou --policy=endurance");
const decks = process.argv.includes("--starters-only") ? starterDecks :
  [...starterDecks, ...variants, ...(process.argv.includes("--mixed") ? mixed : []),
    ...(process.argv.includes("--signatures") ? newSignatures : [])].map(withDeckSignature);
for (const deck of decks) {
  const name = deck.name;
  if (!validDeck(deck, collection)) throw Error(`Deck de simulation invalide : ${name}`);
}
const totals = decks.map(() => ({ score: 0, games: 0, starters: 0, starterGames: 0, core: 0, coreGames: 0 }));
const pairs = new Map<string, number>();
const reasons = new Map<string, number>();
let turns = 0, count = 0;
const percent = (score: number, n: number) => `${(100 * score / n).toFixed(1)} %`;
console.log(`Graine ${seed} · ${starterGames} parties / paire de starters, ${games} / autre paire · ${policyArg ?? "tempo et endurance alternés"}`);
for (let a = 0; a < decks.length; a++) for (let b = a + 1; b < decks.length; b++) {
  const n = b < starterDecks.length ? starterGames : games;
  const rng = random(seed + 101 * a + 1171 * b);
  let won = 0, lost = 0, drawn = 0;
  for (let run = 0; run < n; run++) {
    const seat = (run % 2) as Side;
    const policy: Policy = policyArg ?? (run % 4 < 2 ? "tempo" : "endurance");
    const result = play(seat === 0 ? [decks[a], decks[b]] : [decks[b], decks[a]], rng, policy);
    if (result.winner === seat) won++;
    else if (result.winner === other(seat)) lost++;
    else drawn++;
    for (const [id, occurrences] of result.sequels) pairs.set(id, (pairs.get(id) ?? 0) + occurrences);
    const reason = result.reason ?? "Inconnue";
    reasons.set(reason, (reasons.get(reason) ?? 0) + 1);
    turns += result.turn;
    count++;
  }
  for (const [i, wins] of [[a, won], [b, lost]]) {
    totals[i].score += wins + drawn / 2;
    totals[i].games += n;
    if ((i === a ? b : a) < starterDecks.length + variants.length) {
      totals[i].core += wins + drawn / 2;
      totals[i].coreGames += n;
    }
    if (b < starterDecks.length) {
      totals[i].starters += wins + drawn / 2;
      totals[i].starterGames += n;
    }
  }
  console.log(`${decks[a].name} vs ${decks[b].name} : ${percent(won + drawn / 2, n)} · ${won} V / ${lost} D / ${drawn} N`);
}
for (const [i, deck] of decks.entries()) {
  const t = totals[i];
  const core = t.coreGames < t.games ? ` · contre listes de référence : ${percent(t.core, t.coreGames)} (${t.coreGames})` : "";
  console.log(`${deck.name} : ${percent(t.score, t.games)} (${t.games})${t.starterGames ? ` · contre starters : ${percent(t.starters, t.starterGames)} (${t.starterGames})` : ""}${core}`);
}
for (const faction of ["B", "R", "V"]) {
  const team = totals.filter((_, i) => heroes[decks[i].heroes[0]].faction === faction);
  console.log(`${faction} · tous archétypes : ${percent(team.reduce((n, t) => n + t.score, 0), team.reduce((n, t) => n + t.games, 0))}`);
}
console.log(`Diptyques joués : ${[...pairs].map(([id, n]) => `${id} → ${cards[id].sequel} : ${n}`).join(" · ")}`);
console.log(`${count} parties · ${(turns / count).toFixed(1)} tours en moyenne · ${[...reasons].map(([reason, n]) => `${reason} : ${n}`).join(" · ")}`);
