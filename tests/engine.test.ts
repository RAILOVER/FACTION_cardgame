import assert from "node:assert/strict";
import { test } from "node:test";
import artBriefs from "../docs/art_briefs.json";
import { baseCollection, canUse, cards, drawBooster, heroes, starterDecks, validDeck, withBaseCollection, withDeckSignature } from "../src/lib/catalog";
import { advanceExpired, options, perform, playerView, start } from "../src/lib/engine";

const min = () => 0;
const state = () => start([starterDecks[0], starterDecks[1]], 0, min);

test("le catalogue et les trois starters sont complets, compatibles et possédés", () => {
  assert.equal(Object.keys(heroes).length, 22);
  assert.equal(Object.keys(cards).length, 106);
  assert.equal(Object.keys(baseCollection).length, 76);
  assert.ok(starterDecks.every(d => validDeck(d, baseCollection)));
  const unlocked = { ...starterDecks[0], heroes: ["BP1", "BP2", "BP4"] };
  assert.equal(validDeck(unlocked, baseCollection), false);
  assert.equal(validDeck(unlocked, { ...baseCollection, BP4: 1 }), true);
  assert.equal(validDeck({ ...starterDecks[0], cards: Array(20).fill("B01") }, baseCollection), false);
  assert.equal(validDeck({ ...starterDecks[0], heroes: ["RP1", "BP2", "BP3"] }, baseCollection), false);
});

test("chaque carte a un brief de production cadré et un casting issu du catalogue", () => {
  const catalog = { ...heroes, ...cards };
  const byId = new Map(artBriefs.cards.map(brief => [brief.id, brief]));
  assert.equal(byId.size, artBriefs.cards.length);
  assert.deepEqual([...byId.keys()].sort(), Object.keys(catalog).sort());
  assert.deepEqual(Object.keys(artBriefs.character_designs).sort(), Object.keys(heroes).sort());
  for (const brief of artBriefs.cards) {
    const hero = Object.hasOwn(heroes, brief.id);
    assert.equal(brief.name, catalog[brief.id].name);
    assert.equal(brief.type, hero ? "hero" : cards[brief.id].type);
    assert.equal(brief.orientation, hero ? "portrait" : "landscape");
    assert.equal(brief.size, hero ? "1024x1536" : "1536x1024");
    assert.ok(["drôle", "stylé", "sérieux"].includes(brief.tone));
    assert.ok(brief.brief.trim() && brief.brief_fr.trim() && brief.safe_zone.trim());
    assert.ok(Object.hasOwn(artBriefs.lore, brief.lore));
    assert.ok(brief.cast.length && brief.cast.every(id => Object.hasOwn(heroes, id)));
    if (brief.pair) assert.equal(byId.get(brief.pair)?.pair, brief.id);
  }
  assert.deepEqual(byId.get("B23")?.cast, ["BP7", "BP8"]);
  for (const [id, cast] of Object.entries({ N02: ["RP1", "BP2"], N09: ["BP3", "RP6", "VP2"],
    N11: ["BP2", "RP5"], R02: ["RP5"], R16: ["RP1"], V05: ["VP3", "RP3"] })) {
    assert.deepEqual(byId.get(id)?.cast, cast);
  }
  assert.equal(byId.get("B23")?.tone, "drôle");
});

test("le nouveau socle est acquis sans écraser les boosters ni les exemplaires existants", () => {
  const old = { BP1: 1, N01: 5, B09: 2 };
  const collection = withBaseCollection(old);
  assert.equal(collection.N01, 5);
  assert.equal(collection.B09, 2);
  assert.equal(collection.B14, 3);
  assert.equal(collection.R22, undefined);
  assert.deepEqual(old, { BP1: 1, N01: 5, B09: 2 });
  assert.ok(starterDecks.every(deck => validDeck(deck, collection)));
});

test("un booster ne donne qu’un ID, par catégorie fixe et sans doublon ultra prématuré", () => {
  for (const [roll, rarity] of [[0, "common"], [7899, "common"], [7900, "rare"], [9899, "rare"], [9900, "ultra"], [9999, "ultra"]] as const) {
    const id = drawBooster(baseCollection, n => n === 10000 ? roll : 0);
    assert.equal((heroes[id] ?? cards[id]).rarity, rarity);
  }
  const seen = { ...baseCollection };
  const unlocks = new Set<string>();
  for (let i = 0; i < 13; i++) {
    const id = drawBooster(seen, n => n === 10000 ? 9900 : 0);
    assert.equal(seen[id], undefined);
    seen[id] = 1;
    unlocks.add(id);
  }
  assert.deepEqual(unlocks, new Set(Object.keys(heroes).filter(id => heroes[id].rarity === "ultra")));
  assert.ok(seen[drawBooster(seen, n => n === 10000 ? 9900 : 0)]);
});

