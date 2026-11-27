import assert from "node:assert/strict";
import { test } from "node:test";
import { baseCollection, cards, drawBooster, heroes, starterDecks, validDeck } from "../src/lib/catalog";
import { advanceExpired, options, perform, playerView, start } from "../src/lib/engine";

const min = () => 0;
const state = () => start([starterDecks[0], starterDecks[1]], 0, min);

test("le catalogue et les trois starters sont complets, compatibles et possédés", () => {
  assert.equal(Object.keys(heroes).length, 18);
  assert.equal(Object.keys(cards).length, 42);
  assert.equal(Object.keys(baseCollection).length, 39);
  assert.ok(starterDecks.every(d => validDeck(d, baseCollection)));
  const unlocked = { ...starterDecks[0], heroes: ["BP1", "BP2", "BP4"] };
  assert.equal(validDeck(unlocked, baseCollection), false);
  assert.equal(validDeck(unlocked, { ...baseCollection, BP4: 1 }), true);
  assert.equal(validDeck({ ...starterDecks[0], cards: Array(20).fill("B01") }, baseCollection), false);
  assert.equal(validDeck({ ...starterDecks[0], heroes: ["RP1", "BP2", "BP3"] }, baseCollection), false);
});

test("un booster ne donne qu’un ID, par catégorie fixe et sans doublon ultra prématuré", () => {
  for (const [roll, rarity] of [[0, "common"], [7949, "common"], [7950, "rare"], [9949, "rare"], [9950, "ultra"], [9999, "ultra"]] as const) {
    const id = drawBooster(baseCollection, n => n === 10000 ? roll : 0);
    assert.equal((heroes[id] ?? cards[id]).rarity, rarity);
  }
  const seen = { ...baseCollection };
  for (let i = 0; i < 9; i++) {
    const id = drawBooster(seen, n => n === 10000 ? 9950 : 0);
    assert.equal(seen[id], undefined);
    seen[id] = 1;
  }
  assert.ok(seen[drawBooster(seen, n => n === 10000 ? 9950 : 0)]);
});

test("la résolution en N applique la protection après le premier sort et le Mage ne frappe pas", () => {
  const s = state();
  s.turn = 2;
  s.players[0].hand = ["B01", "B03", "B07"];
  s.players[1].hand = ["N03"];
  const paired = perform(s, 0, { kind: "pair", own: 0, enemy: 0 }, 1, min);
  assert.deepEqual(options(paired, 0, { index: 0 }), [{ index: 1 }]);
  assert.throws(() => perform(paired, 0, { kind: "play", picks: [{ index: 0 }, { index: 2 }] }, 2, min));
  const half = perform(paired, 0, { kind: "play", picks: [{ index: 0 }, { index: 1 }] }, 2, min);
  const secret = playerView(half, 1);
  assert.deepEqual(secret.hand, ["N03"]);
  assert.ok(!JSON.stringify(secret).includes("B01"));
  assert.equal(secret.duel, undefined);
  const end = perform(half, 1, { kind: "play", picks: [{ index: 0 }] }, 3, min);
  const duel = playerView(end, 0).duel;
  assert.deepEqual(duel, playerView(end, 1).duel);
  assert.deepEqual(duel?.steps.flatMap(step => step.card ? [step.card] : []), ["B01", "N03", "B03"]);
  assert.deepEqual(duel?.steps[0].impacts, [{ side: 1, hero: "RP1", delta: -4 }]);
  assert.equal(end.players[0].line[0].hp, 10);
  assert.equal(end.players[1].line[0].hp, 10);
  assert.deepEqual(end.log.slice(2, 6), ["Ilyr joue Sceau vif.", "Hald subit 4 dégât(s).", "Hald joue Sang-froid.", "Ilyr joue Encre froide."]);
  assert.equal(end.phase, "discard");
  const next = perform(perform(end, 0, { kind: "discard", indices: [] }, 4, min), 1, { kind: "discard", indices: [] }, 5, min);
  assert.equal(next.active, 1);
  assert.equal(next.turn, 3);
  assert.equal(playerView(next, 0).duel, undefined);
  assert.throws(() => perform(next, 1, { kind: "pair", own: 0, enemy: 0 }, 6, min));
});

test("une arme ouvre une Action, mais son bonus attend la fin du combat", () => {
  const s = state();
  s.active = 1;
  s.players[1].hand = ["R01", "N01"];
  const p = perform(s, 1, { kind: "pair", own: 0, enemy: 0 }, 1, min);
  const both = perform(perform(p, 1, { kind: "play", picks: [{ index: 0 }, { index: 1 }] }, 2, min), 0, { kind: "play", picks: [] }, 3, min);
  assert.equal(both.players[0].line[0].hp, 6);
  assert.equal(both.players[1].line[0].attached.Arme?.active, true);
});

test("un soin peut éviter la mort, la fatigue attend la clôture et les délais font forfait", () => {
  const s = state();
  s.players[0].line[0].hp = 1;
  s.players[0].hand = ["N04"];
  s.players[0].tired = true;
  const p = perform(s, 0, { kind: "pair", own: 0, enemy: 1 }, 1, min);
  const end = perform(perform(p, 0, { kind: "play", picks: [{ index: 0 }] }, 2, min), 1, { kind: "play", picks: [] }, 3, min);
  assert.equal(end.players[0].line[0].hp, 2);
  assert.equal(end.players[0].score, 2);
  assert.equal(end.winner, 1);
  assert.equal(end.reason, "Pioche épuisée");
  const expired = advanceExpired(state(), 110_000, min);
  assert.equal(expired.winner, 1);
  assert.match(expired.reason!, /Forfait/);
});
