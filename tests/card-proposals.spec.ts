import { randomBytes } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";

async function register(page: Page, name: string) {
  await page.goto("/");
  await page.getByRole("button", { name: "Pas encore de compte ? S’inscrire" }).click();
  await page.getByLabel("Identifiant").fill(name);
  await page.getByLabel("Mot de passe").fill("local-test-password-123");
  await page.getByRole("button", { name: "Créer un compte", exact: true }).click();
  await page.getByRole("button", { name: "J’ai noté ce code" }).click();
  await page.getByRole("button", { name: "Créateur de cartes" }).click();
}

test("les joueurs envoient des propositions privées et seul le mot de passe ouvre la modération", async ({ browser, page: admin }) => {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) throw Error("Configurez ADMIN_PASSWORD pour le scénario local de modération.");
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!anonKey) throw Error("Configurez NEXT_PUBLIC_SUPABASE_ANON_KEY pour vérifier les droits Supabase.");
  const tag = Date.now().toString(36), author = `Auteur${tag}`, other = `Invité${tag}`;
  const hero = `Veilleuse ${tag}`, gear = `Lame ${tag}`;
  const evidence = process.env.FACTION_PROPOSAL_EVIDENCE;
  const firstContext = await browser.newContext(), secondContext = await browser.newContext();
  const first = await firstContext.newPage(), second = await secondContext.newPage();
  try {
    await Promise.all([register(first, author), register(second, other)]);
    await first.getByLabel("Nom de la carte").fill(hero);
    await first.getByRole("combobox", { name: "Faction", exact: true }).selectOption("V");
    await first.getByRole("combobox", { name: "Type de carte" }).selectOption("Héros");
    await first.getByRole("combobox", { name: "Rareté" }).selectOption("ultra");
    await first.getByRole("checkbox", { name: "Esprit", exact: true }).check();
    await first.getByLabel("Jaguar", { exact: true }).check();
    await first.getByLabel("Prêtre", { exact: true }).check();
    await first.getByLabel("Points de vie", { exact: true }).fill("12");
    await first.getByLabel("Texte d’effet").fill("En défense, gagnez +1 Esprit.");
    await first.getByLabel("Texte d’ambiance (facultatif)").fill("Le seuil veille.");
    await first.getByLabel("Illustration (facultative)").setInputFiles("public/ui/decks.webp");
    const preview = first.getByLabel("Aperçu de la carte");
    await expect(preview.locator(".card-name")).toHaveText(hero);
    await expect.poll(() => preview.locator(".art").evaluate((img: HTMLImageElement) =>
      img.complete && img.naturalWidth > 0)).toBe(true);
    await expect(preview.locator(".art")).toHaveAttribute("src", /^data:image\/webp;base64,/);
    await first.getByLabel("Illustration (facultative)").setInputFiles([]);
    await expect(preview.getByText("Sans illustration")).toBeVisible();
    await first.getByLabel("Illustration (facultative)").setInputFiles("public/ui/decks.webp");
    await expect.poll(() => preview.locator(".art").evaluate((img: HTMLImageElement) =>
      img.complete && img.naturalWidth > 0)).toBe(true);
    await expect(preview.getByRole("img", { name: "Race : Esprit · Jaguar" })).toBeVisible();
    if (evidence) await first.screenshot({ path: `${evidence}-creator.png`, fullPage: true });
    await first.getByRole("button", { name: "Envoyer la proposition" }).click();
    const mine = first.getByRole("region", { name: "Mes propositions" });
    await expect(mine.getByRole("heading", { name: hero })).toBeVisible();
    await expect(mine.getByText("En attente", { exact: true })).toBeVisible();

    const theirs = second.getByRole("region", { name: "Mes propositions" });
    await expect(theirs.getByText("Aucune proposition pour le moment.")).toBeVisible();
    await second.getByLabel("Nom de la carte").fill(gear);
    await second.getByRole("combobox", { name: "Faction", exact: true }).selectOption("R");
    await second.getByRole("combobox", { name: "Type de carte" }).selectOption("Objet");
    await second.getByRole("combobox", { name: "Emplacement" }).selectOption("Arme");
    await second.getByLabel("Texte d’effet").fill("+1 Attaque.");
    await second.getByRole("button", { name: "Envoyer la proposition" }).click();
    await expect(theirs.getByRole("heading", { name: gear })).toBeVisible();
    await expect(theirs.getByRole("heading", { name: hero })).toHaveCount(0);

    const direct = await second.evaluate(async key => {
      const sessionKey = Object.keys(localStorage).find(key => /^sb-.*-auth-token$/.test(key))!;
      const token = JSON.parse(localStorage.getItem(sessionKey)!).access_token;
      const select = performance.getEntriesByType("resource").find(entry => entry.name.includes("/rest/v1/card_proposals?"))!;
      const endpoint = new URL("/rest/v1/card_proposals", select.name);
      const auth = { apikey: key, Authorization: `Bearer ${token}` };
      const rows = await fetch(endpoint, { headers: auth });
      if (!rows.ok) return { status: rows.status, names: [], write: false };
      const proposals = await rows.json();
      endpoint.searchParams.set("id", `eq.${proposals[0].id}`);
      const write = await fetch(endpoint, { method: "PATCH", headers: { ...auth, "Content-Type": "application/json" }, body: JSON.stringify({ status: "accepted" }) });
      return { status: rows.status, names: proposals.map((p: { name: string }) => p.name), write: write.ok };
    }, anonKey);
    expect(direct).toEqual({ status: 200, names: [gear], write: false });
    expect((await second.request.get("/api/admin/proposals")).status()).toBe(401);
    expect((await second.request.patch("/api/admin/proposals", { data: { status: "accepted" } })).status()).toBe(401);

    await admin.goto("/admin");
    const { hostname, origin } = new URL(admin.url());
    if (["localhost", "127.0.0.1", "[::1]"].includes(hostname)) {
      const source = `2001:db8:${Array.from({ length: 6 }, () => randomBytes(2).toString("hex")).join(":")}`;
      await admin.route(`${origin}/api/admin/proposals`, route => {
        const request = route.request();
        return request.method() === "POST"
          ? route.continue({ headers: { ...request.headers(), "x-vercel-forwarded-for": source } })
          : route.continue();
      });
    }
    const login = admin.getByLabel("Mot de passe administrateur");
    await login.fill("incorrect-local-fixture");
    await admin.getByRole("button", { name: "Ouvrir l’administration" }).click();
    await expect(admin.getByRole("main").getByRole("alert")).toHaveText("Mot de passe incorrect.");
    await expect(admin.getByRole("article")).toHaveCount(0);
    await login.fill(password);
    await admin.getByRole("button", { name: "Ouvrir l’administration" }).click();
    const review = admin.getByRole("article", { name: hero, exact: true });
    const otherReview = admin.getByRole("article", { name: gear, exact: true });
    await expect(review).toContainText(author);
    await expect(otherReview).toContainText(other);
    await expect.poll(() => review.locator(".art").evaluate((img: HTMLImageElement) =>
      img.complete && img.naturalWidth > 0)).toBe(true);
    if (evidence) await admin.screenshot({ path: `${evidence}-admin.png` });
    await admin.getByRole("combobox", { name: "Faction", exact: true }).selectOption("V");
    await expect(otherReview).toHaveCount(0);
    await expect(review).toBeVisible();
    await review.getByRole("combobox", { name: "Décision" }).selectOption("to_revise");
    await review.getByLabel("Commentaire").fill("Préciser quand le bonus s’applique.");
    await review.getByRole("button", { name: "Enregistrer la décision" }).click();
    await expect(review.getByText("À réviser", { exact: true })).toBeVisible();
    await admin.getByRole("button", { name: "Fermer la session" }).click();
    await expect(login).toBeVisible();
    expect((await admin.request.get("/api/admin/proposals")).status()).toBe(401);

    await first.reload();
    await first.getByRole("button", { name: "Créateur de cartes" }).click();
    await expect(mine.getByText("À réviser", { exact: true })).toBeVisible();
    await expect(mine.getByText("Commentaire : Préciser quand le bonus s’applique.")).toBeVisible();
  } finally {
    await Promise.all([firstContext.close(), secondContext.close()]);
  }
});
