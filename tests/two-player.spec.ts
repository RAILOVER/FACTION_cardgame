import { test, expect, type Page } from "@playwright/test";

test("deux joueurs : duel privé, file publique, classement et économie", async ({ browser }) => {
  const a = await browser.newContext(), b = await browser.newContext();
  const first = await a.newPage(), second = await b.newPage();
  const tag = Date.now().toString(36);
  async function register(page: Page, label: string) {
    await page.goto("/");
    await page.getByRole("button", { name: "Pas encore de compte ? S’inscrire" }).click();
    await page.getByLabel("Pseudo").fill(label);
    await page.getByLabel("Adresse e-mail").fill(`${label}@example.com`);
    await page.getByLabel("Mot de passe").fill("local-test-password-123");
    await page.getByRole("button", { name: "Créer un compte", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Arène" })).toBeVisible({ timeout: 15000 });
  }
  await Promise.all([register(first, `A${tag}`), register(second, `B${tag}`)]);
  await first.getByRole("button", { name: "Decks", exact: true }).click();
  await first.getByLabel("Nom du deck").fill("Mon équipe");
  await first.getByRole("button", { name: "Enregistrer" }).click();
  await expect(first.getByRole("button", { name: "Supprimer" })).toBeVisible();
  await first.getByRole("button", { name: "Jouer", exact: true }).click();
  await first.getByLabel("Votre deck").selectOption({ label: "Mon équipe" });
  await second.getByLabel("Votre deck").selectOption("R");
  await first.getByRole("button", { name: "Créer un salon" }).click();
  const code = await first.getByTestId("lobby-code").innerText();
  await second.getByLabel("Code du salon").fill(code);
  await second.getByRole("button", { name: "Rejoindre", exact: true }).click();
  for (const page of [first, second]) await expect(page.getByRole("heading", { name: "Tour 1", exact: true })).toBeVisible();
  const active = await first.getByText("Votre initiative", { exact: true }).isVisible() ? first : second;
  await active.getByLabel("Votre ligne").getByRole("button").first().click();
  await active.getByLabel("Ligne adverse").getByRole("button").first().click();
  await active.getByRole("button", { name: "Confirmer le duel" }).click();
  for (const page of [first, second]) {
    await expect(page.getByRole("heading", { name: "Cartes du duel" })).toBeVisible();
    await page.getByRole("button", { name: "Passer", exact: true }).click();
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
  await expect(first.getByText("1 booster(s) gratuit(s) · 5 pièces")).toBeVisible();
  await first.getByRole("button", { name: "Ouvrir un booster gratuit" }).click();
  await expect(first.getByRole("heading", { name: "Carte obtenue" })).toBeVisible();
  await expect(first.getByText("0 booster(s) gratuit(s) · 5 pièces")).toBeVisible();
  await first.getByRole("button", { name: "Jouer", exact: true }).click();
  for (let i = 0; i < 3; i++) {
    await first.getByRole("button", { name: "Combat", exact: true }).click();
    await expect(first.getByText(/En file « Combat »/)).toBeVisible();
    await second.getByRole("button", { name: "Combat", exact: true }).click();
    await finish();
  }
  await first.getByRole("button", { name: "Boosters", exact: true }).click();
  await expect(first.getByText("0 booster(s) gratuit(s) · 20 pièces")).toBeVisible();
  await first.getByRole("button", { name: "Acheter et ouvrir · 20 pièces" }).click();
  await expect(first.getByText("0 booster(s) gratuit(s) · 0 pièces")).toBeVisible();
  await second.getByRole("button", { name: "Boosters", exact: true }).click();
  await expect(second.getByText("1 booster(s) gratuit(s) · 0 pièces")).toBeVisible();
  await Promise.all([a.close(),b.close()]);
});