test("les restrictions d’une carte neutre s’appliquent au même héros, en deck et en duel", () => {
  assert.ok(starterDecks.every(d => d.heroes.some(id => canUse(heroes[id], cards.R10))));
  assert.ok(Object.values(cards).every(card => Object.values(heroes).some(hero => canUse(hero, card))));
  assert.equal(canUse(heroes.BP2, cards.V10), false);
  assert.equal(canUse(heroes.BP3, cards.V10), true);
  assert.equal(canUse(heroes.VP3, cards.V10), true);
  assert.equal(canUse(heroes.RP3, cards.V10), false);
  assert.equal(canUse({ ...heroes.VP3, classes: ["Prêtre"] }, cards.V10), false);
  assert.equal(canUse(heroes.RP3, cards.B09), true);
  assert.equal(canUse(heroes.RP3, cards.B01), false);

  const withLichen = (index: number) => ({
    ...starterDecks[index], cards: ["V10", ...starterDecks[index].cards.slice(1)],
  });
  const owned = { ...baseCollection, V10: 1 };
  assert.equal(validDeck(withLichen(0), owned), true);
  assert.equal(validDeck(withLichen(1), owned), false);
  assert.equal(validDeck(withLichen(2), owned), true);

  const s = start([withLichen(0), starterDecks[1]], 0, min);
  s.players[0].hand = ["V10"];
  const miren = perform(s, 0, { kind: "pair", own: 1, enemy: 0 }, 1, min);
  assert.deepEqual(options(miren, 0), []);
  assert.throws(() => perform(miren, 0, { kind: "play", picks: [{ index: 0 }] }, 2, min));
  const oris = perform(s, 0, { kind: "pair", own: 2, enemy: 0 }, 1, min);
  assert.deepEqual(options(oris, 0), [{ index: 0 }]);
});

test("un Mage–Prêtre peut enchaîner les deux familles et conserve sa frappe après une Théurgie", () => {
  const s = start([starterDecks[2], starterDecks[1]], 0, min);
  s.players[0].line[2].id = "VP6";
  s.players[0].hand = ["V04", "V09", "V05", "V06"];
  const p = perform(s, 0, { kind: "pair", own: 2, enemy: 0 }, 1, min);
  assert.deepEqual(options(p, 0, { index: 0 }), [{ index: 1 }]);
  assert.deepEqual(options(p, 0, { index: 2 }), [{ index: 3 }]);
  const half = perform(p, 0, { kind: "play", picks: [{ index: 0 }, { index: 1 }] }, 2, min);
  const end = perform(half, 1, { kind: "play", picks: [] }, 3, min);
  assert.ok(playerView(end, 0).duel?.steps.some(step => step.label === "Ek · Frappe"));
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
  assert.equal(duel?.opening?.[1].hp, heroes.RP1.hp);
  assert.deepEqual(duel?.steps[1].statChanges, [{ side: 1, hero: "RP1", stat: "spi", delta: 2 }]);
  assert.deepEqual(duel?.steps[2].statChanges, [
    { side: 1, hero: "RP1", stat: "amin", delta: -1 },
    { side: 1, hero: "RP1", stat: "amax", delta: -1 },
  ]);
  assert.equal(end.players[0].line[0].hp, heroes.BP1.hp - (heroes.RP1.amin - 1 - heroes.BP1.def));
  assert.equal(end.players[1].line[0].hp, heroes.RP1.hp - 4);
  assert.deepEqual(end.log.slice(2, 6), ["Ilyr joue Sceau vif.", "Hald subit 4 dégât(s).", "Hald joue Sang-froid.", "Ilyr joue Encre froide."]);
  assert.equal(end.phase, "discard");
  const summary = playerView(perform(end, 1, { kind: "resign" }, 4, min), 0).summary;
  const returnedDamage = heroes.RP1.amin - 1 - heroes.BP1.def;
  assert.deepEqual(summary, { perfect: true, turns: 2, players: [
    { damageDealt: 4, damageTaken: returnedDamage, cardsPlayed: 2, remaining: 3, swords: 10 },
    { damageDealt: returnedDamage, damageTaken: 4, cardsPlayed: 1, remaining: 3, swords: 0 },
  ] });
  const wounded = structuredClone(end);
  Object.assign(wounded.players[0].line[1], { hp: 0, dead: true });
  const nonPerfect = playerView(perform(wounded, 1, { kind: "resign" }, 4, min), 0).summary;
  assert.equal(nonPerfect?.perfect, false);
  assert.equal(nonPerfect?.players[0].swords, 5);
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
  assert.equal(both.players[0].line[0].hp, heroes.BP1.hp - (heroes.RP1.amin + 3 - heroes.BP1.def));
  assert.equal(both.players[1].line[0].attached.Arme?.active, true);
});

