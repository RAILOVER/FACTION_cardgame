import assert from "node:assert/strict";
import { test } from "node:test";
import artBriefs from "../docs/art_briefs.json";
import { baseCollection, canUse, cards, deckLimit, drawBooster, heroPassive, heroes, isActiveCard, isActiveHero, reservePassive, starterDecks, validDeck, withBaseCollection, withDeckSignature } from "../src/lib/catalog";
import { decodeDeckCode, encodeDeckCode } from "../src/lib/deck-code";
import { advanceExpired, options, perform, playerView, start } from "../src/lib/engine";

const min = () => 0;
const state = () => start([starterDecks[0], starterDecks[1]], 0, min);

test("la collection de test prête chaque carte jouable jusqu’à sa limite sans modifier la collection stockée", () => {
  const owned = { B22: 1 };
  const unlocked = withBaseCollection(owned, true);
  for (const id of [...Object.keys(cards).filter(isActiveCard), ...Object.keys(heroes).filter(isActiveHero)])
    assert.equal(unlocked[id], deckLimit(id), id);
  assert.equal(unlocked.B06, undefined);
  assert.equal(withBaseCollection(owned).B22, 1);
  assert.deepEqual(owned, { B22: 1 });
});

test("les cartes déclarent leurs enchaînements et distinguent la magie des bonus d’Esprit", () => {
  for (const [id, card] of Object.entries(cards)) {
    if (card.chainTo?.length) assert.match(card.text, /enchaînement/i, id);
    if (card.type === "Objet" || card.type === "Familier") assert.doesNotMatch(card.text, /après les coups/i, id);
  }
  assert.match(cards.B01.text, /dégâts magiques/);
  assert.doesNotMatch(cards.B05.text, /dégâts magiques/);
});

test("les codes partagent la liste sans accorder de cartes ni accepter une liste incompatible", () => {
  const deck = { ...starterDecks[0], name: "L’été des grimoires 🌿", heroes: ["BP1", "BP2", "BP7"] };
  assert.deepEqual(decodeDeckCode(encodeDeckCode(deck)), deck);
  assert.equal(validDeck(decodeDeckCode(encodeDeckCode(deck)), baseCollection), false);
  assert.equal(decodeDeckCode(encodeDeckCode({ ...deck, heroes: ["BP1", "BP2", "RP1"] })), undefined);
  assert.equal(decodeDeckCode("FACTION1-_______"), undefined);
});

test("le catalogue et les trois starters sont complets, compatibles et possédés", () => {
  assert.equal(Object.keys(heroes).length, 22);
  assert.equal(Object.keys(cards).length, 130);
  assert.equal(Object.keys(baseCollection).length, 91);
  assert.ok(starterDecks.every(d => validDeck(d, baseCollection)));
  assert.equal(starterDecks[2].cards.filter(id => id === "V32").length, 1);
  assert.equal(starterDecks[2].cards.filter(id => id === "V08").length, 1);
  assert.equal(starterDecks[2].cards.filter(id => id === "N05").length, 0);
  const unlocked = { ...starterDecks[0], heroes: ["BP1", "BP2", "BP7"] };
  assert.equal(validDeck(unlocked, baseCollection), false);
  assert.equal(validDeck(unlocked, { ...baseCollection, BP7: 1 }), true);
  assert.equal(validDeck({ ...starterDecks[0], cards: Array(20).fill("B01") }, baseCollection), false);
  assert.equal(validDeck({ ...starterDecks[0], heroes: ["RP1", "BP2", "BP3"] }, baseCollection), false);
});

test("les cartes ont des noms et des effets distincts", () => {
  const names = new Set<string>(), effects = new Map<string, string>();
  for (const [id, card] of Object.entries(cards)) {
    const name = card.name.normalize("NFC").toLocaleLowerCase("fr");
    assert.ok(!names.has(name), id);
    names.add(name);
    const abilities = card.effects?.map(({ kind, amount, when }) => JSON.stringify([kind, amount, when])).sort();
    const effect = abilities?.length
      ? JSON.stringify([abilities, card.slot, card.gear, card.artisan, card.attachAlly, card.sequel, card.chainTo, card.banner])
      : JSON.stringify([card.text.trim(), card.slot, card.chainTo, card.banner]);
    assert.ok(!effects.has(effect), `${id} reproduit ${effects.get(effect)}`);
    effects.set(effect, id);
  }
  for (const [id, byHero] of Object.entries({ N20: ["BP3", "VP8"], N21: ["BP1", "RP1", "VP1"] })) {
    assert.equal(cards[id].rarity, "common");
    assert.ok(byHero.every(hero => canUse(heroes[hero], cards[id])));
  }
  assert.equal(canUse(heroes.RP1, cards.N20), false);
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
  for (let i = 0; i < 6; i++) {
    const id = drawBooster(seen, n => n === 10000 ? 9900 : 0);
    assert.equal(seen[id], undefined);
    seen[id] = 1;
    unlocks.add(id);
  }
  assert.deepEqual(unlocks, new Set(["BP7", "BP8", "RP4", "RP5", "VP7", "VP8"]));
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
  assert.deepEqual(options(p, 0, { index: 3 }), [{ index: 2 }]);
  const half = perform(p, 0, { kind: "play", picks: [{ index: 0 }, { index: 1 }] }, 2, min);
  const end = perform(half, 1, { kind: "play", picks: [] }, 3, min);
  assert.ok(playerView(end, 0).duel?.steps.some(step => step.label === "Ek · Frappe"));
});

