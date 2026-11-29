import assert from "node:assert/strict";
import { test } from "node:test";
import { parseFriendCommand } from "../src/lib/friends";

const id = "2e62d48c-1e1e-48d0-baf7-19534d620ec1";

test("la recherche normalise le pseudo sans accepter de caractères de recherche générique", () => {
  assert.deepEqual(parseFriendCommand({ action: "search", term: "  Ｅloïse " }), { action: "search", term: "Eloïse" });
  assert.equal(parseFriendCommand({ action: "search", term: "%_" }), null);
  assert.equal(parseFriendCommand({ action: "search", term: "L".repeat(25) }), null);
});

test("l’identité de l’acteur n’est jamais lue dans les commandes sociales", () => {
  assert.deepEqual(parseFriendCommand({ action: "accept", target: id, actor: id }), { action: "accept", target: id });
  assert.deepEqual(parseFriendCommand({ action: "heartbeat", target: id }), { action: "heartbeat" });
  assert.equal(parseFriendCommand({ action: "accept", target: 1 }), null);
  assert.equal(parseFriendCommand({ action: "upsert", requester: id, status: "accepted" }), null);
});

test("les invitations exigent un identifiant de deck et ne prennent pas de code de salon du client", () => {
  assert.deepEqual(parseFriendCommand({ action: "invite", target: id, deckId: "B", code: "DEADBEEF" }),
    { action: "invite", target: id, deckId: "B" });
  assert.deepEqual(parseFriendCommand({ action: "joinInvite", target: id, deckId: id }),
    { action: "joinInvite", target: id, deckId: id });
  assert.equal(parseFriendCommand({ action: "joinInvite", target: id }), null);
  assert.equal(parseFriendCommand({ action: "invite", target: id, deckId: "__proto__" }), null);
});