test("un diptyque n’ouvre que sa suite ; le bonus magique ne subit qu’une réduction", () => {
  assert.equal(cards.B13.name, "Il ne faut pas juger un livre…");
  assert.equal(cards.B14.name, "…à sa couverture");
  assert.ok(cards.B13.text.includes(cards.B14.name));
  assert.ok(cards.B14.text.includes(cards.B13.name));
  const s = state();
  s.players[0].hand = ["B13", "B14", "B01"];
  s.players[1].hand = ["N03"];
  const p = perform(s, 0, { kind: "pair", own: 0, enemy: 0 }, 1, min);
  assert.deepEqual(options(p, 0, { index: 0 }), [{ index: 1 }]);
  const resolve = (picks: { index: number }[]) => perform(perform(p, 0, { kind: "play", picks }, 2, min), 1, { kind: "play", picks: [{ index: 0 }] }, 3, min);
  const impact = (end: ReturnType<typeof state>) => end.duel?.steps.find(x => x.card === "B14")?.impacts[0].delta;
  assert.equal(impact(resolve([{ index: 1 }])), -3);
  assert.equal(impact(resolve([{ index: 0 }, { index: 1 }])), -3);
  assert.equal(impact(resolve([{ index: 2 }, { index: 1 }])), -1);
});

test("la tempête demande son préfixe, ce combat, et une frappe qui blesse", () => {
  assert.equal(cards.N08.name, "…récolte la tempête");
  assert.ok(cards.N07.text.includes(cards.N08.name));
  const s = state();
  s.players[1].hand = ["N07", "N08"];
  const p = perform(s, 0, { kind: "pair", own: 0, enemy: 0 }, 1, min);
  const resolve = (picks: { index: number }[]) => perform(perform(p, 1, { kind: "play", picks }, 2, min), 0, { kind: "play", picks: [] }, 3, min);
  const closing = (end: ReturnType<typeof state>) => end.duel?.steps.at(-1)?.impacts;
  assert.deepEqual(closing(resolve([{ index: 1 }])), []);
  assert.deepEqual(closing(resolve([{ index: 0 }, { index: 1 }])), [{ side: 0, hero: "BP1", delta: -3 }]);
  s.players[0].hand = ["N02"];
  s.players[1].line[0].id = "RP2";
  s.active = 1;
  s.turn = 3;
  const blocked = perform(s, 1, { kind: "pair", own: 0, enemy: 2 }, 1, min);
  const half = perform(blocked, 0, { kind: "play", picks: [{ index: 0 }] }, 2, min);
  const end = perform(half, 1, { kind: "play", picks: [{ index: 0 }, { index: 1 }] }, 3, min);
  assert.deepEqual(closing(end), []);
});

test("une Offrande n’accorde pas de score adverse et reste visible à la résolution", () => {
  const s = start([starterDecks[2], starterDecks[1]], 0, min);
  s.players[0].hand = ["V17", "V16"];
  s.players[0].line[0].hp = 5;
  const p = perform(s, 0, { kind: "pair", own: 1, enemy: 0 }, 1, min);
  assert.deepEqual(options(p, 0, { index: 0 }), [{ index: 1, target: 0 }, { index: 1, target: 2 }]);
  const half = perform(p, 0, { kind: "play", picks: [{ index: 0 }, { index: 1, target: 0 }] }, 2, min);
  const end = perform(half, 1, { kind: "play", picks: [] }, 3, min);
  assert.deepEqual(end.duel?.steps.find(step => step.card === "V17")?.impacts, [
    { side: 0, hero: "VP2", delta: -2 }, { side: 1, hero: "RP1", delta: -3 },
  ]);
  assert.equal(end.players[0].line[0].hp, 7);
  assert.equal(end.players[1].score, heroes.RP1.amin + 1 - heroes.VP2.def);
});

