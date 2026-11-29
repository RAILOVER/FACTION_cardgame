import { randomBytes } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";

test("deux amis gèrent leurs demandes, se voient en ligne et se rejoignent en privé", async ({ browser, request }) => {
  const anonymous = await request.post("/api/friends", { data: { action: "list" } });
  expect(anonymous.status()).toBe(401);
  const tag = randomBytes(5).toString("hex");
  const host = `AmiA${tag}`, guest = `AmiB${tag}`;
  const one = await browser.newContext(), two = await browser.newContext();
  const first = await one.newPage(), second = await two.newPage();
  async function signup(page: Page, name: string) {
    await page.goto("/");
    await page.getByRole("button", { name: "Pas encore de compte ? S’inscrire" }).click();
    await page.getByLabel("Identifiant").fill(name);
    await page.getByLabel("Mot de passe").fill("local-test-password-123");
    await page.getByRole("button", { name: "Créer un compte", exact: true }).click();
    await page.getByRole("button", { name: "J’ai noté ce code" }).click();
    await expect(page.getByText("Aucun ami pour le moment.")).toBeVisible();
  }
  try {
    await Promise.all([signup(first, host), signup(second, guest)]);
    const friends = (page: Page) => page.getByRole("region", { name: "Amis", exact: true });
    const add = async () => {
      await friends(first).getByLabel("Pseudo d’un joueur").fill(guest.toUpperCase());
      await friends(first).getByRole("button", { name: "Rechercher" }).click();
      await friends(first).getByRole("button", { name: `Ajouter ${guest} comme ami` }).click();
      await expect(friends(first).getByRole("list", { name: "Demandes d’amitié" })).toContainText("Demande envoyée");
    };
    await add();
    await friends(second).getByRole("button", { name: `Refuser la demande de ${host}` }).click({ timeout: 15_000 });
    await expect(friends(first).getByRole("list", { name: "Demandes d’amitié" })).toContainText("Demande refusée", { timeout: 15_000 });
    await friends(first).getByRole("button", { name: `Effacer la demande à ${guest}` }).click();

    await add();
    await friends(second).getByRole("button", { name: `Accepter la demande de ${host}` }).click({ timeout: 15_000 });
    const firstList = friends(first).getByRole("list", { name: "Liste d’amis" });
    const secondList = friends(second).getByRole("list", { name: "Liste d’amis" });
    await expect(firstList).toContainText(guest, { timeout: 15_000 });
    await expect(firstList.getByText("En ligne", { exact: true })).toBeVisible();
    await expect(secondList).toContainText(host);
    await expect(secondList.getByText("En ligne", { exact: true })).toBeVisible();
    await first.reload();
    await expect(firstList).toContainText(guest, { timeout: 15_000 });
    await firstList.getByRole("button", { name: `Retirer ${guest} de mes amis` }).click();
    await expect(secondList).toHaveCount(0, { timeout: 15_000 });

    await add();
    await friends(second).getByRole("button", { name: `Accepter la demande de ${host}` }).click({ timeout: 15_000 });
    await firstList.getByRole("button", { name: `Inviter ${guest} à un duel` }).click({ timeout: 15_000 });
    const join = friends(second).getByRole("button", { name: `Rejoindre le salon de ${host}` });
    await expect(join).toBeVisible({ timeout: 15_000 });
    await friends(second).getByRole("button", { name: `Refuser le duel de ${host}` }).click();
    await expect(join).toHaveCount(0);
    await firstList.getByRole("button", { name: `Inviter ${guest} à un duel` }).click();
    await join.click({ timeout: 15_000 });
    for (const page of [first, second]) {
      await expect(page.getByRole("dialog", { name: /Partie privée/ })).toBeVisible({ timeout: 15_000 });
      await expect(page.getByRole("heading", { name: "Tour 1", exact: true })).toBeVisible();
    }
    await second.getByRole("button", { name: "Abandonner", exact: true }).click();
    await second.getByRole("button", { name: "Confirmer l’abandon" }).click();
    await expect(first.getByRole("region", { name: "Bilan du combat" }).getByRole("heading", { name: "Victoire !" })).toBeVisible({ timeout: 15_000 });
    await first.getByRole("button", { name: "Menu", exact: true }).click();
    await second.getByRole("button", { name: "Menu", exact: true }).click();
  } finally {
    await Promise.all([one.close(), two.close()]);
  }
});