test("la résolution en N applique la protection après le premier sort puis le Mage frappe", () => {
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
  assert.deepEqual(secret.duelHistory, []);
  const end = perform(half, 1, { kind: "play", picks: [{ index: 0 }] }, 3, min);
  const duel = playerView(end, 0).duel;
  assert.deepEqual(duel, playerView(end, 1).duel);
  assert.deepEqual(duel?.steps.flatMap(step => step.card ? [step.card] : []), ["B01", "N03", "B03"]);
  const firstSpellDamage = 4 + heroes.BP1.spi - heroes.RP1.spi;
  assert.deepEqual(duel?.steps[0].impacts, [{ side: 1, hero: "RP1", delta: -firstSpellDamage, damage: "magic" }]);
  assert.equal(duel?.opening?.[1].hp, heroes.RP1.hp);
  assert.deepEqual(duel?.steps[1].statChanges, [
    { side: 1, hero: "RP1", stat: "amin", delta: -1 },
    { side: 1, hero: "RP1", stat: "amax", delta: -1 },
    { side: 1, hero: "RP1", stat: "spi", delta: 2 },
  ]);
  assert.deepEqual(duel?.steps[2].statChanges, [
    { side: 1, hero: "RP1", stat: "amin", delta: -1 },
    { side: 1, hero: "RP1", stat: "amax", delta: -1 },
  ]);
  assert.equal(end.players[0].line[0].hp, heroes.BP1.hp - (heroes.RP1.amin - 2 - heroes.BP1.def));
  const strikeDamage = heroes.BP1.amin - heroes.RP1.def;
  assert.deepEqual(duel?.steps.find(step => step.label === "Ilyr · Frappe")?.impacts,
    [{ side: 1, hero: "RP1", delta: -strikeDamage, damage: "strike" }]);
  assert.equal(end.players[1].line[0].hp, heroes.RP1.hp - firstSpellDamage - strikeDamage);
  assert.deepEqual(end.log.slice(2, 6), ["Ilyr joue Sceau vif.", `Hald subit ${firstSpellDamage} dégât(s).`, "Hald joue Sang-froid.", "Ilyr joue Encre froide."]);
  assert.equal(end.phase, "discard");
  const summary = playerView(perform(end, 1, { kind: "resign" }, 4, min), 0).summary;
  const returnedDamage = heroes.RP1.amin - 2 - heroes.BP1.def;
  assert.deepEqual(summary, { perfect: false, turns: 2, players: [
    { damageDealt: firstSpellDamage + strikeDamage, damageTaken: returnedDamage, cardsPlayed: 2, remaining: 3, swords: 5 },
    { damageDealt: returnedDamage, damageTaken: firstSpellDamage + strikeDamage, cardsPlayed: 1, remaining: 3, swords: 0 },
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
  assert.deepEqual(playerView(next, 0).duelHistory, [duel]);
  assert.throws(() => perform(next, 1, { kind: "pair", own: 0, enemy: 0 }, 6, min));
});

test("deux Sortilèges qui enchaînent ne permettent pas d’engager un troisième Sortilège", () => {
  const s = state();
  s.players[0].hand = ["B01", "B03", "B17"];
  const paired = perform(s, 0, { kind: "pair", own: 0, enemy: 0 }, 1, min);
  assert.ok(options(paired, 0, { index: 0 }).some(pick => pick.index === 1));
  assert.ok(options(paired, 0, { index: 1 }).some(pick => pick.index === 2));
  assert.throws(() => perform(paired, 0, { kind: "play", picks: [0, 1, 2].map(index => ({ index })) }, 2, min), /Action ou cible non autorisée/);
  const half = perform(paired, 0, { kind: "play", picks: [{ index: 0 }, { index: 1 }] }, 2, min);
  const end = perform(half, 1, { kind: "play", picks: [] }, 3, min);
  assert.deepEqual(end.duel?.steps.flatMap(step => step.card ? [step.card] : []), ["B01", "B03"]);
});

test("une élimination sans héros perdu reste une victoire Perfect", () => {
  const s = state();
  s.players[0].hand = ["B01"];
  const [last, ...defeated] = s.players[1].line;
  last.hp = 1;
  defeated.forEach(fighter => Object.assign(fighter, { hp: 0, dead: true }));
  const paired = perform(s, 0, { kind: "pair", own: 0, enemy: 0 }, 1, min);
  const played = perform(paired, 0, { kind: "play", picks: [{ index: 0 }] }, 2, min);
  const won = perform(played, 1, { kind: "play", picks: [] }, 3, min);
  assert.equal(won.reason, "Ligne adverse éliminée");
  const summary = playerView(won, 0).summary;
  assert.equal(summary?.perfect, true);
  assert.equal(summary?.players[0].swords, 10);
});

test("une arme ouvre une Action et son bonus s’applique dès la pose", () => {
  const s = state();
  s.active = 1;
  s.players[1].hand = ["R01", "N01"];
  const p = perform(s, 1, { kind: "pair", own: 0, enemy: 0 }, 1, min);
  const both = perform(perform(p, 1, { kind: "play", picks: [{ index: 0 }, { index: 1 }] }, 2, min), 0, { kind: "play", picks: [] }, 3, min);
  assert.equal(both.players[0].line[0].hp, heroes.BP1.hp - (heroes.RP1.amin + 5 - heroes.BP1.def));
  assert.equal(both.duel?.steps.find(step => step.card === "R01")?.statChanges?.find(change => change.stat === "amin")?.delta, 2);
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

test("Rappel des noms donne à Sak un Enchaînement de Familier hors de son Enchaînement de Prêtre", () => {
  const s = start([starterDecks[2], starterDecks[1]], 0, min);
  s.players[0].hand = ["V16", "V02", "N02"];
  const pair = perform(s, 0, { kind: "pair", own: 1, enemy: 0 }, 1, min);
  assert.deepEqual(options(pair, 0, { index: 0, target: 0 }), [{ index: 1 }]);
  const locked = perform(pair, 0, { kind: "play", picks: [{ index: 0, target: 0 }, { index: 1 }] }, 2, min);
  const resolved = perform(locked, 1, { kind: "play", picks: [] }, 3, min);
  assert.equal(resolved.players[0].line[1].attached.Familier?.id, "V02");
});

test("une Offrande n’accorde pas de score adverse et reste visible à la résolution", () => {
  const s = start([starterDecks[1], starterDecks[2]], 0, min);
  s.players[0].hand = ["R01", "R36"];
  const p = perform(s, 0, { kind: "pair", own: 0, enemy: 1 }, 1, min);
  assert.deepEqual(options(p, 0, { index: 0 }), [{ index: 1 }]);
  const half = perform(p, 0, { kind: "play", picks: [{ index: 0 }, { index: 1 }] }, 2, min);
  const end = perform(half, 1, { kind: "play", picks: [] }, 3, min);
  assert.deepEqual(end.duel?.steps.find(step => step.card === "R36")?.impacts, [{ side: 0, hero: "RP1", delta: -2 }]);
  const incoming = Math.max(0, heroes.VP2.amin - heroes.RP1.def);
  assert.equal(end.players[0].line[0].hp, heroes.RP1.hp - 2 - incoming);
  assert.equal(end.players[1].score, incoming);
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

test("le Baume gris soigne dès la pose, la fatigue attend la clôture et les délais font forfait", () => {
  const s = state();
  s.players[0].line[0].hp = 3;
  s.players[0].hand = ["N04"];
  s.players[0].fatigue = 1;
  const p = perform(s, 0, { kind: "pair", own: 0, enemy: 1 }, 1, min);
  const end = perform(perform(p, 0, { kind: "play", picks: [{ index: 0 }] }, 2, min), 1, { kind: "play", picks: [] }, 3, min);
  const healed = 6 - (heroes.RP2.amin - heroes.BP1.def);
  assert.equal(end.players[0].line[0].hp, healed - 1);
  assert.equal(end.players[0].score, 3 + Math.max(0, heroes.BP1.amin - heroes.RP2.def));
  assert.deepEqual(end.duel?.steps.find(step => step.card === "N04")?.impacts, [{ side: 0, hero: "BP1", delta: 3 }]);
  assert.equal(end.winner, null);
  assert.deepEqual(end.duel?.steps.find(step => step.label.startsWith("Fatigue"))?.impacts, [{ side: 0, hero: "BP1", delta: -1 }]);
  const expired = advanceExpired(state(), 110_000, min);
  assert.equal(expired.winner, 1);
  assert.match(expired.reason!, /Forfait/);
});

test("à l’expiration, le serveur joue sans carte pour le retardataire même au troisième délai", () => {
  const initial = state();
  initial.players[0].hand = ["N04"];
  initial.players[1].hand = ["N04"];
  initial.players[1].missed = 2;
  const paired = perform(initial, 0, { kind: "pair", own: 0, enemy: 0 }, 1, min);
  const locked = perform(paired, 0, { kind: "play", picks: [{ index: 0 }] }, 2, min);
  assert.equal(advanceExpired(locked, locked.deadline - 1, min), locked);
  const resolved = advanceExpired(locked, locked.deadline, min);
  assert.equal(resolved.phase, "discard");
  assert.equal(resolved.winner, null);
  assert.deepEqual(resolved.committed, [[{ index: 0, target: undefined }], []]);
  assert.deepEqual(resolved.duel?.steps.filter(step => step.card).map(step => [step.side, step.card]), [[0, "N04"]]);
  assert.deepEqual(resolved.players[1].hand, ["N04"]);
  assert.equal(resolved.players[1].missed, 3);

  const neither = advanceExpired(paired, paired.deadline, min);
  assert.equal(neither.phase, "discard");
  assert.deepEqual(neither.committed, [[], []]);
  assert.ok(neither.duel?.steps.every(step => !step.card));
});

test("la sélection expirée choisit les premiers héros disponibles et la défausse expirée garde la main", () => {
  const initial = state();
  initial.players[0].line[0].dead = true;
  initial.players[1].line[0].tilted = true;
  const paired = advanceExpired(initial, initial.deadline, min);
  assert.deepEqual(paired.pair, [1, 1]);
  assert.equal(paired.deadline - initial.deadline, 45_000);
  const resolved = perform(perform(paired, 0, { kind: "play", picks: [] }, paired.deadline - 1, min), 1, { kind: "play", picks: [] }, paired.deadline - 1, min);
  const waiting = perform(resolved, 0, { kind: "discard", indices: [0] }, resolved.deadline - 1, min);
  const next = advanceExpired(waiting, waiting.deadline, min);
  assert.equal(next.turn, 2);
  assert.deepEqual(next.players[1].hand, waiting.players[1].hand);
  assert.deepEqual(next.players[1].discard, waiting.players[1].discard);
  assert.equal(next.players[0].discard.at(-1), waiting.players[0].hand[0]);
});

test("Brutal Mog se débloque avec Chadus, exige Chudus vivant et ne s’enchaîne pas", () => {
  assert.equal(baseCollection.B23, undefined);
  const otherCommons = Object.fromEntries(Object.keys(cards)
    .filter(id => id !== "B23" && cards[id].rarity === "common")
    .map(id => [id, 3]));
  assert.notEqual(drawBooster(otherCommons, min), "B23");
  assert.equal(withBaseCollection({ BP8: 1 }).B23, 1);
  assert.equal(withBaseCollection({ B23: 3 }).B23, undefined);
  const resolve = (draws: number, chudusAlive: boolean) => {
    const s = start([{ ...starterDecks[0], heroes: ["BP8", "BP7", "BP2"] }, starterDecks[1]], 0, min);
    s.turn = 2;
    s.players[0].line[1].dead = !chudusAlive;
    s.players[0].bonusDraws = draws;
    s.players[0].hand = ["B23", "B01"];
    const pair = perform(s, 0, { kind: "pair", own: 0, enemy: 0 }, 1, min);
    assert.deepEqual(options(pair, 0, { index: 0 }), []);
    if (!chudusAlive) {
      assert.ok(!options(pair, 0).some(pick => pick.index === 0));
      return;
    }
    return perform(perform(pair, 0, { kind: "play", picks: [{ index: 0 }] }, 2, min), 1, { kind: "play", picks: [] }, 3, min);
  };
  assert.equal(resolve(1, false), undefined);
  assert.equal(resolve(2, false), undefined);
  assert.equal(resolve(1, true)?.players[1].line[0].hp, resolve(2, true)?.players[1].line[0].hp);
  assert.ok(resolve(0, true)?.duel?.steps.find(step => step.card === "B23")?.impacts.length);
  assert.equal(canUse(heroes.BP7, cards.B23), false);
});

test("Dernière annotation échange de la puissance contre une pioche qui profite du seuil d’Ilyr", () => {
  const resolve = (id: string, previousDraws: number) => {
    const s = state();
    s.turn = 2;
    s.players[0].hand = [id];
    s.players[0].deck = ["B03", "B05"];
    s.players[0].bonusDraws = previousDraws;
    const pair = perform(s, 0, { kind: "pair", own: 0, enemy: 0 }, 1, min);
    const locked = perform(pair, 0, { kind: "play", picks: [{ index: 0 }] }, 2, min);
    const end = perform(locked, 1, { kind: "play", picks: [] }, 3, min);
    return {
      damage: -(end.duel?.steps.find(step => step.card === id)?.impacts[0].delta ?? 0),
      draws: end.players[0].bonusDraws! - previousDraws,
    };
  };
  const { damage, draws } = resolve("B25", 1);
  assert.deepEqual(resolve("B01", 1), { damage: damage + 2, draws: 0 });
  assert.equal(draws, 1);
  assert.deepEqual(resolve("B25", 2), { damage: damage + 1, draws: 2 });
});

test("Orage en bouteille ne dépasse Dernier folio que pendant l’Ordre de Sygil", () => {
  const damage = (id: string, turn: number) => {
    const s = state();
    s.turn = turn;
    s.players[0].line[0].id = "BP4";
    s.players[0].hand = [id];
    s.players[0].bonusDraws = 5;
    const pair = perform(s, 0, { kind: "pair", own: 0, enemy: 0 }, 1, min);
    const locked = perform(pair, 0, { kind: "play", picks: [{ index: 0 }] }, 2, min);
    const end = perform(locked, 1, { kind: "play", picks: [] }, 3, min);
    return -end.duel!.steps.find(step => step.card === id)!.impacts[0].delta;
  };
  assert.equal(damage("B28", 1), damage("B22", 1) - 1);
  assert.equal(damage("B28", 2), damage("B22", 2) + 1);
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

test("les cartes retirées restent possédées mais ne sont plus sélectionnables", () => {
  const deck = starterDecks[0];
  const owned = withBaseCollection({ N06: 2, N12: 1, N16: 1 });
  const old = { ...deck, cards: [...deck.cards.slice(0, -1), "N06"] };
  assert.equal(owned.N06, 2);
  assert.equal(isActiveCard("N06"), false);
  assert.equal(baseCollection.N06, undefined);
  assert.equal(validDeck(old, owned), false);
  assert.equal(withDeckSignature(old).cards.length, 19);
  assert.ok(!withDeckSignature(old).cards.includes("N06"));
  assert.equal(old.cards.at(-1), "N06");
  for (let i = 0; i < 100; i++) {
    const id = drawBooster(owned, max => Math.floor(i * max / 100));
    assert.ok(isActiveHero(id) || isActiveCard(id));
  }
});

test("les cartes fusionnées restent en archives et les anciens decks sont complétés", () => {
  const collection = withBaseCollection({ B06: 1, R04: 2, V03: 3 });
  for (const [id, count] of [["B06", 1], ["R04", 2], ["V03", 3]] as const) {
    assert.equal(isActiveCard(id), false);
    assert.equal(collection[id], count);
  }
  const old = { ...starterDecks[2], cards: starterDecks[2].cards.map(id => id === "V01" || id === "V02" ? "V03" : id) };
  assert.equal(validDeck(old, collection), false);
  const repaired = withDeckSignature(old, collection);
  assert.equal(validDeck(repaired, collection), true);
  assert.ok(repaired.cards.includes("V01") && repaired.cards.includes("V02"));
});

test("les 15 héros actifs gardent leurs signatures et les anciens decks peuvent être réparés sans retirer les acquisitions", () => {
  assert.deepEqual(Object.keys(heroes).filter(isActiveHero), [
    "BP1", "BP2", "BP3", "BP7", "BP8", "RP1", "RP2", "RP3", "RP4", "RP5", "VP1", "VP2", "VP3", "VP7", "VP8",
  ]);
  assert.equal(Object.keys(cards).filter(id => isActiveCard(id) && cards[id].signature).length, 15);
  const old = {
    name: "Ancienne archive", heroes: ["BP4", "BP8", "BP6"],
    cards: starterDecks[0].cards.map(id => id === "B25" ? "B28" : id),
  };
  const collection = withBaseCollection({ BP4: 1, BP6: 1, BP8: 1, B29: 1 });
  assert.equal(collection.BP4, 1);
  assert.equal(collection.B28, 1);
  assert.equal(collection.B29, 1);
  assert.equal(validDeck(old, collection), false);
  const repaired = withDeckSignature(old, collection);
  assert.equal(repaired.name, old.name);
  assert.deepEqual(repaired.heroes, ["BP8", "BP1", "BP2"]);
  assert.equal(repaired.cards.includes("B28"), false);
  assert.ok(old.cards.filter(id => id !== "B28").every(id => repaired.cards.includes(id)));
  assert.equal(validDeck(repaired, collection), true);
  assert.deepEqual(old.heroes, ["BP4", "BP8", "BP6"]);
  assert.equal(withDeckSignature(repaired, collection), repaired);
});

test("une signature ne peut ouvrir que son Enchaînement imprimé et jamais le suivre", () => {
  const s = state();
  s.players[0].hand = ["B25", "B01", "B04", "N01", "B40"];
  const pair = perform(s, 0, { kind: "pair", own: 0, enemy: 0 }, 1, min);
  assert.deepEqual(options(pair, 0, { index: 0 }).map(pick => pick.index), [1, 2]);
  assert.ok(!options(pair, 0, { index: 2 }).some(pick => pick.index === 0));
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

test("Page d’aube se joue par un Mage d’Ophir, sans exiger une nature Esprit", () => {
  assert.equal(canUse(heroes.BP1, cards.B11), true);
  assert.equal(canUse({ ...heroes.BP1, classes: ["Combattant"] }, cards.B11), false);
  assert.equal(canUse(heroes.RP3, cards.B11), false);
  const s = state();
  s.players[0].line[0].id = "BP1";
  s.players[0].hand = ["B11"];
  const paired = perform(s, 0, { kind: "pair", own: 0, enemy: 0 }, 1, min);
  assert.deepEqual(options(paired, 0), [{ index: 0 }]);
});

test("les soins et les duellistes ne sont pas limités aux premiers tours", () => {
  const duel = (turn: number) => {
    const s = start([starterDecks[2], starterDecks[0]], 0, min);
    s.turn = turn;
    s.players[0].line[0].hp = 6;
    s.players[0].hand = ["V16"];
    const pair = perform(s, 0, { kind: "pair", own: 1, enemy: 0 }, 1, min);
    const locked = perform(pair, 0, { kind: "play", picks: [{ index: 0, target: 0 }] }, 2, min);
    return perform(locked, 1, { kind: "play", picks: [] }, 3, min);
  };
  const before = duel(10);
  for (const turn of [11, 12, 13, 14, 29, 30, 60]) {
    const late = duel(turn);
    assert.equal(late.players[0].line[0].hp, 9);
    assert.equal(late.players[1].line[1].hp, heroes.BP2.hp);
    assert.ok(late.players.every(player => player.line.every(hero => !hero.dead)));
    assert.equal(late.phase, "discard");
    assert.deepEqual(late.totals, before.totals);
  }
});

test("Sève sacrée renvoie au plus deux dégâts et exige un Familier pour le Renvoi", () => {
  const duel = (bonded: boolean) => {
    const s = start([starterDecks[2], starterDecks[1]], 0, min);
    s.turn = 7;
    s.players[0].hand = ["V05"];
    s.players[1].hand = ["R17"];
    if (bonded) s.players[0].line[2].attached.Familier = { id: "V02", serial: 0, active: true };
    const pair = perform(s, 0, { kind: "pair", own: 2, enemy: 0 }, 1, min);
    const locked = perform(pair, 0, { kind: "play", picks: [{ index: 0 }] }, 2, min);
    return perform(locked, 1, { kind: "play", picks: [{ index: 0 }] }, 3, upper => upper - 1);
  };
  const reflected = (bonded: boolean) => duel(bonded).duel?.steps
    .find(step => step.label === "Fin du duel")?.impacts.find(impact => impact.side === 1);
  assert.equal(reflected(false), undefined);
  assert.deepEqual(reflected(true), { side: 1, hero: "RP1", delta: -3, damage: "physical" });
});

test("Peau de kapok donne une Défense de duel et conserve son soin", () => {
  const end = oneCardDuel("VP3", "V06", "RP1");
  assert.equal(end.duel?.steps.find(step => step.card === "V06")?.statChanges?.find(change => change.stat === "def")?.delta, 1);
  assert.ok(end.duel?.steps.some(step => step.impacts.some(impact => impact.hero === "VP3" && impact.delta === 1)));
});

test("les dégâts directs ignorent Défense et Esprit", () => {
  const end = oneCardDuel("BP1", "B31", "RP1", "R10");
  assert.deepEqual(end.duel?.steps.find(step => step.card === "B31")?.impacts, [{ side: 1, hero: "RP1", delta: -1 }]);
});

test("Ricochet de forge cumule son bonus d’Arme et sa pression contre un Familier", () => {
  const damage = (slot: "Familier" | "Bijou") => {
    const s = start([starterDecks[1], starterDecks[2]], 0, min);
    s.players[0].line[0].attached.Arme = { id: "R29", serial: 1, active: true };
    s.players[0].hand = ["R34"];
    s.players[1].line[0].attached[slot] = { id: slot === "Familier" ? "V15" : "B32", serial: 2, active: true };
    const paired = perform(s, 0, { kind: "pair", own: 0, enemy: 0 }, 1, min);
    const locked = perform(paired, 0, { kind: "play", picks: [{ index: 0 }] }, 2, min);
    const result = perform(locked, 1, { kind: "play", picks: [] }, 3, min);
    return result.duel?.steps.find(step => step.card === "R34")?.impacts[0].delta;
  };
  assert.equal(damage("Familier"), -4);
  assert.equal(damage("Bijou"), -2);
});

test("Encre froide cible les Familiers et ne reçoit pas le bonus contre un Bijou", () => {
  const damage = (slot: "Familier" | "Bijou") => {
    const s = start([starterDecks[0], starterDecks[2]], 0, min);
    s.players[0].hand = ["B03"];
    s.players[1].line[1].attached[slot] = { id: slot === "Familier" ? "V01" : "B32", serial: 1, active: false };
    const paired = perform(s, 0, { kind: "pair", own: 0, enemy: 1 }, 1, min);
    const locked = perform(paired, 0, { kind: "play", picks: [{ index: 0 }] }, 2, min);
    const result = perform(locked, 1, { kind: "play", picks: [] }, 3, min);
    return result.duel?.steps.find(step => step.card === "B03")?.impacts[0].delta;
  };
  assert.equal(damage("Familier"), -4);
  assert.equal(damage("Bijou"), -1);
});

test("Chant de braise complète Sang-froid sans le reproduire", () => {
  const played = (s: ReturnType<typeof oneCardDuel>) =>
    s.duel?.steps.find(step => step.card === "R10")?.statChanges?.map(({ stat, delta }) => [stat, delta]);
  assert.deepEqual(played(oneCardDuel("RP1", "R10", "BP1")), [["spi", 1]]);
  assert.deepEqual(played(oneCardDuel("BP1", "N03", "RP1", "R10")), [["amin", 1], ["amax", 1], ["spi", 1]]);
});

test("Le prix du raid récompense séparément Arme et Armure", () => {
  const s = start([starterDecks[1], starterDecks[0]], 0, min);
  s.players[0].line[0].attached = {
    Arme: { id: "R01", serial: 1, active: true },
    Armure: { id: "R02", serial: 2, active: true },
  };
  s.players[0].hand = ["R22"];
  const pair = perform(s, 0, { kind: "pair", own: 0, enemy: 0 }, 1, min);
  const locked = perform(pair, 0, { kind: "play", picks: [{ index: 0 }] }, 2, min);
  const end = perform(locked, 1, { kind: "play", picks: [] }, 3, min);
  assert.deepEqual(end.duel?.steps.find(step => step.card === "R22")?.statChanges?.map(({ stat, delta }) => [stat, delta]),
    [["amin", 3], ["amax", 3], ["def", 1]]);
});

test("Voile de sève réduit les dégâts du premier effet de carte, pas les frappes", () => {
  const direct = oneCardDuel("VP2", "V38", "RP5", "R34");
  assert.ok(direct.duel?.steps.find(step => step.card === "R34")?.impacts.every(impact => impact.delta === 0));
  assert.ok(direct.duel?.steps.some(step => step.side === 1 && !step.card &&
    step.label === "Runa · Frappe"));
  const spell = oneCardDuel("VP2", "V38", "BP1", "B01");
  const beforeWardSpell = oneCardDuel("BP1", "B01", "VP2", "V38");
  assert.equal(spell.duel?.steps.find(step => step.card === "B01")?.impacts[0].delta,
    beforeWardSpell.duel!.steps.find(step => step.card === "B01")!.impacts[0].delta + 2);
  assert.ok(spell.totals![1].damageDealt > 0);
  const beforeWard = oneCardDuel("RP1", "R34", "VP2", "V38");
  assert.equal(beforeWard.duel?.steps.find(step => step.card === "R34")?.impacts[0].delta, -1);
});

test("Sève du revers prépare le prochain duel après la pose enchaînée d’un Familier", () => {
  const s = start([starterDecks[2], starterDecks[1]], 0, min);
  s.players[0].hand = ["V19", "V01"];
  const paired = perform(s, 0, { kind: "pair", own: 2, enemy: 0 }, 1, min);
  const locked = perform(paired, 0, { kind: "play", picks: [{ index: 0 }, { index: 1 }] }, 2, min);
  const result = perform(locked, 1, { kind: "play", picks: [] }, 3, min);
  assert.equal(result.players[0].line[2].familiarAmbush, 2);
  assert.equal(result.players[1].line[0].delayedDamage, undefined);
  const ready = perform(perform(result, 0, { kind: "discard", indices: [] }, 4, min), 1, { kind: "discard", indices: [] }, 5, min);
  ready.players[0].line[2].tilted = false;
  const next = perform(ready, 1, { kind: "pair", own: 1, enemy: 2 }, 6, min);
  const nextResult = perform(perform(next, 0, { kind: "play", picks: [] }, 7, min), 1, { kind: "play", picks: [] }, 8, min);
  assert.equal(nextResult.duel?.opening?.[0].stats.amin, heroes.VP3.amin + 2);
  assert.equal(nextResult.players[0].line[2].familiarAmbush, undefined);
});

test("Veille du jaguar protège uniquement un porteur de Familier hors du duel", () => {
  const s = start([starterDecks[2], starterDecks[2]], 0, min);
  s.players[0].line[1].attached.Familier = { id: "V02", serial: 1, active: true };
  s.players[0].hand = ["V12"];
  s.players[1].hand = ["V07"];
  const paired = perform(s, 0, { kind: "pair", own: 0, enemy: 0 }, 1, min);
  assert.deepEqual(options(paired, 0), [{ index: 0, target: 1 }]);
  const locked = perform(paired, 0, { kind: "play", picks: [{ index: 0, target: 1 }] }, 2, min);
  const result = perform(locked, 1, { kind: "play", picks: [{ index: 0, target: 1 }] }, 3, min);
  assert.equal(result.players[0].line[1].hp, heroes.VP2.hp);
  assert.ok(result.log.some(line => line.includes("absorbe 1 dégât")));
});

test("Sak reprend un unique Familier jouable de la défausse sans recréer la carte", () => {
  const s = start([starterDecks[2], starterDecks[1]], 0, min);
  s.players[0].line[1].hp -= 2;
  s.players[0].hand = ["V27"];
  s.players[0].discard = ["V01", "V02", "V11"];
  const paired = perform(s, 0, { kind: "pair", own: 1, enemy: 0 }, 1, min);
  const locked = perform(paired, 0, { kind: "play", picks: [{ index: 0 }] }, 2, min);
  const result = perform(locked, 1, { kind: "play", picks: [] }, 3, min);
  assert.deepEqual(result.players[0].hand, ["V02"]);
  assert.deepEqual(result.players[0].discard, ["V01", "V11", "V27"]);
});

test("Chaak peut enchaîner ses soins sans dépasser les PV maximum", () => {
  const s = start([starterDecks[2], starterDecks[0]], 0, min);
  s.players[0].line[0].id = "VP5";
  s.players[0].line[0].hp = heroes.VP5.hp - 1;
  s.players[0].hand = ["V20", "V38"];
  s.players[1].line[0].id = "RP3";
  const pair = perform(s, 0, { kind: "pair", own: 0, enemy: 0 }, 1, min);
  const locked = perform(pair, 0, { kind: "play", picks: [{ index: 0 }, { index: 1 }] }, 2, min);
  const end = perform(locked, 1, { kind: "play", picks: [] }, 3, min);
  assert.equal(end.players[0].line[0].hp, heroes.VP5.hp);
  assert.equal(end.players[0].line[0].regeneration, 1);
});

test("Rappel des noms exige un allié hors du duel vivant", () => {
  const s = start([starterDecks[2], starterDecks[0]], 0, min);
  s.players[0].hand = ["V16"];
  const p = perform(s, 0, { kind: "pair", own: 1, enemy: 0 }, 1, min);
  assert.deepEqual(options(p, 0), [{ index: 0, target: 0 }, { index: 0, target: 2 }]);
  [p.players[0].line[0], p.players[0].line[2]].forEach(f => { f.dead = true; f.hp = 0; });
  assert.deepEqual(options(p, 0), []);
});

test("Pluie d’encre ouvre un Enchaînement de Sortilège à partir de trois pioches d’effet", () => {
  const s = state();
  s.players[0].hand = ["B07", "B01"];
  const p = perform(s, 0, { kind: "pair", own: 0, enemy: 0 }, 1, min);
  p.players[0].bonusDraws = 2;
  assert.deepEqual(options(p, 0, { index: 0 }), []);
  p.players[0].bonusDraws = 3;
  assert.deepEqual(options(p, 0, { index: 0 }), [{ index: 1 }]);
});

test("les six séries de faction ont un premier volet et un bonus de suite jouables séparément", () => {
  for (const [first, second] of [["B13", "B14"], ["B15", "B16"], ["R05", "R36"], ["R14", "R15"], ["V08", "V18"], ["V14", "V20"]]) {
    assert.equal(cards[first].sequel, second);
    assert.equal(cards[first].standalone, undefined);
    assert.equal(cards[second].standalone, undefined);
    assert.ok(cards[second].effects?.some(e => e.when === "sequel"));
    assert.ok(cards[second].effects?.some(e => e.when !== "sequel"));
  }
  const s = start([starterDecks[1], starterDecks[0]], 0, min);
  s.players[0].hand = ["R05", "R36"];
  const pair = perform(s, 0, { kind: "pair", own: 0, enemy: 0 }, 1, min);
  assert.deepEqual(options(pair, 0), [{ index: 0 }, { index: 1 }]);
  assert.deepEqual(options(pair, 0, { index: 0 }), [{ index: 1 }]);
  const played = perform(pair, 0, { kind: "play", picks: [{ index: 0 }, { index: 1 }] }, 2, min);
  const end = perform(played, 1, { kind: "play", picks: [] }, 3, min);
  assert.equal(end.duel?.steps.find(step => step.card === "R36")?.statChanges?.find(change => change.stat === "def")?.delta, 1);
});

test("Fin de la saison compte les PV réellement rendus après les coups", () => {
  const s = start([starterDecks[2], starterDecks[0]], 0, min);
  s.players[0].line[1].hp = heroes.VP2.hp - 1;
  s.players[0].hand = ["V39", "V38"];
  const p = perform(s, 0, { kind: "pair", own: 1, enemy: 0 }, 1, min);
  const played = perform(p, 0, { kind: "play", picks: [{ index: 0 }, { index: 1 }] }, 2, min);
  const end = perform(played, 1, { kind: "play", picks: [] }, 3, min);
  assert.deepEqual(end.duel?.steps.find(step => step.label === "Fin de la saison")?.impacts, [{ side: 1, hero: "BP1", delta: -1 }]);
});

test("Forge améliore l’Arme enchaînée et plafonne à trois niveaux", () => {
  const s = start([starterDecks[1], starterDecks[0]], 0, min);
  s.players[0].hand = ["R29", "R35"];
  const pair = perform(s, 0, { kind: "pair", own: 0, enemy: 0 }, 1, min);
  assert.deepEqual(options(pair, 0), [{ index: 0 }]);
  assert.deepEqual(options(pair, 0, { index: 0 }), [{ index: 1 }]);
  const locked = perform(pair, 0, { kind: "play", picks: [{ index: 0 }, { index: 1 }] }, 2, min);
  const end = perform(locked, 1, { kind: "play", picks: [] }, 3, min);
  assert.deepEqual(end.players[0].line[0].attached.Arme, { id: "R29", serial: 1, active: true, forgeLevel: 1 });
  assert.equal(end.duel?.steps.find(step => step.card === "R35")?.statChanges?.find(change => change.stat === "amin")?.delta, 1);
  pair.players[0].line[0].attached.Arme = { id: "R01", serial: 1, active: true, forgeLevel: 3 };
  assert.deepEqual(options(pair, 0), [{ index: 0 }, { index: 1 }]);
});

test("Trempe de guerre ouvre une Armure même sans Arme", () => {
  const s = start([starterDecks[1], starterDecks[0]], 0, min);
  s.players[0].hand = ["R35", "R02"];
  const pair = perform(s, 0, { kind: "pair", own: 0, enemy: 0 }, 1, min);
  assert.deepEqual(options(pair, 0, { index: 0 }), [{ index: 1 }]);
});

test("les Berserkers échangent leurs propres PV contre la pression et profitent d’un faible total", () => {
  const fury = oneCardDuel("RP1", "R36", "BP1");
  const played = fury.duel?.steps.find(step => step.card === "R36");
  assert.deepEqual(played?.impacts, [{ side: 0, hero: "RP1", delta: -2 }]);
  assert.equal(played?.statChanges?.find(change => change.stat === "amin")?.delta, 3);
  assert.equal(fury.totals?.[1].damageDealt, heroes.BP1.amin - heroes.RP1.def);
  assert.equal(oneCardDuel("BP1", "B05", "RP1", "R37", 5).duel?.steps.find(step => step.card === "R37")?.impacts[0].delta, -1);
  assert.equal(oneCardDuel("BP1", "B05", "RP1", "R37", heroes.RP1.hp - 1).duel?.steps.find(step => step.card === "R37")?.impacts[0].delta, -1);
});

test("l’Esprit permanent améliore le sort suivant et l’ouverture d’un autre duel", () => {
  const s = state();
  s.players[0].line[0].id = "BP4";
  s.players[0].hand = ["B37", "B38"];
  const pair = perform(s, 0, { kind: "pair", own: 0, enemy: 0 }, 1, min);
  const locked = perform(pair, 0, { kind: "play", picks: [{ index: 0 }, { index: 1 }] }, 2, min);
  const end = perform(locked, 1, { kind: "play", picks: [] }, 3, min);
  assert.equal(end.players[0].line[0].lastingSpirit, 1);
  assert.equal(end.duel?.steps.find(step => step.card === "B38")?.impacts[0].delta, heroes.RP1.spi - (4 + heroes.BP4.spi + 1));
  const ready = perform(perform(end, 0, { kind: "discard", indices: [] }, 4, min), 1, { kind: "discard", indices: [] }, 5, min);
  ready.players[0].line[0].tilted = false;
  const next = perform(ready, 1, { kind: "pair", own: 1, enemy: 0 }, 6, min);
  const second = perform(perform(next, 0, { kind: "play", picks: [] }, 7, min), 1, { kind: "play", picks: [] }, 8, min);
  assert.equal(second.duel?.opening?.[0].stats.spi, heroes.BP4.spi + 1);
});

test("Page de réserve renforce l’Esprit uniquement après une pioche effective", () => {
  const run = (deck: string[]) => {
    const s = state();
    s.players[0].line[0].hp -= 3;
    s.players[0].deck = deck;
    s.players[0].hand = ["B39"];
    const pair = perform(s, 0, { kind: "pair", own: 0, enemy: 0 }, 1, min);
    const locked = perform(pair, 0, { kind: "play", picks: [{ index: 0 }] }, 2, min);
    return perform(locked, 1, { kind: "play", picks: [] }, 3, min);
  };
  const withDraw = run(["B01"]), without = run([]);
  assert.deepEqual(withDraw.players[0].hand, ["B01"]);
  assert.equal(withDraw.players[0].line[0].lastingSpirit, 1);
  assert.equal(without.players[0].line[0].lastingSpirit, undefined);
});

test("un Objet Artisan ouvre une Action pour Aster, et le Bijou amplifie son Trait", () => {
  const s = state();
  s.players[0].line[0].id = "BP6";
  s.players[0].hand = ["B32", "B31"];
  const ordinary = perform(s, 0, { kind: "pair", own: 1, enemy: 0 }, 1, min);
  assert.deepEqual(options(ordinary, 0, { index: 0 }), []);
  const pair = perform(s, 0, { kind: "pair", own: 0, enemy: 0 }, 1, min);
  assert.deepEqual(options(pair, 0, { index: 0 }), [{ index: 1 }]);
  const locked = perform(pair, 0, { kind: "play", picks: [{ index: 0 }, { index: 1 }] }, 2, min);
  const resolved = perform(locked, 1, { kind: "play", picks: [] }, 3, min);
  assert.equal(resolved.duel?.steps.find(step => step.card === "B31")?.impacts[0].delta, -2);
  assert.equal(resolved.players[0].line[0].attached.Bijou?.id, "B32");
  const next = perform(perform(resolved, 0, { kind: "discard", indices: [] }, 4, min), 1, { kind: "discard", indices: [] }, 5, min);
  next.players[0].line[0].tilted = false;
  const second = perform(next, 1, { kind: "pair", own: 1, enemy: 0 }, 6, min);
  const secondPlay = perform(perform(second, 0, { kind: "play", picks: [] }, 7, min), 1, { kind: "play", picks: [] }, 8, min);
  assert.deepEqual(secondPlay.players[0].line[0].attached.Bijou, resolved.players[0].line[0].attached.Bijou);
  assert.ok(!secondPlay.players[0].discard.includes("B32"));
});

test("la Lampe posée en réserve reste attachée et soutient son porteur en défense", () => {
  const s = state();
  s.players[0].line[1].id = "BP6";
  s.players[0].hand = ["B36"];
  const pair = perform(s, 0, { kind: "pair", own: 0, enemy: 0 }, 1, min);
  assert.deepEqual(options(pair, 0), [0, 1, 2].map(target => ({ index: 0, target })));
  assert.throws(() => perform(pair, 0, { kind: "play", picks: [{ index: 0, target: 3 }] }, 2, min));
  const locked = perform(pair, 0, { kind: "play", picks: [{ index: 0, target: 2 }] }, 2, min);
  const resolved = perform(locked, 1, { kind: "play", picks: [] }, 3, min);
  assert.equal(resolved.players[0].line[0].attached.Bijou, undefined);
  assert.equal(resolved.players[0].line[2].attached.Bijou?.id, "B36");
  const next = perform(perform(resolved, 0, { kind: "discard", indices: [] }, 4, min), 1, { kind: "discard", indices: [] }, 5, min);
  const second = perform(next, 1, { kind: "pair", own: 1, enemy: 2 }, 6, min);
  const end = perform(perform(second, 1, { kind: "play", picks: [] }, 7, min), 0, { kind: "play", picks: [] }, 8, min);
  assert.equal(end.duel?.opening?.[0].stats.spi, heroes.BP3.spi + 1);
  assert.deepEqual(end.players[0].line[2].attached.Bijou, resolved.players[0].line[2].attached.Bijou);
});

test("le Familier de Balam récompense la présence de Sak", () => {
  const deck = starterDecks[2];
  const s = start([deck, starterDecks[0]], 0, min);
  s.players[0].hand = ["V32", "V33"];
  const pair = perform(s, 0, { kind: "pair", own: 0, enemy: 0 }, 1, min);
  const locked = perform(pair, 0, { kind: "play", picks: [{ index: 0 }, { index: 1 }] }, 2, min);
  const end = perform(locked, 1, { kind: "play", picks: [] }, 3, min);
  assert.equal(end.duel?.steps.find(step => step.card === "V32")?.statChanges?.find(change => change.stat === "def")?.delta, 1);
  assert.equal(end.duel?.steps.find(step => step.card === "V33")?.impacts[0].delta, -2);
});

test("un nouveau Familier remplace l’ancien et reste jusqu’à son retrait par Dénouer", () => {
  const s = start([starterDecks[2], starterDecks[0]], 0, min);
  s.serial = 1;
  s.players[0].line[0].attached.Familier = { id: "V02", serial: 1, active: true };
  s.players[0].hand = ["V15"];
  const pair = perform(s, 0, { kind: "pair", own: 0, enemy: 0 }, 1, min);
  const played = perform(pair, 0, { kind: "play", picks: [{ index: 0 }] }, 2, min);
  const resolved = perform(played, 1, { kind: "play", picks: [] }, 3, min);
  const attached = resolved.players[0].line[0].attached.Familier!;
  assert.deepEqual(attached, { id: "V15", serial: 2, active: true });
  assert.equal(resolved.players[0].discard.filter(id => id === "V02").length, 1);
  const next = perform(perform(resolved, 0, { kind: "discard", indices: [] }, 4, min), 1, { kind: "discard", indices: [] }, 5, min);
  next.players[0].line[0].tilted = false;
  next.players[1].hand = ["N05"];
  const second = perform(next, 1, { kind: "pair", own: 1, enemy: 0 }, 6, min);
  const target = { index: 0, target: attached.serial };
  assert.deepEqual(options(second, 1), [target]);
  const end = perform(perform(second, 1, { kind: "play", picks: [target] }, 7, min), 0, { kind: "play", picks: [] }, 8, min);
  assert.equal(end.duel?.opening?.[0].stats.def, heroes.VP1.def);
  assert.equal(end.players[0].line[0].attached.Familier, undefined);
  assert.equal(end.players[0].discard.filter(id => id === "V15").length, 1);
});

test("une Arme, une Armure et un Bijou remplacent seulement l’équipement du même emplacement", () => {
  for (const [slot, replacement] of [["Arme", "R29"], ["Armure", "N19"], ["Bijou", "R21"]] as const) {
    const s = start([starterDecks[1], starterDecks[0]], 0, min);
    s.serial = 3;
    const equipped = {
      Arme: { id: "R01", serial: 1, active: true, forgeLevel: 2 },
      Armure: { id: "R02", serial: 2, active: true },
      Bijou: { id: "R06", serial: 3, active: true },
    };
    s.players[0].line[0].attached = equipped;
    s.players[0].hand = [replacement];
    const pair = perform(s, 0, { kind: "pair", own: 0, enemy: 0 }, 1, min);
    const pick = options(pair, 0).find(p => p.index === 0 && (p.target === undefined || p.target === 0))!;
    const played = perform(pair, 0, { kind: "play", picks: [pick] }, 2, min);
    const end = perform(played, 1, { kind: "play", picks: [] }, 3, min);
    assert.deepEqual(end.players[0].line[0].attached, { ...equipped, [slot]: { id: replacement, serial: 4, active: true } });
    assert.deepEqual(end.players[0].discard, [equipped[slot].id]);
  }
});

test("Nothing ever happens annule la carte adverse, pas celle de Chudus", () => {
  const s = oneCardDuel("BP7", "B24", "RP1", "R01");
  assert.equal(s.duel?.steps.find(step => step.card === "R01")?.cancelled, true);
  assert.equal(s.duel?.steps.find(step => step.card === "B24")?.cancelled, undefined);
  assert.equal(s.players[1].line[0].attached.Arme, undefined);
});

test("Headshot convertit les PV perdus sous Armure et Le jus régénère après la frappe", () => {
  const play = (armored: boolean) => {
    const s = state();
    s.players[0].line[0] = { id: "RP2", hp: heroes.RP2.hp - 2, dead: false, tilted: false,
      attached: armored ? { Armure: { id: "R02", serial: 1, active: true } } : {} };
    s.players[0].hand = ["R23"];
    const pair = perform(s, 0, { kind: "pair", own: 0, enemy: 0 }, 1, min);
    const locked = perform(pair, 0, { kind: "play", picks: [{ index: 0 }] }, 2, min);
    return perform(locked, 1, { kind: "play", picks: [] }, 3, min).duel?.steps.find(step => step.card === "R23")?.impacts;
  };
  assert.deepEqual(play(false), []);
  assert.deepEqual(play(true), [{ side: 1, hero: "RP1", delta: -2 }]);
  const juice = oneCardDuel("VP8", "V25", "RP3");
  const impacts = juice.duel!.steps.flatMap(step => step.impacts);
  assert.ok(impacts.some(x => x.hero === "VP8" && x.delta === 2));
  assert.equal(juice.players[0].line[0].regeneration, 2);
});

test("Le jus attache une Régénération aux autres porteurs de Familiers", () => {
  const list = { ...starterDecks[2], heroes: ["VP8", "VP2", "VP3"] };
  const s = start([list, starterDecks[0]], 0, min);
  s.players[0].hand = ["V25"];
  s.players[0].line[1].attached.Familier = { id: "V01", active: true, serial: 1 };
  const p = perform(s, 0, { kind: "pair", own: 0, enemy: 0 }, 1, min);
  const end = perform(perform(p, 0, { kind: "play", picks: [{ index: 0 }] }, 2, min), 1, { kind: "play", picks: [] }, 3, min);
  assert.equal(end.players[0].line[1].regeneration, 1);
  assert.equal(end.players[0].line[2].regeneration, undefined);
});

test("Le cousin affaiblit la frappe adverse pendant deux duels sans bloquer ses cartes", () => {
  let s = oneCardDuel("VP7", "V24", "RP3");
  assert.equal(s.players[1].line[0].wither, 2);
  s = perform(perform(s, 0, { kind: "discard", indices: [] }, 4, min), 1, { kind: "discard", indices: [] }, 5, min);
  s.players[1].line[0].tilted = false;
  s.players[1].hand = ["N02"];
  const pair = perform(s, 1, { kind: "pair", own: 0, enemy: 1 }, 6, min);
  assert.deepEqual(options(pair, 1), [{ index: 0 }]);
  const resolved = perform(perform(pair, 0, { kind: "play", picks: [] }, 7, min), 1, { kind: "play", picks: [] }, 8, min);
  assert.equal(resolved.duel?.opening?.[1].stats.amin, heroes.RP3.amin + 1 - 2);
  assert.equal(resolved.players[1].line[0].wither, undefined);
});

test("Bone smashing ajoute un choc direct et LA FRESQUE soigne la ligne", () => {
  const bones = oneCardDuel("RP2", "N17", "BP7");
  const strike = bones.duel!.steps.find(step => step.side === 0 && step.label.endsWith("Frappe"));
  assert.deepEqual(strike?.impacts.map(x => x.delta), [-(heroes.RP2.amin + 2 - heroes.BP7.def)]);
  assert.ok(bones.duel!.steps.some(step => step.label === "Fin du duel" && step.impacts.some(x => x.hero === "BP7" && x.delta === -1)));
  const fresco = oneCardDuel("VP2", "V23", "RP3");
  assert.ok(fresco.duel!.steps.some(step => step.impacts.some(x => x.hero === "VP2" && x.delta === 1)));
});

test("les frères d’Ophir sont exclusifs aux boosters, Ignoré protège Chudus et ses pioches chargent le prochain duel", () => {
  const brothers = withDeckSignature({ ...starterDecks[0], heroes: ["BP7", "BP8", "BP2"] });
  assert.equal(validDeck(brothers, baseCollection), false);
  assert.equal(validDeck(brothers, withBaseCollection({ BP7: 1, BP8: 1 })), true);
  const duel = (supported: boolean) => {
    const s = start([brothers, starterDecks[1]], 0, min);
    s.players[0].line[1].dead = !supported;
    s.players[0].hand = ["B04", "B17", "B41"];
    s.players[0].deck = ["B08", "B09", "B10", "B11"];
    const pair = perform(s, 0, { kind: "pair", own: 0, enemy: 0 }, 1, min);
    assert.equal(options(pair, 0).some(pick => pick.index === 2), !supported);
    return perform(perform(pair, 0, { kind: "play", picks: [{ index: 0 }, { index: 1 }] }, 2, min), 1, { kind: "play", picks: [] }, 3, min);
  };
  const supported = duel(true);
  assert.equal(supported.players[0].line[1].chudusDrawSpirit, 3);
  assert.equal(duel(false).players[0].line[1].chudusDrawSpirit, undefined);
  assert.ok(!JSON.stringify(playerView(supported, 1)).includes("B11"));
  const following = perform(perform(supported, 0, { kind: "discard", indices: [] }, 4, min), 1, { kind: "discard", indices: [] }, 5, min);
  following.players[1].line[1].id = "VP1";
  following.players[1].hand = ["V07"];
  const pair = perform(following, 1, { kind: "pair", own: 1, enemy: 1 }, 6, min);
  assert.deepEqual(options(pair, 1), [{ index: 0, target: 2 }]);
  const resolved = perform(perform(pair, 0, { kind: "play", picks: [] }, 7, min), 1, { kind: "play", picks: [] }, 8, min);
  assert.equal(resolved.duel?.opening?.[0].stats.spi, heroes.BP8.spi + 3);
  assert.equal(resolved.players[0].line[1].chudusDrawSpirit, undefined);
});

test("Hypergamy s’attache à Chadus et attire la première carte, quel que soit son type, sans annuler le reste", () => {
  const s = state();
  s.players[0].line[0].id = "BP7";
  s.players[0].line[1].id = "BP8";
  s.players[0].line[2].id = "BP2";
  s.players[1].line[0].id = "RP3";
  s.players[0].hand = ["B40", "B05"];
  s.players[1].hand = ["R06"];
  let pair = perform(s, 0, { kind: "pair", own: 0, enemy: 0 }, 1, min);
  const absent = structuredClone(pair);
  absent.players[0].line[1].dead = true;
  assert.deepEqual(options(absent, 0), [{ index: 1 }]);
  assert.deepEqual(options(pair, 0, { index: 0 }), [{ index: 1 }]);
  let end = perform(perform(pair, 0, { kind: "play", picks: [{ index: 0 }] }, 2, min), 1, { kind: "play", picks: [{ index: 0 }] }, 3, min);
  assert.equal(end.players[0].line[1].hypergamyUntil, 2);
  assert.equal(end.players[0].line[1].lastingSpirit, 1);
  assert.equal(end.players[0].line[1].chudusDrawSpirit, 1);
  assert.equal(end.duel?.steps.find(step => step.card === "R06")?.absorbed, true);
  assert.deepEqual(end.duel?.steps.find(step => step.card === "R06")?.absorption, { side: 0, hero: "BP8" });
  end = perform(perform(end, 0, { kind: "discard", indices: [] }, 4, min), 1, { kind: "discard", indices: [] }, 5, min);
  end.players[1].line[1].id = "BP5";
  end.players[0].hand = ["B01"];
  end.players[1].hand = ["B05", "B01"];
  pair = perform(end, 1, { kind: "pair", own: 1, enemy: 2 }, 6, min);
  end = perform(perform(pair, 0, { kind: "play", picks: [{ index: 0 }] }, 7, min), 1, { kind: "play", picks: [{ index: 0 }, { index: 1 }] }, 8, min);
  assert.equal(end.duel?.steps.find(step => step.card === "B05")?.absorbed, true);
  assert.equal(end.duel?.steps.filter(step => step.card === "B01" && step.cancelled).length, 0);
  assert.equal(end.players[0].line[1].lastingSpirit, 2);
  end = perform(perform(end, 0, { kind: "discard", indices: [] }, 9, min), 1, { kind: "discard", indices: [] }, 10, min);
  assert.equal(end.players[0].line[1].hypergamyUntil, undefined);
  assert.equal(end.players[0].line[1].lastingSpirit, 2);
});

test("sans héroïne, Hypergamy donne un Esprit de duel; Seethe exige la mort de Chadus", () => {
  const s = state();
  s.players[0].line[0].id = "BP8";
  s.players[0].line[1].id = "BP7";
  s.players[1].line[1].dead = true;
  s.players[1].line[2].dead = true;
  s.players[0].hand = ["B40", "B41", "B05"];
  const pair = perform(s, 0, { kind: "pair", own: 0, enemy: 0 }, 1, min);
  const end = perform(perform(pair, 0, { kind: "play", picks: [{ index: 0 }] }, 2, min), 1, { kind: "play", picks: [] }, 3, min);
  assert.equal(end.duel?.steps.find(step => step.card === "B40")?.statChanges?.[0].delta, 1);
  assert.equal(end.players[0].line[0].lastingSpirit, undefined);
  s.players[0].line[0].dead = true;
  const loss = perform(s, 0, { kind: "pair", own: 1, enemy: 0 }, 1, min);
  assert.deepEqual(options(loss, 0, { index: 1 }), [{ index: 2 }]);
  const seethe = perform(perform(loss, 0, { kind: "play", picks: [{ index: 1 }] }, 2, min), 1, { kind: "play", picks: [] }, 3, min);
  assert.equal(seethe.players[0].line[1].lastingSpirit, 3);
});

test("Hypergamy n’absorbe pas la première carte de Jarly, même si Yrsa vit en réserve", () => {
  for (const yrsaAlive of [true, false]) {
    const s = state();
    s.players[0].line[0].id = "BP8";
    s.players[1].line[0].id = "RP2";
    s.players[1].line[1].id = "RP3";
    s.players[1].line[1].dead = !yrsaAlive;
    s.players[1].line[2].dead = true;
    s.players[0].hand = ["B40"];
    s.players[1].hand = ["R06"];
    const pair = perform(s, 0, { kind: "pair", own: 0, enemy: 0 }, 1, min);
    const end = perform(perform(pair, 0, { kind: "play", picks: [{ index: 0 }] }, 2, min), 1, { kind: "play", picks: [{ index: 0 }] }, 3, min);
    const hypergamy = end.duel?.steps.find(step => step.card === "B40");
    const jarlyPlay = end.duel?.steps.find(step => step.card === "R06");
    assert.ok(hypergamy && jarlyPlay);
    assert.equal(jarlyPlay.cancelled, undefined);
    assert.equal(jarlyPlay.absorbed, undefined);
    assert.equal(hypergamy.statChanges?.find(stat => stat.stat === "spi")?.delta, yrsaAlive ? undefined : 1);
    assert.equal(end.players[0].line[0].lastingSpirit, undefined);
  }
});

test("les bonus ordinaires ne persistent pas, même quand ils modifient l’Esprit affiché", () => {
  const s = state();
  s.players[0].hand = ["N03"];
  const pair = perform(s, 0, { kind: "pair", own: 0, enemy: 0 }, 1, min);
  const end = perform(perform(pair, 0, { kind: "play", picks: [{ index: 0 }] }, 2, min), 1, { kind: "play", picks: [] }, 3, min);
  assert.ok(end.duel?.steps.find(step => step.card === "N03")?.statChanges?.some(stat => stat.stat === "spi" && stat.delta === 2));
  const next = perform(perform(end, 0, { kind: "discard", indices: [] }, 4, min), 1, { kind: "discard", indices: [] }, 5, min);
  next.players[0].line[0].tilted = false;
  const newPair = perform(next, 1, { kind: "pair", own: 1, enemy: 0 }, 6, min);
  const result = perform(perform(newPair, 0, { kind: "play", picks: [] }, 7, min), 1, { kind: "play", picks: [] }, 8, min);
  assert.equal(result.duel?.opening?.[0].stats.spi, heroes.BP1.spi);
});

test("Veille de la portée soigne le gardien et ses alliés accompagnés si la frappe est bloquée", () => {
  const s = start([starterDecks[2], starterDecks[1]], 0, min);
  const [duelist, bonded, alone] = s.players[0].line;
  for (const fighter of [duelist, bonded, alone]) fighter.hp -= 2;
  bonded.attached.Familier = { id: "V15", serial: 1, active: true };
  duelist.attached.Familier = { id: "V01", serial: 2, active: true };
  s.players[0].hand = ["V14"];
  const pair = perform(s, 0, { kind: "pair", own: 0, enemy: 0 }, 1, min);
  const end = perform(perform(pair, 0, { kind: "play", picks: [{ index: 0 }] }, 2, min), 1, { kind: "play", picks: [] }, 3, min);
  const healing = end.duel?.steps.find(step => step.label === "Fin du duel")?.impacts.filter(impact => impact.delta > 0);
  assert.deepEqual(healing?.map(impact => impact.hero), [duelist.id, bonded.id]);
});

test("Miloudi appelle le Familier le plus proche sans exposer la carte et supporte la pioche masquée du simulateur", () => {
  const call = (deck: string[]) => {
    const s = state();
    s.players[0].line[0].id = "VP7";
    s.players[0].line[0].hp = 10;
    s.players[0].deck = deck;
    s.players[0].hand = [];
    s.players[1].line[0].id = "VP2";
    s.players[0].line[0].attached.Armure = { id: "R02", serial: 1, active: true };
    s.players[0].line[0].attached.Familier = { id: "V01", serial: 2, active: true };
    const pair = perform(s, 0, { kind: "pair", own: 0, enemy: 0 }, 1, min);
    return perform(perform(pair, 0, { kind: "play", picks: [] }, 2, min), 1, { kind: "play", picks: [] }, 3, min);
  };
  const end = call(["V11", "V15", "N01"]);
  assert.deepEqual(end.players[0].hand, ["V15"]);
  assert.equal(end.players[0].line[0].hp, 11);
  assert.ok(!JSON.stringify(playerView(end, 1)).includes("V15"));
  assert.deepEqual(call(["", ""]).players[0].hand, []);
});

test("les passifs supplémentaires sont réservés aux six héros de booster", () => {
  assert.deepEqual(Object.keys(heroes).filter(reservePassive), ["BP7", "BP8", "RP4", "RP5", "VP7", "VP8"]);
  assert.ok(starterDecks.every(deck => deck.heroes.every(id => !reservePassive(id))));
  assert.ok(heroPassive("BP8").includes(reservePassive("BP8")!));
  const duel = (lead: string, reserve: string) => {
    const s = state();
    s.turn = 2;
    Object.assign(s.players[0].line[0], { id: lead, hp: 13 });
    s.players[0].line[1].id = reserve;
    s.players[0].hand = [];
    s.players[0].deck = ["N01", "B08", "B10", "B01"];
    const paired = perform(s, 0, { kind: "pair", own: 0, enemy: 0 }, 1, min);
    return perform(perform(paired, 0, { kind: "play", picks: [] }, 2, min), 1, { kind: "play", picks: [] }, 3, min);
  };
  const chudus = duel("BP7", "BP8");
  assert.deepEqual(chudus.players[0].hand, ["B08"]);
  assert.equal(chudus.players[0].line[1].chudusDrawSpirit, 1);
  assert.ok(chudus.duel?.steps.some(step => step.label === "Chudus · Marque-page" && step.draws === 1));
  assert.ok(!JSON.stringify(playerView(chudus, 1)).includes("B08"));
  const starter = duel("BP1", "BP2");
  assert.deepEqual(starter.players[0].hand, []);
  assert.equal(starter.players[0].line[1].chudusDrawSpirit, undefined);
});

test("l’Ordre de Runa renforce la Défense d’un duelliste équipé sans consommer son Armure", () => {
  const end = (reserve: string, turn: number, armored = true) => {
    const s = start([starterDecks[1], starterDecks[0]], 0, min);
    s.turn = turn;
    s.players[0].line[1].id = reserve;
    if (armored) s.players[0].line[0].attached.Armure = { id: "R38", serial: 1, active: true };
    const pair = perform(s, 0, { kind: "pair", own: 0, enemy: 0 }, 1, min);
    return perform(perform(pair, 0, { kind: "play", picks: [] }, 2, min), 1, { kind: "play", picks: [] }, 3, min);
  };
  const reinforced = end("RP5", 1);
  assert.equal(reinforced.duel?.opening?.[0].stats.def, heroes.RP1.def + 2);
  assert.equal(end("RP5", 2).duel?.opening?.[0].stats.def, heroes.RP1.def + 1);
  assert.equal(end("RP2", 1).duel?.opening?.[0].stats.def, heroes.RP1.def + 1);
  assert.equal(end("RP5", 1, false).duel?.opening?.[0].stats.def, heroes.RP1.def);
  assert.deepEqual(reinforced.players[0].line[0].attached.Armure, { id: "R38", serial: 1, active: true });
});