test("le Paragraphe clos révèle la pioche au seul joueur, avant sa défausse", () => {
  const s = state();
  s.active = 1;
  s.players[0].hand = ["B16", "B17"];
  s.players[0].deck = ["B18", "B19"];
  const p = perform(s, 1, { kind: "pair", own: 0, enemy: 0 }, 1, min);
  const locked = perform(p, 0, { kind: "play", picks: [{ index: 0 }] }, 2, min);
  const end = perform(locked, 1, { kind: "play", picks: [] }, 3, min);
  assert.deepEqual(playerView(end, 0).hand, ["B17", "B19"]);
  assert.equal(playerView(end, 1).players[0].handCount, 2);
  assert.ok(!JSON.stringify(playerView(end, 1)).includes("B19"));
  assert.equal(end.players[0].deck.length, 1);
});

test("un soin peut éviter la mort, la fatigue attend la clôture et les délais font forfait", () => {
  const s = state();
  s.players[0].line[0].hp = 1;
  s.players[0].hand = ["N04"];
  s.players[0].tired = true;
  const p = perform(s, 0, { kind: "pair", own: 0, enemy: 1 }, 1, min);
  const end = perform(perform(p, 0, { kind: "play", picks: [{ index: 0 }] }, 2, min), 1, { kind: "play", picks: [] }, 3, min);
  assert.equal(end.players[0].line[0].hp, 2);
  assert.equal(end.players[0].score, 2 + Math.max(0, heroes.BP1.amin - heroes.RP2.def));
  assert.equal(end.winner, 1);
  assert.equal(end.reason, "Pioche épuisée");
  const expired = advanceExpired(state(), 110_000, min);
  assert.equal(expired.winner, 1);
  assert.match(expired.reason!, /Forfait/);
});

test("Brutal Mog se débloque avec Chadus, renforce sa frappe et ne s’enchaîne pas", () => {
  assert.equal(baseCollection.B23, undefined);
  const otherCommons = Object.fromEntries(Object.keys(cards)
    .filter(id => id !== "B23" && cards[id].rarity === "common")
    .map(id => [id, 3]));
  assert.notEqual(drawBooster(otherCommons, min), "B23");
  assert.equal(withBaseCollection({ BP8: 1 }).B23, 1);
  assert.equal(withBaseCollection({ B23: 3 }).B23, undefined);
  const resolve = (picks: { index: number }[]) => {
    const s = start([{ ...starterDecks[0], heroes: ["BP8", "BP1", "BP2"] }, starterDecks[1]], 0, min);
    s.turn = 2;
    s.players[0].hand = ["B23", "B01"];
    const pair = perform(s, 0, { kind: "pair", own: 0, enemy: 0 }, 1, min);
    assert.deepEqual(options(pair, 0, { index: 0 }), []);
    return perform(perform(pair, 0, { kind: "play", picks }, 2, min), 1, { kind: "play", picks: [] }, 3, min);
  };
  const hp = (picks: { index: number }[]) => resolve(picks).players[1].line[0].hp;
  assert.equal(hp([]) - hp([{ index: 0 }]), 3);
  assert.equal(canUse(heroes.BP7, cards.B23), false);
});

test("chaque héros a une signature, unique et obligatoire dans le deck", () => {
  const signatures = Object.entries(cards).filter(([, card]) => card.signature);
  assert.equal(signatures.length, Object.keys(heroes).length);
  assert.deepEqual(signatures.map(([, card]) => card.signature).sort(), Object.keys(heroes).sort());
  for (const [, card] of signatures) {
    assert.deepEqual(Object.keys(heroes).filter(id => canUse(heroes[id], card)), [card.signature]);
  }
  const deck = starterDecks[0];
  const noSignature = { ...deck, cards: deck.cards.map(id => id === "B25" ? "N09" : id) };
  assert.equal(validDeck(noSignature, baseCollection), false);
  assert.equal(validDeck(withDeckSignature(noSignature), baseCollection), true);
  assert.equal(validDeck({ ...deck, cards: ["B26", ...deck.cards.slice(1)] }, baseCollection), false);
  assert.equal(validDeck({ ...deck, cards: ["B25", ...deck.cards.slice(1)] }, baseCollection), false);
});

const oneCardDuel = (own: string, ownCard: string, foe: string, foeCard?: string, foeHP?: number) => {
  const s = state();
  s.players[0].line[0] = { ...s.players[0].line[0], id: own, hp: heroes[own].hp - 4 };
  s.players[1].line[0] = { ...s.players[1].line[0], id: foe, hp: foeHP ?? heroes[foe].hp };
  s.players[0].hand = [ownCard];
  s.players[1].hand = foeCard ? [foeCard] : [];
  const pair = perform(s, 0, { kind: "pair", own: 0, enemy: 0 }, 1, min);
  const locked = perform(pair, 0, { kind: "play", picks: [{ index: 0 }] }, 2, min);
  return perform(locked, 1, { kind: "play", picks: foeCard ? [{ index: 0 }] : [] }, 3, min);
};

