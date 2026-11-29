import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";
import { starterDecks } from "../src/lib/catalog";
import { perform, start, type State } from "../src/lib/engine";

test("les missions progressent sur les duels terminés et ne créditent chaque récompense qu’une fois", async ({ page, request, browserName }) => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  test.skip(!url || !["127.0.0.1", "localhost", "[::1]"].includes(new URL(url).hostname), "Supabase local uniquement");
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY, anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !serviceKey || !anonKey) throw Error("Configurez les clés Supabase locales pour les missions.");
  const options = { auth: { autoRefreshToken: false, persistSession: false } };
  const db = createClient(url, serviceKey, options);
  const password = "local-test-password-123";
  const tag = randomBytes(5).toString("hex");
  const players: string[] = [];

  function checked<T extends { data: unknown; error: { message: string } | null }>(result: T): T["data"] {
    if (result.error) throw Error(result.error.message);
    return result.data;
  }

  async function createPlayer(side: string) {
    const pseudo = `Missions${side}${tag}`, email = `${pseudo.toLowerCase()}@identifiant.faction.invalid`;
    const { user } = checked(await db.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { pseudo } }));
    players.push(user!.id);
    const client = createClient(url!, anonKey!, options);
    const { session } = checked(await client.auth.signInWithPassword({ email, password }));
    const call = async (data: object) => {
      const response = await request.post("/api/game", { headers: { authorization: `Bearer ${session!.access_token}` }, data });
      expect(response.ok()).toBe(true);
      return response.json();
    };
    await call({ op: "profile" });
    return { id: user!.id, email, client, call };
  }

  function stateWithDuel() {
    const now = Date.now(), rng = () => 0;
    let state = start([starterDecks[0], starterDecks[1]], now, rng, 0);
    state = perform(state, 0, { kind: "pair", own: 0, enemy: 0 }, now, rng);
    state = perform(state, 0, { kind: "play", picks: [] }, now, rng);
    return perform(state, 1, { kind: "play", picks: [] }, now, rng);
  }

  try {
    const alice = await createPlayer("A"), bob = await createPlayer("B");
    const caseProfile = async (coins: number, boosters: number, play: number, win: number) => {
      const { profile } = await alice.call({ op: "profile" });
      expect(profile).toMatchObject({ coins, boosters, missions: [
        { id: "play", title: "Jouer 3 parties", goal: 3, reward_boosters: 1, progress: play },
        { id: "win", title: "Gagner 2 parties", goal: 2, reward_coins: 5, progress: win },
      ] });
      for (const mission of profile.missions) {
        if (mission.progress === mission.goal) {
          expect(mission.completed_at).toEqual(expect.any(String));
          expect(mission.rewarded_at).toBe(mission.completed_at);
        } else {
          expect(mission.completed_at).toBeNull();
          expect(mission.rewarded_at).toBeNull();
        }
      }
      return profile.missions;
    };
    const close = async (match: string, next: State, expected = 0) =>
      checked(await db.rpc("faction_match", { actor: alice.id, match_id: match, expected, next_state: next }));
    const insert = async (mode: "private" | "combat", state: State) =>
      checked(await db.from("matches").insert({ mode, p0: alice.id, p1: bob.id, deck0: starterDecks[0], deck1: starterDecks[1], state })
        .select("id").single())!.id as string;

    await caseProfile(0, 0, 0, 0);
    const now = Date.now(), noDuel = start([starterDecks[0], starterDecks[1]], now, () => 0);
    const early = await insert("private", noDuel);
    expect(await close(early, perform(noDuel, 1, { kind: "resign" }, now, () => 0))).toBe(true);
    await caseProfile(5, 1, 0, 0);

    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto("/");
    await page.getByLabel("Identifiant").fill(alice.email);
    await page.getByLabel("Mot de passe").fill(password);
    await page.getByRole("button", { name: "Se connecter", exact: true }).click();
    const rail = page.getByRole("complementary", { name: "Progression" });
    const playRow = rail.getByRole("listitem").filter({ hasText: "Jouer 3 parties" });
    const winRow = rail.getByRole("listitem").filter({ hasText: "Gagner 2 parties" });
    await expect(playRow).toContainText("0/3");
    await expect(winRow).toContainText("0/2");
    await expect(playRow).toHaveCSS("background-color", "rgb(63, 34, 0)");
    await expect(playRow).toHaveCSS("height", "52px");

    const { code } = await alice.call({ op: "create", deckId: "B" });
    const { match } = await bob.call({ op: "join", deckId: "R", code });
    const dialog = page.getByRole("dialog", { name: "Arène · Partie privée" });
    await expect(dialog).toBeVisible();
    const open = await alice.call({ op: "view", id: match });
    const duel = stateWithDuel();
    expect(duel.duelHistory).toHaveLength(1);
    const victory = perform(duel, 1, { kind: "resign" }, Date.now(), () => 0);
    const closes = await Promise.all([close(match, victory, open.version), close(match, victory, open.version)]);
    expect(closes.sort()).toEqual([false, true]);
    expect(await close(match, victory, open.version + 1)).toBe(false);
    const panel = page.getByRole("region", { name: "Bilan du combat" });
    await expect(panel.getByRole("heading", { name: "Victoire !" })).toBeVisible();
    await panel.getByRole("button", { name: "Menu", exact: true }).click();
    await expect(playRow).toContainText("1/3");
    await expect(winRow).toContainText("1/2");
    const evidence = process.env.FACTION_MISSIONS_EVIDENCE;
    if (evidence) await page.screenshot({ path: `${evidence}/missions-${browserName}.png` });
    await caseProfile(10, 1, 1, 1);

    const draw = { ...victory, winner: "draw", reason: "Forfait : délais expirés" } as const;
    const publicMatch = await insert("combat", duel);
    await expect(page.getByRole("dialog", { name: "Arène · Combat", exact: true })).toBeVisible();
    expect(await close(publicMatch, draw, 1)).toBe(false);
    await caseProfile(10, 1, 1, 1);
    expect(await close(publicMatch, draw)).toBe(true);
    await expect(panel.getByRole("heading", { name: "Égalité" })).toBeVisible();
    await panel.getByRole("button", { name: "Menu", exact: true }).click();
    await caseProfile(10, 1, 2, 1);
    const { profile: other } = await bob.call({ op: "profile" });
    expect(other.missions.map((m: { progress: number }) => m.progress)).toEqual([2, 0]);

    const perfect = { ...victory, reason: "Forfait : délais expirés" };
    const finalMatch = await insert("private", stateWithDuel());
    await expect(dialog).toBeVisible();
    expect(await close(finalMatch, perfect)).toBe(true);
    await expect(panel.getByRole("heading", { name: "Victoire !" })).toBeVisible();
    await panel.getByRole("button", { name: "Menu", exact: true }).click();
    await expect(playRow).toHaveCSS("background-color", "rgb(220, 9, 1)");
    await expect(winRow).toContainText("Récompense reçue");
    const rows = await rail.getByRole("listitem").evaluateAll(items => items.map(item => {
      const row = item.getBoundingClientRect();
      return { height: row.height, bottom: row.bottom, top: row.top,
        contained: [...item.querySelectorAll("strong, .mission-status > span:not(.sr-only), progress")].every(child => {
          const box = child.getBoundingClientRect();
          return box.top >= row.top - .5 && box.bottom <= row.bottom + .5;
        }) };
    }));
    for (const [i, row] of rows.entries()) {
      expect(row).toMatchObject({ height: 52, contained: true });
      if (i) expect(row.top).toBeGreaterThanOrEqual(rows[i - 1].bottom - .5);
    }
    await expect(winRow).toHaveCSS("background-color", "rgb(26, 26, 26)");
    const rewards = await caseProfile(25, 2, 3, 2);
    expect(await close(await insert("combat", duel), victory)).toBe(true);
    expect(await caseProfile(30, 2, 3, 2)).toEqual(rewards);

    const ownRows = checked(await alice.client.from("player_missions").select("player_id,mission_id,progress"));
    expect(ownRows).toEqual(expect.arrayContaining([
      { player_id: alice.id, mission_id: "play", progress: 3 },
      { player_id: alice.id, mission_id: "win", progress: 2 },
    ]));
    expect(ownRows).toHaveLength(2);
    expect(checked(await bob.client.from("player_missions").select("player_id").eq("player_id", alice.id))).toEqual([]);
    expect((await alice.client.from("player_missions").update({ progress: 99 }).eq("player_id", alice.id)).error?.code).toBe("42501");
    expect((await bob.client.from("player_missions").insert({ player_id: bob.id, mission_id: "win", progress: 2 })).error?.code).toBe("42501");
    expect((await request.post("/api/game", { data: { op: "profile" } })).status()).toBe(401);

    await page.reload();
    await expect(playRow).toContainText("Récompense reçue");
    await expect(winRow).toContainText("Récompense reçue");
    await expect(winRow).toHaveCSS("background-color", "rgb(26, 26, 26)");
  } finally {
    await Promise.all(players.map(id => db.auth.admin.deleteUser(id)));
  }
});
