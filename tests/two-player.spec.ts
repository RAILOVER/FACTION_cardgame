import { test, expect, type Page } from "@playwright/test";

test("deux joueurs : duel privé, file publique, classement et économie", async ({ browser }) => {
  const a = await browser.newContext(), b = await browser.newContext();
  const first = await a.newPage(), second = await b.newPage();
  const tag = Date.now().toString(36);
  const evidence = process.env.FACTION_EVIDENCE;
  async function register(page: Page, label: string) {
    await page.goto("/");
    await page.getByRole("button", { name: "Pas encore de compte ? S’inscrire" }).click();
    await page.getByLabel("Identifiant").fill(label);
    await page.getByLabel("Mot de passe").fill("local-test-password-123");
    await page.getByRole("button", { name: "Créer un compte", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Arène" })).toBeVisible({ timeout: 15000 });
  }
  await Promise.all([register(first, `A${tag}`), register(second, `B${tag}`)]);
  await first.getByRole("button", { name: "Déconnexion" }).click();
  await expect(first.getByRole("heading", { name: "Entrer dans l’arène" })).toBeVisible();
  if (evidence) await first.screenshot({ path: `${evidence}-login.png`, fullPage: true });
  await first.getByLabel("Identifiant").fill(`a${tag}`);
  await first.getByLabel("Mot de passe").fill("local-test-password-123");
  await first.getByRole("button", { name: "Se connecter", exact: true }).click();
  await expect(first.getByRole("heading", { name: "Arène" })).toBeVisible();
  if (evidence) await first.getByRole("navigation", { name: "Menu principal" }).screenshot({ path: `${evidence}-menu.png` });
  await first.getByRole("button", { name: "Collection", exact: true }).click();
  const art = first.locator(".catalog .art");
  await expect(art).toHaveCount(103);
  const collectionHero = art.first();
  await expect(collectionHero).toHaveAttribute("src", "/cards/BP1.webp");
  await expect.poll(() => art.evaluateAll(images => images.slice(0, 12).map(img => (img as HTMLImageElement).naturalWidth))).toEqual(Array(12).fill(744));
  if (evidence) {
    await first.getByRole("heading", { name: "Collection" }).evaluate(heading => heading.scrollIntoView({ block: "start" }));
    await art.evaluateAll(images => Promise.all(images.slice(0, 12).map(img => (img as HTMLImageElement).decode())));
    await first.screenshot({ path: `${evidence}-collection.png` });
  }
  await first.getByRole("button", { name: "Decks", exact: true }).click();
  await first.getByLabel("Nom du deck").fill("Mon équipe");
  await first.getByRole("button", { name: "Enregistrer" }).click();
  await expect(first.getByRole("button", { name: "Supprimer" })).toBeVisible();
  await first.getByRole("button", { name: "Jouer", exact: true }).click();
  await first.getByLabel("Votre deck").selectOption({ label: "Mon équipe" });
  await second.getByLabel("Votre deck").selectOption("R");
  await first.getByRole("button", { name: "Partie privée", exact: true }).click();
  await first.getByRole("button", { name: "Créer un salon" }).click();
  const code = await first.getByTestId("lobby-code").innerText();
  await second.getByRole("button", { name: "Partie privée", exact: true }).click();
  await second.getByLabel("Code du salon").fill(code);
  await second.getByRole("button", { name: "Rejoindre", exact: true }).click();
  for (const page of [first, second]) await expect(page.getByRole("heading", { name: "Tour 1", exact: true })).toBeVisible();
  const portraits = first.locator(".fighter .art");
  await expect(portraits).toHaveCount(6);
  await expect(portraits.first()).toHaveAttribute("src", /-arena\.webp$/);
  await expect.poll(() => portraits.evaluateAll(images => images.map(img => (img as HTMLImageElement).naturalHeight))).toEqual(Array(6).fill(960));
  const active = await first.getByText("Votre initiative", { exact: true }).isVisible() ? first : second;
  await active.getByLabel("Votre ligne").getByRole("button").first().click();
  await active.getByLabel("Ligne adverse").getByRole("button").first().click();
  await active.getByRole("button", { name: "Confirmer le duel" }).click();
  for (const page of [first, second]) {
    await expect(page.getByRole("heading", { name: "Cartes du duel" })).toBeVisible();
    await expect(page.locator(".hand .card")).toHaveCount(5);
    await page.locator(".hand-pick").first().click();
    await expect(page.locator('.hand-slot[data-selected="true"]')).toHaveCount(1);
    await page.getByRole("button", { name: "Verrouiller les cartes" }).click();
  }
  for (const page of [first, second]) {
    await expect(page.getByRole("heading", { name: "Résolution en N" })).toBeVisible();
    await expect(page.locator(".duel-timeline .card-flip")).toHaveCount(2);
    await expect(page.locator(".duel-timeline .impact").first()).toContainText(/PV/);
    await expect(page.locator(".fighter.tilted")).toHaveCount(2);
  }
  if (evidence) {
    await first.locator(".duel-timeline li").last().evaluate(e => Promise.allSettled(e.getAnimations().map(a => a.finished)));
    await first.screenshot({ path: `${evidence}-duel.png`, fullPage: true });
    const desktop = first.viewportSize()!;
    await first.setViewportSize({ width: 844, height: 390 });
    await expect(first.locator(".hand").first()).toBeVisible();
    expect(await first.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(844);
    await first.screenshot({ path: `${evidence}-landscape.png`, fullPage: true });
    await first.setViewportSize(desktop);
  }
  for (const page of [first, second]) await page.getByRole("button", { name: "Garder la main" }).click();
  await expect(first.getByRole("heading", { name: "Tour 2", exact: true })).toBeVisible();
  await first.reload();
  await expect(first.getByRole("heading", { name: "Tour 2", exact: true })).toBeVisible();
  if (process.env.FACTION_SCREENSHOT) await first.screenshot({ path: process.env.FACTION_SCREENSHOT, fullPage: true });
  async function finish() {
    await second.getByRole("button", { name: "Abandonner", exact: true }).click();
    await second.getByRole("button", { name: "Confirmer l’abandon" }).click();
    await expect(first.getByRole("heading", { name: "Victoire" })).toBeVisible();
    await expect(second.getByRole("heading", { name: "Défaite" })).toBeVisible();
    await Promise.all([first, second].map(page => page.getByRole("button", { name: "Retour à l’accueil" }).click()));
  }
  await finish();
  await first.getByRole("button", { name: "Classement", exact: true }).click();
  await expect(first.getByRole("row").filter({ hasText: `A${tag}` })).toContainText("1");
  await first.getByRole("button", { name: "Boosters", exact: true }).click();
  await expect(first.getByText("1 booster(s) gratuit(s) · 5 épées")).toBeVisible();
  await first.getByRole("button", { name: "Ouvrir un booster gratuit" }).click();
  await expect(first.getByRole("heading", { name: "Carte obtenue" })).toBeVisible();
  await expect(first.locator(".draw .card-flip .card")).toHaveCount(1);
  if (evidence) {
    await first.locator(".draw .card-flip").evaluate(e => Promise.allSettled(e.getAnimations().map(a => a.finished)));
    await first.screenshot({ path: `${evidence}-booster.png`, fullPage: true });
  }
  await expect(first.getByText("0 booster(s) gratuit(s) · 5 épées")).toBeVisible();
  await first.getByRole("button", { name: "Jouer", exact: true }).click();
  for (let i = 0; i < 3; i++) {
    await first.getByRole("button", { name: "Combat", exact: true }).click();
    await expect(first.getByText(/En file « Combat »/)).toBeVisible();
    await second.getByRole("button", { name: "Combat", exact: true }).click();
    await finish();
  }
  await first.getByRole("button", { name: "Boosters", exact: true }).click();
  await expect(first.getByText("0 booster(s) gratuit(s) · 20 épées")).toBeVisible();
  await first.getByRole("button", { name: "Acheter et ouvrir · 20 épées" }).click();
  await expect(first.getByText("0 booster(s) gratuit(s) · 0 épées")).toBeVisible();
  await second.getByRole("button", { name: "Boosters", exact: true }).click();
  await expect(second.getByText("1 booster(s) gratuit(s) · 0 épées")).toBeVisible();
  await Promise.all([a.close(),b.close()]);
});