test("Nothing ever happens annule la carte adverse, pas celle de Chudus", () => {
  const s = oneCardDuel("BP7", "B24", "RP1", "R01");
  assert.equal(s.duel?.steps.find(step => step.card === "R01")?.cancelled, true);
  assert.equal(s.duel?.steps.find(step => step.card === "B24")?.cancelled, undefined);
  assert.equal(s.players[1].line[0].attached.Arme, undefined);
});

test("Headshot utilise les PV à l’ouverture et Le jus soigne après la frappe", () => {
  const attack = (hp: number) => oneCardDuel("RP2", "R23", "RP3", undefined, hp).duel?.steps
    .find(step => step.side === 0 && step.label.endsWith("Frappe"))?.impacts[0]?.delta;
  assert.equal(attack(5), -4);
  assert.equal(attack(4), -7);
  const juice = oneCardDuel("VP8", "V25", "RP3");
  const impacts = juice.duel!.steps.flatMap(step => step.impacts);
  assert.ok(impacts.some(x => x.hero === "VP8" && x.delta === 4));
  assert.ok(impacts.some(x => x.hero === "RP3" && x.delta === -4));
});

test("Le cousin bloque cartes et frappe au prochain tour", () => {
  let s = oneCardDuel("VP7", "V24", "RP3");
  assert.equal(s.players[1].line[0].sleepTurn, 2);
  s = perform(perform(s, 0, { kind: "discard", indices: [] }, 4, min), 1, { kind: "discard", indices: [] }, 5, min);
  s.players[1].line[0].tilted = false;
  s.players[1].hand = ["N02"];
  const pair = perform(s, 1, { kind: "pair", own: 0, enemy: 1 }, 6, min);
  assert.deepEqual(options(pair, 1), []);
  const resolved = perform(perform(pair, 0, { kind: "play", picks: [] }, 7, min), 1, { kind: "play", picks: [] }, 8, min);
  assert.deepEqual(resolved.duel?.steps.find(step => step.label === "Yrsa · Endormi")?.impacts, []);
});

test("Bone smashing ajoute un choc direct et LA FRESQUE soigne la ligne", () => {
  const bones = oneCardDuel("RP2", "N17", "BP7");
  const strike = bones.duel!.steps.find(step => step.side === 0 && step.label.endsWith("Frappe"));
  assert.deepEqual(strike?.impacts.map(x => x.delta), [-4]);
  assert.ok(bones.duel!.steps.some(step => step.label === "Fin du duel" && step.impacts.some(x => x.hero === "BP7" && x.delta === -1)));
  const fresco = oneCardDuel("VP2", "V23", "RP3");
  assert.ok(fresco.duel!.steps.some(step => step.impacts.some(x => x.hero === "VP2" && x.delta === 1)));
});

test("les frères d’Ophir sont exclusifs aux boosters et se renforcent tant qu’ils sont vivants", () => {
  const brothers = withDeckSignature({ ...starterDecks[0], heroes: ["BP7", "BP8", "BP2"] });
  assert.equal(validDeck(brothers, baseCollection), false);
  assert.equal(validDeck(brothers, withBaseCollection({ BP7: 1, BP8: 1 })), true);
  const duel = (own: number, picks: { index: number }[], supported: boolean) => {
    const s = start([brothers, starterDecks[1]], 0, min);
    s.players[0].line[1 - own].dead = !supported;
    s.players[0].line[1 - own].tilted = true;
    s.players[0].hand = ["B01", "B03"];
    s.players[0].deck = ["B08"];
    const pair = perform(s, 0, { kind: "pair", own, enemy: 0 }, 1, min);
    return perform(perform(pair, 0, { kind: "play", picks }, 2, min), 1, { kind: "play", picks: [] }, 3, min);
  };
  const spells = [{ index: 0 }, { index: 1 }];
  const supported = duel(0, spells, true);
  assert.deepEqual(playerView(supported, 0).hand, ["B08"]);
  assert.ok(!JSON.stringify(playerView(supported, 1)).includes("B08"));
  assert.deepEqual(duel(0, spells, false).players[0].hand, []);
  assert.deepEqual(duel(0, [{ index: 0 }], true).players[0].hand, ["B03"]);
  assert.equal(duel(1, [], false).players[1].line[0].hp - duel(1, [], true).players[1].line[0].hp, 1);
});
