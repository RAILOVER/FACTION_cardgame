import { test, expect, type Browser, type Locator, type Page } from "@playwright/test";
import { cards, factions, heroPassive, heroes, isActiveCard, isActiveHero, starterDecks } from "../src/lib/catalog";
import { perform, playerView, start } from "../src/lib/engine";
import { forfeitMatch } from "./finish-match";

const desktopSizes = [[1280, 720], [1366, 768], [1920, 1080]];
const qaSizes = [
  ...[1, 1.25, 1.5].flatMap(dpr => desktopSizes.map(([width, height]) => ({ width, height, dpr }))),
  { width: 853, height: 480, dpr: 1.5 }, { width: 911, height: 512, dpr: 1.5 },
];
const dimmedFilter = "brightness(0.45) saturate(0.75)";
const selectableHandCard = '.hand-pick[aria-disabled="false"]';

async function arenaShot(page: Page, name: string, browserName: string) {
  const directory = process.env.FACTION_ARENA_EVIDENCE;
  if (!directory) return;
  expect(page.viewportSize()).toEqual({ width: 1280, height: 720 });
  await page.locator(".arena .art, .arena .tombstone").evaluateAll(images =>
    Promise.all(images.map(image => (image as HTMLImageElement).decode())));
  await page.screenshot({ path: `${directory}/arena-${name}-${browserName}.png`, animations: "disabled" });
}

async function expectArenaLayout(page: Page) {
  const layout = await page.locator(".arena").evaluate(arena => {
    const board = arena.getBoundingClientRect();
    const box = (selector: string) => arena.querySelector(selector)!.getBoundingClientRect();
    const overlaps = (a: DOMRect, b: DOMRect) =>
      Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
      Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
    const hand = box(".hand"), ownPlate = box(".duel-plate-own"), enemyPlate = box(".duel-plate-enemy");
    const midline = box(".arena-rail"), timer = box(".duel-timer"), banner = box(".duel-status");
    const ownRail = box('.rail-row[data-camp="own"]'), enemyRail = box('.rail-row[data-camp="enemy"]');
    const bubbles = [...arena.querySelectorAll(".duelist-order")].map(el => el.getBoundingClientRect());
    const portraits = [...arena.querySelectorAll(".duelist-portrait")].map(el => el.getBoundingClientRect());
    return {
      enemyPlate: [enemyPlate.width / board.width, enemyPlate.height / board.height],
      ownPlate: [ownPlate.width / board.width, ownPlate.height / board.height],
      hand: [(hand.left - board.left) / board.width, hand.height / board.height],
      cardRatios: [...arena.querySelectorAll(".hand-slot, .rail-card, .duelist-portrait")].map(element => {
        const { width, height } = element.getBoundingClientRect();
        return width / height;
      }),
      midline: (midline.top - board.top) / board.height,
      gap: (hand.left - ownPlate.right) / board.width,
      timer: [timer.height, timer.top - hand.top, hand.width - timer.width],
      rails: [enemyRail.left - box(".enemy-roster").right, ownRail.left - box(".own-roster").right],
      split: enemyRail.bottom <= midline.top && ownRail.top >= midline.bottom,
      overlap: bubbles.length !== 2 || bubbles.some(b => [hand, ownRail, enemyRail].some(r => overlaps(b, r))) ||
        portraits.some(hero => [ownRail, enemyRail].some(rail => overlaps(hero, rail))) ||
        overlaps(banner, box(".duel-phase-control")),
    };
  });
  for (const [actual, wanted] of [[layout.enemyPlate, [.56, .11]], [layout.ownPlate, [.255, .16]]])
    actual.forEach((value, i) => expect(value).toBeCloseTo(wanted[i], 2));
  expect(layout.hand[0]).toBeCloseTo(.255, 2);
  expect(layout.hand[1]).toBeCloseTo(.135, 2);
  for (const ratio of layout.cardRatios) expect(ratio).toBeCloseTo(5 / 7, 2);
  expect(layout.midline).toBeCloseTo(.497, 3);
  expect(layout.gap).toBeCloseTo(0, 3);
  expect(layout.timer).toEqual([7, 0, 0]);
  for (const gap of layout.rails) expect(gap).toBeGreaterThanOrEqual(20);
  expect(layout.split).toBe(true);
  expect(layout.overlap).toBe(false);
}

async function expectIllustratedThumbnails(cardsOnScreen: Locator) {
  await expect(cardsOnScreen.first()).toBeVisible();
  await Promise.all((await cardsOnScreen.all()).map(async card => {
    await expect(card.locator(".card-body")).toHaveCount(0);
    const [face, name, art, kind] = await Promise.all([
      card, card.locator(".compact-name"), card.locator(".compact-art"), card.locator(".compact-kind"),
    ].map(locator => locator.boundingBox()));
    expect(art!.height / face!.height).toBeGreaterThanOrEqual(.65);
    expect(name!.y + name!.height).toBeLessThanOrEqual(art!.y + .5);
    expect(kind!.y).toBeGreaterThanOrEqual(name!.y + name!.height);
    expect(kind!.y + kind!.height).toBeLessThanOrEqual(art!.y + art!.height + .5);
    const title = card.locator(".compact-name strong");
    await expect(title).toHaveCSS("-webkit-line-clamp", "none");
    expect(await title.textContent()).toBe(await title.getAttribute("title"));
    await expect.poll(() => title.evaluate(el => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight)).toBe(true);
  }));
}

async function expectZoomClearOfBubbles(page: Page) {
  const preview = page.locator(".arena-detail");
  await expect(preview).toBeVisible();
  const zoom = (await preview.boundingBox())!;
  for (const bubble of await page.locator(".duelist-order, .duel-status").all()) {
    const b = (await bubble.boundingBox())!;
    const overlaps = Math.min(zoom.x + zoom.width, b.x + b.width) - Math.max(zoom.x, b.x) > 0 &&
      Math.min(zoom.y + zoom.height, b.y + b.height) - Math.max(zoom.y, b.y) > 0;
    expect(overlaps, await bubble.innerText()).toBe(false);
  }
}

async function expectCompactRules(cardsOnScreen: Locator) {
  await expect(cardsOnScreen.first()).toBeVisible();
  const thumbnails = await cardsOnScreen.evaluateAll(faces => faces.map(face => {
    const cardStyle = getComputedStyle(face);
    const effect = face.querySelector<HTMLElement>(".compact-effect");
    const range = document.createRange();
    if (effect?.lastChild) range.selectNodeContents(effect.lastChild);
    const line = range.getClientRects()[0], bounds = effect?.getBoundingClientRect();
    const body = face.querySelector<HTMLElement>(".card-body")!;
    const hero = face.classList.contains("hero-card");
    return {
      id: face.querySelector(".art")?.getAttribute("src")?.split("/").at(-1)?.replace(".webp", "") ?? "",
      effect: effect?.textContent,
      order: face.querySelector(".compact-order")?.textContent,
      readable: !!effect && !!line && !!bounds && line.height > 0 && line.top < bounds.bottom &&
        (hero ? getComputedStyle(effect).webkitLineClamp === "none" && body.scrollHeight <= body.clientHeight &&
          body.scrollWidth <= body.clientWidth && body.clientHeight / face.clientHeight < .30 :
          parseFloat(getComputedStyle(effect).fontSize) >= 7 && getComputedStyle(effect).webkitLineClamp !== "none" && !body.style.fontSize),
      border: cardStyle.borderTopColor,
      background: cardStyle.backgroundColor,
    };
  }));
  for (const { id, ...actual } of thumbnails) {
    const hero = heroes[id];
    expect(actual, `miniature ${id}`).toEqual({
      effect: hero ? heroPassive(id) ? `Passif · ${heroPassive(id)}` : undefined : cards[id].text,
      order: hero ? `Ordre · ${hero.order}` : undefined,
      readable: true,
      border: hero ? "rgb(121, 27, 32)" : "rgb(77, 77, 77)",
      background: "rgb(17, 17, 17)",
    });
  }
}

async function expectHandAvailability(page: Page, availability: "all" | "none" | "some") {
  await expect.poll(() => page.locator(".hand-slot").evaluateAll(slots => slots.map(slot => ({
    disabled: slot.querySelector(".hand-pick")?.getAttribute("aria-disabled"),
    filter: getComputedStyle(slot).filter,
  }))).then(slots => {
    const available = slots.filter(slot => slot.disabled === "false");
    const ready = availability === "all" ? available.length === slots.length :
      availability === "none" ? available.length === 0 : available.length > 0;
    return slots.length > 0 && ready && slots.every(({ disabled, filter }) =>
      disabled === "false" && filter === "none" || disabled === "true" && filter === dimmedFilter);
  })).toBe(true);
}

async function checkLayoutMatrix(browser: Browser, page: Page, check: (screen: Page, size: typeof qaSizes[number]) => Promise<void>) {
  const storageState = await page.context().storageState();
  for (const size of qaSizes) {
    const { width, height, dpr } = size;
    await test.step(`${width}×${height} · DPR ${dpr}`, async () => {
      const context = await browser.newContext({ storageState, viewport: { width, height }, deviceScaleFactor: dpr });
      try {
        const screen = await context.newPage();
        await screen.goto(page.url());
        expect(await screen.evaluate(() => devicePixelRatio)).toBe(dpr);
        await check(screen, size);
      } finally { await context.close(); }
    });
  }
}

async function expectVisibleHeroRules(body: Locator, text: string) {
  await expect(body).toContainText(text);
  expect(await body.evaluate((element, label) => {
    const line = Array.from(element.children).find(child => child.textContent?.startsWith(label));
    if (!line?.firstElementChild) return false;
    const range = document.createRange();
    range.selectNodeContents(line.firstElementChild);
    const bounds = element.getBoundingClientRect();
    const ink = range.getBoundingClientRect();
    return parseFloat(getComputedStyle(element).fontSize) >= 4 && ink.height > 2 &&
      ink.top >= bounds.top && ink.top < bounds.bottom && ink.left >= bounds.left && ink.left < bounds.right;
  }, text)).toBe(true);
}

async function expectReadablePreviewRules(preview: Locator, effect: string) {
  const body = preview.locator(".card-body");
  await expect(body).toBeVisible();
  await expect(body).toContainText(effect);
  expect(await body.evaluate(element => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const bounds = element.getBoundingClientRect();
    const lines = Array.from(range.getClientRects());
    return parseFloat(getComputedStyle(element).fontSize) >= 12 && !element.style.fontSize &&
      lines.length > 0 && lines.every(line => line.top >= bounds.top && line.bottom <= bounds.bottom);
  })).toBe(true);
}

test("les nuages couvrent l’écran pendant l’animation et restent fixes en mouvement réduit", async ({ page }) => {
  await page.goto("/");
  const clouds = page.locator(".hub-clouds");
  await expect(clouds.locator("span")).toHaveCount(2);
  for (const size of [{ width: 1366, height: 768 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(size);
    expect(await clouds.evaluate(parent => {
      const layers = Array.from(parent.children);
      const animations = parent.getAnimations({ subtree: true });
      return [0, 675, 1350, 16250, 32350].map(time => {
        for (const animation of animations) {
          animation.pause();
          animation.currentTime = time;
        }
        const frame = parent.getBoundingClientRect();
        return layers.every(layer => {
          const bounds = layer.getBoundingClientRect();
          return bounds.left <= frame.left && bounds.right >= frame.right && bounds.top <= frame.top && bounds.bottom >= frame.bottom;
        });
      });
    })).toEqual(Array(5).fill(true));
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect.poll(() => clouds.evaluate(parent => parent.getAnimations({ subtree: true }).length)).toBe(0);
});

test("le hub conserve ses rails et la Collection pagine avec un aperçu au clavier", async ({ page, browser, browserName }) => {
  const warnings: string[] = [];
  page.on("console", message => { if (message.text().includes("Multiple GoTrueClient")) warnings.push(message.text()); });
  await page.goto("/");
  await page.getByRole("button", { name: "Pas encore de compte ? S’inscrire" }).click();
  await page.getByLabel("Identifiant").fill(`Hub${Date.now().toString(36)}`);
  await page.getByLabel("Mot de passe").fill("local-test-password-123");
  await page.getByRole("button", { name: "Créer un compte", exact: true }).click();
  await page.getByRole("button", { name: "J’ai noté ce code" }).click();
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.getByRole("button", { name: "Inviter un ami" }).click();
  await expect(page.getByRole("region", { name: "Salon privé" }).locator(".e-window-title")).toHaveText(/Partie privée/);
  await expect(page.getByLabel("Code du salon")).toBeVisible();
  await page.getByRole("button", { name: "Collection", exact: true }).click();
  const tiles = page.locator(".collection-grid .card-tile");
  await expect(tiles).toHaveCount(20);
  await page.getByRole("button", { name: "Page suivante" }).click();
  await expect(page.getByRole("button", { name: "Page 2", exact: true })).toHaveAttribute("aria-current", "page");
  await page.getByLabel("Numéro de page").fill("1");
  await page.getByRole("button", { name: "Valider", exact: true }).click();
  await expect(page.getByRole("button", { name: "Page 1", exact: true })).toHaveAttribute("aria-current", "page");
  await page.getByRole("button", { name: "Liste", exact: true }).click();
  await expect(page.getByRole("list", { name: "Liste des cartes" }).getByRole("listitem")).toHaveCount(20);
  await page.getByRole("button", { name: "Cartes", exact: true }).click();
  await page.getByLabel("Rechercher", { exact: true }).fill("Jarly Kyrk");
  await expect(tiles).toHaveCount(1);
  await tiles.first().focus();
  await expect(page.getByRole("complementary", { name: "Aperçu de la carte" })).toContainText("Jarly Kyrk");
  await page.getByRole("button", { name: "Boutique · Épées" }).click();
  const shop = page.getByRole("region", { name: /^Ouvrir un booster/ });
  await expect(shop.getByRole("heading", { name: "Boutique" })).toBeVisible();
  await expect(shop.getByRole("button", { name: "Acheter et ouvrir · 20 épées" })).toBeDisabled();
  await page.getByRole("button", { name: "Profil", exact: true }).click();
  await expect(page.getByRole("region", { name: "Profil", exact: true }).locator(".profile-summary .avatar")).toBeVisible();
  await page.getByRole("button", { name: "Classement", exact: true }).click();
  await expect(page.getByRole("region", { name: "Classement", exact: true }).getByRole("table")).toBeVisible();
  expect(warnings).toEqual([]);
  const state = await page.context().storageState();
  const sizes = [
    ...[1, 1.25, 1.5].flatMap(dpr => [[1280, 720, dpr], [1366, 768, dpr], [1920, 1080, dpr]]),
    [853, 480, 1.5], [911, 512, 1.5],
  ];
  for (const [width, height, deviceScaleFactor] of sizes) {
    const context = await browser.newContext({ storageState: state, viewport: { width, height }, deviceScaleFactor });
    try {
      const screen = await context.newPage();
      await screen.goto(page.url());
      await expect(screen.locator(".account-featured")).toHaveCount(0);
      await expect(screen.locator(".account-home .deck-active")).toContainText("Deck :");
      const masthead = (await screen.locator(".account-screen .masthead").boundingBox())!;
      const landingDock = (await screen.getByRole("navigation", { name: "Menu principal" }).boundingBox())!;
      const arena = (await screen.locator(".account-home .lobby-panel").boundingBox())!;
      expect(arena.y - masthead.y - masthead.height).toBeCloseTo(12, 0);
      expect(arena.x + arena.width / 2).toBeCloseTo(width / 2, 0);
      expect(arena.y + arena.height).toBeLessThan(landingDock.y);
      if (process.env.FACTION_HUB_EVIDENCE && deviceScaleFactor === 1.5 && [853, 1280].includes(width))
        await screen.screenshot({ path: `${process.env.FACTION_HUB_EVIDENCE}-jouer-${width}.png` });
      await screen.getByRole("button", { name: "Collection", exact: true }).click();
      const mast = await screen.locator(".account-screen .masthead").boundingBox();
      const dock = await screen.getByRole("navigation", { name: "Menu principal" }).boundingBox();
      expect(mast!.height).toBe(36);
      expect(dock!.height).toBe(46);
      const collapsed = width < 960;
      await expect(screen.getByRole("button", { name: /Social/ })).toHaveAttribute("aria-expanded", String(!collapsed));
      await expect(screen.getByRole("button", { name: /Progression/ })).toHaveAttribute("aria-expanded", String(!collapsed));
      const grid = screen.locator(".collection-grid");
      const mini = grid.locator(".card-compact").first();
      if (width === 1280) await expectCompactRules(grid.locator(".card-compact"));
      const window = (await screen.locator(".collection-window").boundingBox())!;
      if (!collapsed) expect(window.width / width).toBeCloseTo(.57, 2);
      await expect(mini.locator(".card-name")).toHaveCSS("font-family", /Uncial Antiqua/);
      const thumbnail = (await mini.boundingBox())!;
      expect(thumbnail.width).toBeCloseTo(72, 0);
      expect(thumbnail.height).toBeCloseTo(100.8, 0);
      for (const balance of await screen.locator(".balance-item").all()) {
        const { width } = (await balance.boundingBox())!;
        expect(width).toBeGreaterThanOrEqual(90);
        expect(width).toBeLessThanOrEqual(110);
      }
      await expect(mini.locator(".stat-gem b").first()).toBeVisible();
      await expectUnclippedTitles(grid);
      expect(await grid.locator(".stat-gem b").evaluateAll(stats => stats.every(stat => {
        const value = stat.getBoundingClientRect(), card = stat.closest(".card")!.getBoundingClientRect();
        return stat.scrollWidth <= stat.clientWidth && value.left >= card.left && value.right <= card.right && value.bottom <= card.bottom;
      }))).toBe(true);
      const positions = await grid.locator(".card-compact").evaluateAll(faces => faces.map(face => {
        const { left, top } = face.getBoundingClientRect();
        return { left, top };
      }));
      const columns = new Set(positions.map(position => position.left)).size;
      expect(columns).toBeGreaterThanOrEqual(4);
      expect(new Set(positions.map(position => position.top)).size).toBe(Math.ceil(positions.length / columns));
      const filters = screen.getByRole("complementary", { name: "Filtres de collection" });
      const filterBounds = (await filters.boundingBox())!;
      const shopButton = (await filters.getByRole("button", { name: "Accéder à la Boutique" }).boundingBox())!;
      expect(shopButton.y + shopButton.height).toBeLessThanOrEqual(filterBounds.y + filterBounds.height + 0.5);
      const pagination = (await screen.locator(".collection-pages").boundingBox())!;
      expect(filterBounds.y + filterBounds.height).toBeLessThanOrEqual(pagination.y + 0.5);
      await grid.locator(".card-tile").first().focus();
      const zoom = screen.getByRole("complementary", { name: "Aperçu de la carte" });
      const bounds = (await zoom.boundingBox())!;
      expect(bounds.width).toBeGreaterThanOrEqual(230);
      expect(bounds.width).toBeLessThanOrEqual(250);
      expect(bounds.y).toBeGreaterThanOrEqual(mast!.height);
      expect(bounds.y + bounds.height).toBeLessThanOrEqual(dock!.y);
      expect(await zoom.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
      await expectUnclippedTitles(zoom);
      expect(await screen.evaluate(() => document.documentElement.scrollHeight)).toBe(height);
      if (process.env.FACTION_COMPACT_EVIDENCE && width === 1280 && deviceScaleFactor === 1) {
        await grid.locator(".art").evaluateAll(images => Promise.all(images.map(image => (image as HTMLImageElement).decode())));
        await screen.screenshot({ path: `${process.env.FACTION_COMPACT_EVIDENCE}/collection-1280x720-${browserName}.png` });
      }
      if (process.env.FACTION_EVIDENCE && (width === 1280 && deviceScaleFactor === 1 || width === 853)) {
        await grid.locator(".art").evaluateAll(images => Promise.all(images.map(image => (image as HTMLImageElement).decode())));
        await screen.screenshot({ path: `${process.env.FACTION_EVIDENCE}-${browserName}-collection-${width}.png` });
      }
    } finally { await context.close(); }
  }
});

async function expectUnclippedTitles(cards: Locator) {
  const clipped = await cards.locator(".card-name strong").evaluateAll(names => names.filter(name => {
    const banner = name.parentElement!;
    const card = name.closest(".card")!;
    const frame = getComputedStyle(card, "::after");
    const bounds = banner.getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(name);
    const lines = Array.from(range.getClientRects());
    return Number(getComputedStyle(banner).zIndex) <= Number(frame.zIndex) ||
      name.scrollHeight > name.clientHeight || !lines.length ||
      lines.some(line => line.top < bounds.top || line.bottom > bounds.bottom ||
        line.left < bounds.left || line.right > bounds.right);
  }).map(name => name.textContent));
  expect(clipped).toEqual([]);
}

async function expectHeroCorner(card: Locator, size = 192) {
  const medallions = card.locator(".hero-marks > span");
  await expect(medallions).toHaveCount(3);
  await expect.poll(() => medallions.locator("img").evaluateAll((images, size) => images.every(img =>
    (img as HTMLImageElement).naturalWidth === size && (img as HTMLImageElement).naturalHeight === size
  ), size)).toBe(true);
  const bounds = (await card.boundingBox())!;
  const faction = (await card.locator(".hero-faction-mark").boundingBox())!;
  const race = (await card.locator(".hero-race-mark").boundingBox())!;
  const heroClass = (await card.locator(".hero-class-mark").boundingBox())!;
  const title = (await card.locator(".card-name strong").boundingBox())!;
  expect(faction.width / bounds.width).toBeCloseTo(0.17, 1);
  expect(faction.x).toBeGreaterThan(bounds.x);
  expect(faction.y).toBeGreaterThan(bounds.y);
  expect(race.width / faction.width).toBeCloseTo(13 / 17, 2);
  expect(heroClass.width / faction.width).toBeCloseTo(13 / 17, 2);
  expect(heroClass.y).toBeGreaterThanOrEqual(faction.y + faction.height - 1);
  expect(title.x).toBeGreaterThan(race.x + race.width);
  await expect(card).toHaveCSS("overflow", "visible");
  await expect(card.locator(".card-picture")).toHaveCSS("overflow", "visible");
}

test("le Grimoire garde l’enregistrement visible et ajoute ou retire au clic et au clavier", async ({ page, browser, browserName }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Pas encore de compte ? S’inscrire" }).click();
  await page.getByLabel("Identifiant").fill(`Edit${Date.now().toString(36)}`);
  await page.getByLabel("Mot de passe").fill("local-test-password-123");
  await page.getByRole("button", { name: "Créer un compte", exact: true }).click();
  await page.getByRole("button", { name: "J’ai noté ce code" }).click();
  await page.getByRole("button", { name: "Decks", exact: true }).click();
  await page.getByRole("button", { name: "Modifier ce deck" }).click();
  await page.getByRole("button", { name: "Neutres", exact: true }).click();
  await page.getByLabel("Rechercher une carte").fill("Baume gris");
  const tile = page.locator(".grimoire-leaf .card-tile");
  const add = tile.getByRole("button", { name: "Ajouter Baume gris" });
  const deck = page.getByRole("complementary", { name: "Contenu du deck" });
  const remove = deck.getByRole("button", { name: "Retirer Baume gris" });
  const save = page.getByRole("button", { name: "Enregistrer", exact: true });
  const quantity = tile.locator(".deck-card-count");
  await checkLayoutMatrix(browser, page, async (screen, { width, height, dpr }) => {
    await screen.getByRole("button", { name: "Decks", exact: true }).click();
    await screen.getByRole("button", { name: "Modifier ce deck" }).click();
    await screen.getByRole("button", { name: "Neutres", exact: true }).click();
    if (width === 1280) await expectCompactRules(screen.locator(".grimoire-leaf .card-compact"));
    await screen.getByLabel("Rechercher une carte").fill("Baume gris");
    const save = screen.getByRole("button", { name: "Enregistrer", exact: true });
    const preview = screen.getByRole("complementary", { name: "Aperçu de la carte" });
    const deck = screen.getByRole("complementary", { name: "Contenu du deck" });
    await expect(save).toBeInViewport({ ratio: 1 });
    await expect(screen.locator(".grimoire-pages")).toBeInViewport({ ratio: 1 });
    await screen.locator(".grimoire-leaf .card-tile").hover();
    await expect(preview.locator(".card-name")).toHaveText("Baume gris");
    const [zoom, list, button] = await Promise.all([preview, deck, save].map(locator => locator.boundingBox()));
    expect(zoom!.x).toBeGreaterThanOrEqual(list!.x + list!.width);
    expect(button!.x + button!.width).toBeLessThanOrEqual(zoom!.x);
    expect(zoom!.x + zoom!.width).toBeLessThanOrEqual(width);
    expect(zoom!.y + zoom!.height).toBeLessThanOrEqual(height);
    if (process.env.FACTION_LAYOUT_EVIDENCE) {
      console.log(JSON.stringify({ screen: "Grimoire", browserName, width, height, dpr, zoom, list, button }));
      await screen.screenshot({ path: `${process.env.FACTION_LAYOUT_EVIDENCE}-grimoire-${browserName}-${width}x${height}-${dpr}.png` });
    }
  });
  await expect(quantity).toHaveText("2/3");
  await remove.click();
  await expect(deck.getByRole("heading", { name: "19/20 cartes" })).toBeVisible();
  await expect(quantity).toHaveText("1/3");
  await add.hover();
  await expect(add).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(page.getByRole("complementary", { name: "Aperçu de la carte" }).locator(".card-name")).toHaveText("Baume gris");
  await add.click({ position: { x: 8, y: 8 } });
  await expect(deck.getByRole("heading", { name: "20/20 cartes" })).toBeVisible();
  await expect(quantity).toHaveText("2/3");
  await remove.press("Delete");
  await expect(deck.getByRole("heading", { name: "19/20 cartes" })).toBeVisible();
  await add.press("Enter");
  await expect(save).toBeEnabled();
  await expect(deck.getByRole("heading", { name: "20/20 cartes" })).toBeVisible();
});

test("Mes decks réserve le zoom et garde les actions du deck ouvert visibles", async ({ page, browser, browserName }) => {
  await page.route("**/api/game", async route => {
    if (route.request().postDataJSON().op !== "profile") return route.continue();
    const response = await route.fetch();
    const data = await response.json();
    data.profile.decks.incomplete = { ...starterDecks[0], name: "Brouillon", cards: starterDecks[0].cards.slice(1) };
    return route.fulfill({ response, json: data });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Pas encore de compte ? S’inscrire" }).click();
  await page.getByLabel("Identifiant").fill(`Deck${Date.now().toString(36)}`);
  await page.getByLabel("Mot de passe").fill("local-test-password-123");
  await page.getByRole("button", { name: "Créer un compte", exact: true }).click();
  await page.getByRole("button", { name: "J’ai noté ce code" }).click();
  await page.getByRole("button", { name: "Decks", exact: true }).click();
  const queue = page.getByRole("complementary", { name: "Decks enregistrés" });
  const deck = page.getByRole("region", { name: "Aperçu du deck" });
  const play = deck.getByRole("button", { name: "Jouer avec ce deck" });
  await queue.getByRole("button", { name: /Brouillon/ }).click();
  await expect(deck.getByText("3/3 héros · 19/20 cartes")).toBeVisible();
  await expect(deck.getByText("Le deck doit contenir 20 cartes.")).toBeVisible();
  await expect(play).toBeDisabled();
  await queue.getByRole("button", { name: new RegExp(starterDecks[1].name) }).click();
  await expect(deck.getByText("3/3 héros · 20/20 cartes")).toBeVisible();
  await expect(deck.locator(".deck-showcase-heroes .card-compact")).toHaveCount(3);
  const grid = deck.locator(".deck-showcase-cards");
  await expect(grid.locator(".tile-count").first()).toHaveCSS("font-size", "13px");
  await checkLayoutMatrix(browser, page, async (screen, { width, height, dpr }) => {
    await screen.getByRole("button", { name: "Decks", exact: true }).click();
    const queue = screen.getByRole("complementary", { name: "Decks enregistrés" });
    await queue.getByRole("button", { name: new RegExp(starterDecks[1].name) }).click();
    for (const row of await queue.getByRole("button").all()) await expect(row).toHaveCSS("height", "34px");
    const deck = screen.getByRole("region", { name: "Aperçu du deck" });
    const play = deck.getByRole("button", { name: "Jouer avec ce deck" });
    const edit = deck.getByRole("button", { name: "Modifier ce deck" });
    const preview = screen.getByRole("complementary", { name: "Aperçu de la carte" });
    await deck.locator(".deck-showcase-heroes .card-tile").first().hover();
    await expect(preview.locator(".card-name")).toHaveText("Hald");
    await expect(deck.locator(".deck-showcase-cards")).toHaveCSS("grid-template-columns", "62px 62px 62px 62px");
    if (width === 1280) await expectCompactRules(deck.locator(".card-compact"));
    const zoom = (await preview.boundingBox())!;
    const opened = (await deck.boundingBox())!;
    expect(zoom.x).toBeGreaterThanOrEqual(opened.x + opened.width);
    expect(zoom.y + zoom.height).toBeLessThanOrEqual(height);
    await expect(edit).toBeInViewport({ ratio: 1 });
    await expect(play).toBeInViewport({ ratio: 1 });
    if (process.env.FACTION_LAYOUT_EVIDENCE) {
      console.log(JSON.stringify({ screen: "Decks", browserName, width, height, dpr, zoom, opened, edit: await edit.boundingBox(), play: await play.boundingBox(), rowHeight: 34 }));
      await screen.screenshot({ path: `${process.env.FACTION_LAYOUT_EVIDENCE}-decks-${browserName}-${width}x${height}-${dpr}.png` });
    }
  });
  await play.click();
  await expect(page.getByText(`Deck : ${starterDecks[1].name}`, { exact: true })).toBeVisible();
  await page.getByText("Deck actif", { exact: true }).click();
  await expect(page.getByLabel("Votre deck")).toHaveValue("R");
});

test("le code de récupération affiché à l’inscription permet une seule réinitialisation", async ({ page }) => {
  const identifier = `Recup${Date.now().toString(36)}`;
  await page.goto("/");
  await page.getByRole("button", { name: "Pas encore de compte ? S’inscrire" }).click();
  await page.getByLabel("Identifiant").fill(identifier);
  await page.getByLabel("Mot de passe").fill("local-test-password-123");
  await page.getByRole("button", { name: "Créer un compte", exact: true }).click();
  const panel = page.getByLabel("Votre code de récupération");
  await expect(panel).toBeVisible();
  expect(await panel.evaluate(el => el.matches(":modal"))).toBe(true);
  const box = (await panel.boundingBox())!;
  const viewport = page.viewportSize()!;
  expect(box.x + box.width / 2).toBeCloseTo(viewport.width / 2, 0);
  expect(box.y + box.height / 2).toBeCloseTo(viewport.height / 2, 0);
  const originalCode = (await panel.locator("output").textContent())!;
  const evidence = process.env.FACTION_EVIDENCE;
  if (evidence) await page.screenshot({ path: `${evidence}-recovery-code.png`, mask: [panel.locator("output")] });
  await page.getByRole("button", { name: "J’ai noté ce code" }).click();
  await expect(panel).toHaveCount(0);
  await page.getByRole("button", { name: "Profil", exact: true }).click();
  await page.getByRole("button", { name: "Générer un nouveau code de récupération" }).click();
  await expect(panel).toBeVisible();
  const code = (await panel.locator("output").textContent())!;
  expect(code).not.toBe(originalCode);
  await page.getByRole("button", { name: "J’ai noté ce code" }).click();
  await page.getByRole("button", { name: "Déconnexion" }).click();
  const reset = async (candidate: string) => {
    await page.getByRole("button", { name: "Mot de passe oublié" }).click();
    await page.getByLabel("Identifiant").fill(identifier.toLowerCase());
    if (evidence) await page.screenshot({ path: `${evidence}-recovery-form.png` });
    await page.getByLabel("Code de récupération", { exact: true }).fill(candidate);
    await page.getByLabel("Nouveau mot de passe", { exact: true }).fill("local-new-password-123");
    await page.getByLabel("Confirmer le nouveau mot de passe").fill("local-new-password-123");
    await page.getByRole("button", { name: "Réinitialiser le mot de passe" }).click();
  };
  await reset(originalCode);
  await expect(page.locator(".recovery-form").getByRole("alert")).toContainText("Identifiant ou code invalide");
  await page.getByRole("button", { name: "Retour à la connexion" }).click();
  await reset(code);
  await expect(page.getByRole("status")).toContainText("Mot de passe modifié");
  await page.getByRole("button", { name: "Retour à la connexion" }).click();
  await reset(code);
  await expect(page.locator(".recovery-form").getByRole("alert")).toContainText("Identifiant ou code invalide");
  await page.getByRole("button", { name: "Retour à la connexion" }).click();
  await page.getByLabel("Identifiant").fill(identifier);
  await page.getByLabel("Mot de passe").fill("local-new-password-123");
  await page.getByRole("button", { name: "Se connecter", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Arène", exact: true })).toBeVisible();
});

test("deux joueurs : duel privé, file publique, classement et économie", async ({ browser }) => {
  test.setTimeout(150_000);
  const viewport = { width: 1280, height: 720 };
  const a = await browser.newContext({ viewport }), b = await browser.newContext({ viewport });
  const first = await a.newPage(), second = await b.newPage();
  const tag = Date.now().toString(36);
  const evidence = process.env.FACTION_EVIDENCE;
  const jarlyEvidence = process.env.FACTION_JARLY_EVIDENCE;
  const controlsEvidence = process.env.FACTION_DUEL_CONTROLS_EVIDENCE;
  async function register(page: Page, label: string) {
    await page.goto("/");
    await page.getByRole("button", { name: "Pas encore de compte ? S’inscrire" }).click();
    await page.getByLabel("Identifiant").fill(label);
    await page.getByLabel("Mot de passe").fill("local-test-password-123");
    await page.getByRole("button", { name: "Créer un compte", exact: true }).click();
    await page.getByRole("button", { name: "J’ai noté ce code" }).click();
    await expect(page.getByRole("heading", { name: "Arène" })).toBeVisible({ timeout: 15000 });
  }
  await Promise.all([register(first, `A${tag}`), register(second, `B${tag}`)]);
  await expect(first.getByRole("button", { name: "Déconnexion" })).toHaveCount(0);
  await first.getByRole("button", { name: "Profil", exact: true }).click();
  await first.getByRole("button", { name: "Déconnexion" }).click();
  await expect(first.getByRole("heading", { name: "Entrer dans l’arène" })).toBeVisible();
  await expect(first.locator(".factions")).toHaveCount(0);
  await expect(first.getByRole("navigation", { name: "Menu principal" })).toHaveCount(0);
  const entryLogo = first.locator(".faction-logo");
  const loginLogo = (await entryLogo.boundingBox())!;
  expect(loginLogo.width / viewport.width).toBeCloseTo(.51, 1);
  expect((await first.locator(".auth").boundingBox())!.y / viewport.height).toBeCloseTo(.44, 1);
  if (evidence) await first.screenshot({ path: `${evidence}-login.png`, fullPage: true });
  await first.getByLabel("Identifiant").fill(`a${tag}`);
  await first.getByLabel("Mot de passe").fill("local-test-password-123");
  await first.getByRole("button", { name: "Se connecter", exact: true }).click();
  await expect(first.getByRole("heading", { name: "Arène", exact: true })).toBeVisible();
  const balances = first.locator(".masthead").getByRole("group", { name: "Vos réserves" });
  await expect(balances.getByRole("img", { name: "0 épées" })).toBeVisible();
  await expect(balances.getByRole("img", { name: "0 boosters gratuits" })).toBeVisible();
  const social = first.getByRole("complementary", { name: "Social" });
  await expect(social.getByText("Aucun adversaire récent.")).toBeVisible();
  await social.getByRole("button", { name: "Inviter un ami" }).click();
  await expect(first.getByRole("button", { name: "Créer un salon" })).toBeVisible();
  await first.getByRole("button", { name: "Jouer", exact: true }).click();
  await expect(first.getByLabel("Votre deck")).toBeHidden();
  const combat = first.getByRole("button", { name: "Combat", exact: true });
  const tile = first.getByRole("button", { name: "Collection", exact: true });
  const privateGame = first.getByRole("button", { name: "Partie privée", exact: true });
  for (const size of [viewport, { width: 1920, height: 1080 }]) {
    await first.setViewportSize(size);
    const logo = (await entryLogo.boundingBox())!;
    const combatBox = (await combat.boundingBox())!;
    const privateBox = (await privateGame.boundingBox())!;
    const tileBox = (await tile.boundingBox())!;
    expect(logo.y + logo.height).toBeLessThan(combatBox.y);
    expect(combatBox.x + combatBox.width).toBeLessThan(privateBox.x);
    expect(combatBox.y).toBeCloseTo(privateBox.y, 0);
    expect(tileBox.width).toBeLessThan(size.width * .12);
    expect(tileBox.y / size.height).toBeGreaterThan(.85);
    expect(await first.evaluate(() => document.documentElement.scrollHeight)).toBe(size.height);
  }
  await first.setViewportSize(viewport);
  if (evidence) await first.screenshot({ path: `${evidence}-account.png` });
  const hubAvatar = first.locator(".identity .avatar");
  await expect(hubAvatar).toHaveAttribute("src", "/cards/BP1.webp");
  await Promise.all([
    first.waitForResponse(response => response.url().endsWith("/api/game") &&
      response.request().method() === "POST" && response.request().postDataJSON().op === "history"),
    first.getByRole("button", { name: "Profil", exact: true }).click(),
  ]);
  const photo = first.getByLabel("Changer la photo de profil");
  await photo.setInputFiles({ name: "not-an-image.txt", mimeType: "text/plain", buffer: Buffer.from("test") });
  await expect(first.getByRole("alert").filter({ hasText: "Choisissez une image" })).toBeVisible();
  const avatarPath = /\/storage\/v1\/object\/public\/avatars\/[^/]+\/avatar\.webp\?v=/;
  await photo.setInputFiles("public/cards/VP1.webp");
  await expect(hubAvatar).toHaveAttribute("src", avatarPath);
  await expect.poll(() => hubAvatar.evaluate((img: HTMLImageElement) => [img.naturalWidth, img.naturalHeight])).toEqual([256, 256]);
  await first.reload();
  await expect(hubAvatar).toHaveAttribute("src", avatarPath);
  const uploadedAvatar = (await hubAvatar.getAttribute("src"))!;
  if (evidence) {
    await first.locator(".hub-clouds").evaluate(e => Promise.allSettled(e.getAnimations().map(a => a.finished)));
    await first.screenshot({ path: `${evidence}-menu.png` });
  }
  await first.getByRole("button", { name: "Collection", exact: true }).click();
  const art = first.locator(".catalog .art");
  const referenceCount = Object.keys(heroes).filter(isActiveHero).length + Object.keys(cards).filter(isActiveCard).length;
  await expect(art).toHaveCount(20);
  await expect(first.getByRole("navigation", { name: "Pages de la collection" }).getByRole("button")).toHaveCount(Math.ceil(referenceCount / 20) + 2);
  const collectionSearch = first.getByLabel("Rechercher", { exact: true });
  const findCollection = async (id: string) => {
    await first.mouse.move(0, 0);
    await collectionSearch.fill((heroes[id] ?? cards[id]).name);
    return first.locator(`.catalog .card-tile:has(.art[src="/cards/${id}.webp"])`);
  };
  for (const [type, kind] of [["Familier", "familiar"], ["Arme", "equipment"]]) {
    await first.getByRole("combobox", { name: "Type", exact: true }).selectOption(type);
    await expect(first.locator(`.catalog [data-card-kind="${kind}"] .compact-kind`).first()).toBeVisible();
  }
  await first.getByRole("combobox", { name: "Type", exact: true }).selectOption("");
  const displayedCards = first.locator(".catalog .card");
  expect(await displayedCards.evaluateAll(faces => faces.every(face => {
    const { width, height } = face.getBoundingClientRect();
    return Math.abs(width / height - 5 / 7) < .01 && face.querySelector(".gem[aria-label]") &&
      face.classList.contains("card-compact") && face.querySelector(".compact-effect");
  }))).toBe(true);
  const rarityFilter = first.getByRole("combobox", { name: "Rareté", exact: true });
  await rarityFilter.selectOption("signature");
  await displayedCards.first().hover();
  const collectionPreview = first.getByRole("complementary", { name: "Aperçu de la carte" });
  const signatureCard = collectionPreview.locator(".card");
  await expect(signatureCard).toHaveAttribute("data-signature", /P\d/);
  expect(await signatureCard.evaluate(face => getComputedStyle(face, "::after").borderImageSource)).toContain("frame-signature.webp");
  await rarityFilter.selectOption("");
  for (const id of ["B40", "V39"]) {
    const image = (await findCollection(id)).locator(".art");
    await image.scrollIntoViewIfNeeded();
    await expect(image).toHaveJSProperty("naturalWidth", 744);
    expect(await image.evaluate(async (img: HTMLImageElement) => {
      await img.decode();
      return [img.naturalWidth, img.naturalHeight];
    })).toEqual([744, 600]);
  }
  if (evidence) {
    for (const [name, id] of [
      ["action", "N07"], ["spell", Object.keys(cards).find(id => isActiveCard(id) && cards[id].type === "Sortilège")!],
      ["theurgy", Object.keys(cards).find(id => isActiveCard(id) && cards[id].type === "Théurgie")!],
      ["equipment", Object.keys(cards).find(id => isActiveCard(id) && cards[id].slot === "Arme")!],
      ["familier", Object.keys(cards).find(id => isActiveCard(id) && cards[id].slot === "Familier")!],
      ["signature-card", Object.keys(cards).find(id => isActiveCard(id) && cards[id].signature)!],
      ["hypergamy", "B40"], ["fin-de-la-saison", "V39"], ["chudus", "BP7"], ["chadus", "BP8"],
    ]) {
      const face = (await findCollection(id)).locator(".card");
      await face.scrollIntoViewIfNeeded();
      await expect(face.locator(".art")).toBeVisible();
      await expect.poll(() => face.locator(".art").evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
      await face.locator(".art").evaluate(async (img: HTMLImageElement) => {
        await img.decode();
        await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
      });
      await face.screenshot({ path: `${evidence}-${name}.png` });
    }
  }
  await collectionSearch.clear();
  const collectionHero = art.first();
  await expect(collectionHero).toHaveAttribute("src", "/cards/BP1.webp");
  await expect.poll(() => art.evaluateAll(images => images.slice(0, 12).map(img => (img as HTMLImageElement).naturalWidth))).toEqual(Array(12).fill(640));
  await expect(first.locator(".catalog .hero-card").first().locator(".stat-gem img")).toHaveCount(4);
  await expect(first.locator(".catalog .hero-card").first().locator(".compact-emblem img")).toHaveAttribute("src", "/ui/hero-medallions/ophir-64.webp");
  const heroCard = first.locator(".catalog .hero-card").first();
  await first.mouse.move(0, 0);
  await heroCard.hover();
  await expectHeroCorner(collectionPreview.locator(".hero-card"));
  await expectVisibleHeroRules(collectionPreview.locator(".card-body"), "Passif");
  await expectVisibleHeroRules(collectionPreview.locator(".card-body"), "Ordre");
  const jarlyCard = await findCollection("RP2");
  await jarlyCard.scrollIntoViewIfNeeded();
  await expect(jarlyCard.locator(".art")).toHaveJSProperty("naturalWidth", 640);
  expect(await jarlyCard.locator(".art").evaluate(async (img: HTMLImageElement) => {
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const context = canvas.getContext("2d")!;
    context.drawImage(img, 0, 0, 1, 1, 0, 0, 1, 1);
    return Math.min(...context.getImageData(0, 0, 1, 1).data);
  })).toBeGreaterThan(175);
  if (jarlyEvidence) {
    await jarlyCard.evaluate(card => card.scrollIntoView({ block: "center" }));
    const { x, y, width, height } = (await jarlyCard.boundingBox())!;
    await first.screenshot({ path: `${jarlyEvidence}-collection.png`, clip: { x: x - 12, y: y - 12, width: width + 18, height: height + 18 } });
  }
  await first.mouse.move(0, 0);
  await jarlyCard.hover();
  await expect(collectionPreview.locator(".card-name")).toHaveText("Jarly Kyrk");
  await expectVisibleHeroRules(collectionPreview.locator(".card-body"), "Passif");
  await expectVisibleHeroRules(collectionPreview.locator(".card-body"), "Ordre");
  const collectionPreviewBox = (await collectionPreview.boundingBox())!;
  const catalogBox = (await first.locator(".catalog").boundingBox())!;
  expect(collectionPreviewBox.x).toBeGreaterThanOrEqual(catalogBox.x + catalogBox.width);
  expect(collectionPreviewBox.width).toBeGreaterThan((await jarlyCard.boundingBox())!.width);
  const filtersBox = (await first.getByRole("complementary", { name: "Filtres de collection" }).boundingBox())!;
  expect(filtersBox.x + filtersBox.width).toBeLessThanOrEqual(catalogBox.x);
  if (evidence) await first.screenshot({ path: `${evidence}-collection-workspace.png` });
  if (jarlyEvidence) await first.screenshot({ path: `${jarlyEvidence}-collection-preview.png` });
  await first.mouse.move(0, 0);
  await expect(collectionPreview).toBeHidden();
  await collectionSearch.clear();
  if (evidence) {
    await heroCard.evaluate(card => card.scrollIntoView({ block: "center" }));
    const { x, y, width, height } = (await heroCard.boundingBox())!;
    await first.screenshot({ path: `${evidence}-collection-hero.png`, clip: { x: x - 12, y: y - 12, width: width + 18, height: height + 18 } });
  }
  await first.getByLabel("Faction").selectOption("B");
  await first.getByLabel("Possession").selectOption("owned");
  await expect(first.locator(".catalog .card-tile[data-unowned]")).toHaveCount(0);
  await expect(first.locator(".catalog .card-tile").first()).toContainText("×1");
  await first.getByLabel("Possession").selectOption("unowned");
  await expect(first.locator(".catalog .card-tile")).toHaveCount(0);
  await first.getByLabel("Possession").selectOption("all");
  await first.getByLabel("Faction").selectOption("all");
  const standardBodies = first.locator(".catalog .card-body");
  await expect(standardBodies).toHaveCount(20);
  await first.getByLabel("Faction").selectOption("V");
  const fresco = (await findCollection("V23")).locator(".art");
  await fresco.scrollIntoViewIfNeeded();
  await expect(fresco).toHaveJSProperty("naturalWidth", 744);
  expect(await fresco.evaluate(async (img: HTMLImageElement) => {
    await img.decode();
    return [img.naturalWidth, img.naturalHeight];
  })).toEqual([744, 600]);
  if (evidence) await first.screenshot({ path: `${evidence}-fresque.png` });
  for (const id of ["V24", "V25"]) {
    await (await findCollection(id)).hover();
    await expect(collectionPreview.locator(".card-name")).toHaveText(cards[id].name);
    await expectReadablePreviewRules(collectionPreview, cards[id].text);
  }
  const widerPreviewFont = await first.addStyleTag({ content: ".card-browser-preview .card-body { font-family: monospace; }" });
  await expectReadablePreviewRules(collectionPreview, cards.V25.text);
  await widerPreviewFont.evaluate(style => style.parentNode?.removeChild(style));
  await collectionSearch.clear();
  await first.getByLabel("Faction").selectOption("B");
  if (evidence) {
    await first.getByRole("heading", { name: "Collection" }).evaluate(heading => heading.scrollIntoView({ block: "start" }));
    await art.evaluateAll(async images => {
      await Promise.all(images.slice(0, 12).map(img => (img as HTMLImageElement).decode()));
      await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    });
    await first.screenshot({ path: `${evidence}-collection.png` });
  }
  await first.getByRole("button", { name: "Decks", exact: true }).click();
  const savedDecks = first.getByRole("complementary", { name: "Decks enregistrés" });
  await expect(savedDecks.getByText("Prêt à jouer")).toHaveCount(3);
  const savedDeck = first.getByRole("region", { name: "Aperçu du deck" });
  const skaldDeck = savedDecks.getByRole("button").filter({ hasText: starterDecks.find(deck => deck.heroes[0].startsWith("R"))!.name });
  await skaldDeck.click();
  await expect(skaldDeck).toHaveAttribute("aria-pressed", "true");
  await expect(savedDeck.locator(".deck-showcase-heroes .card")).toHaveCount(3);
  await expect(savedDeck.locator(".deck-showcase-cards .card").first()).toBeVisible();
  await savedDeck.locator(".deck-showcase-heroes .card-tile").first().focus();
  await expect(first.getByRole("complementary", { name: "Aperçu de la carte" })).toContainText("Hald");
  await skaldDeck.focus();
  if (evidence) await first.screenshot({ path: `${evidence}-decks.png` });
  await savedDeck.getByRole("button", { name: "Modifier ce deck" }).click();
  await expect(first.getByRole("heading", { name: "20/20 cartes" })).toBeVisible();
  await first.getByRole("button", { name: "Mes decks", exact: true }).click();
  await savedDeck.getByRole("button", { name: "Jouer avec ce deck" }).click();
  await first.getByText("Deck actif", { exact: true }).click();
  await expect(first.getByLabel("Votre deck")).toHaveValue("R");
  await first.getByLabel("Votre deck").selectOption("B");
  await first.getByRole("button", { name: "Decks", exact: true }).click();
  const library = first.locator(".deck-library");
  await library.locator("summary").first().click();
  await library.getByRole("button", { name: /^Partager/ }).first().click();
  await expect(library.getByLabel("Code de deck")).toHaveValue(/^FACTION1-/);
  if (evidence) await first.screenshot({ path: `${evidence}-bibliotheque.png` });
  await library.getByRole("button", { name: "Importer" }).click();
  await expect(library.getByRole("status")).toContainText("Deck importé");
  await expect(first.getByRole("heading", { name: "20/20 cartes" })).toBeVisible();
  await library.locator("summary").first().click();
  await first.getByRole("button", { name: "Nouveau deck" }).click();
  await expect(first.getByRole("heading", { name: "Choisissez votre faction" })).toBeVisible();
  if (evidence) await first.screenshot({ path: `${evidence}-grimoire-faction.png` });
  await first.getByRole("button", { name: "La Tour d’Ophir", exact: true }).click();
  await expect(first.getByRole("heading", { name: "0/20 cartes" })).toBeVisible();
  await first.getByRole("button", { name: "Utiliser le deck de départ" }).click();
  const contents = first.getByRole("complementary", { name: "Contenu du deck" });
  await expect(contents.getByRole("heading", { name: "20/20 cartes" })).toBeVisible();
  const deckSignature = contents.getByText("Signature : Dernière annotation", { exact: true });
  await expect(deckSignature).toBeVisible();
  await expect(deckSignature).toHaveCSS("color", "rgb(240, 201, 120)");
  await expect(first.locator(".grimoire-leaf .card-tile")).toHaveCount(8);
  const grimoireCard = first.locator(".grimoire-leaf .card-compact").first();
  const [cardBox, bodyBox, artBox] = await Promise.all([grimoireCard, grimoireCard.locator(".card-body"), grimoireCard.locator(".compact-art")].map(item => item.boundingBox()));
  expect(bodyBox!.height / cardBox!.height).toBeCloseTo(.34, 1);
  expect(artBox!.height / cardBox!.height).toBeGreaterThan(.4);
  const compactTitles = first.locator(".grimoire-leaf .card-compact .card-name strong");
  await expect(compactTitles).toHaveCount(8);
  expect(await compactTitles.evaluateAll(titles => titles.every(title => {
    const text = getComputedStyle(title);
    return title.textContent === title.getAttribute("title") && parseFloat(text.fontSize) >= 10 &&
      title.clientWidth > 0 && title.clientHeight >= parseFloat(text.lineHeight) - 1;
  }))).toBe(true);
  if (evidence) await first.screenshot({ path: `${evidence}-grimoire-spread.png` });
  await first.getByRole("button", { name: "Page suivante" }).click();
  await expect(first.locator(".grimoire-pages output")).toContainText("Page 2");
  await first.getByRole("button", { name: "Neutres", exact: true }).click();
  await first.getByLabel("Rechercher une carte").fill("Parade");
  await expect(first.getByRole("button", { name: "Ajouter Parade" })).toBeVisible();
  const parade = first.locator(".grimoire .card-tile").filter({ hasText: "Parade" });
  await expect(parade).not.toHaveAttribute("data-unowned");
  await expect(parade.locator(".deck-card-count")).toHaveText(/^0\/\d$/);
  await expect(first.getByRole("button", { name: "Ajouter Sceau vif" })).toHaveCount(0);
  const grimoirePreview = first.getByRole("complementary", { name: "Aperçu de la carte" });
  await parade.hover();
  await expect(grimoirePreview.locator(".card-name")).toHaveText("Parade");
  await expectReadablePreviewRules(grimoirePreview, cards.N02.text);
  const previewBounds = (await grimoirePreview.boundingBox())!;
  const deckBounds = (await contents.boundingBox())!;
  expect(previewBounds.x).toBeGreaterThanOrEqual(deckBounds.x + deckBounds.width);
  expect(previewBounds.width).toBeGreaterThan(200);
  if (jarlyEvidence) await first.screenshot({ path: `${jarlyEvidence}-grimoire.png` });
  await contents.getByRole("button", { name: "Retirer Baume gris" }).hover();
  await expect(grimoirePreview.locator(".card-name")).toHaveText("Baume gris");
  await expect(contents.getByRole("heading", { name: "20/20 cartes" })).toBeVisible();
  await first.getByLabel("Nom du deck").hover();
  await expect(grimoirePreview).toBeHidden();
  await first.setViewportSize({ width: 800, height: 520 });
  await parade.hover();
  await expect(grimoirePreview.locator(".card-name")).toHaveText("Parade");
  const compactPreview = (await grimoirePreview.boundingBox())!;
  expect(compactPreview.x + compactPreview.width).toBeLessThanOrEqual(800);
  expect(compactPreview.y + compactPreview.height).toBeLessThanOrEqual(520);
  await first.setViewportSize(viewport);
  if (evidence) await first.screenshot({ path: `${evidence}-grimoire-deck.png` });
  await first.getByLabel("Nom du deck").fill("Mon équipe");
  await first.getByRole("button", { name: "Enregistrer" }).click();
  await expect(first.getByRole("button", { name: "Supprimer" })).toBeVisible();
  await first.getByRole("button", { name: "Jouer", exact: true }).click();
  await first.getByText("Deck actif", { exact: true }).click();
  await first.getByLabel("Votre deck").selectOption({ label: "Mon équipe" });
  await second.getByText("Deck actif", { exact: true }).click();
  await second.getByLabel("Votre deck").selectOption("R");
  await first.getByRole("button", { name: "Partie privée", exact: true }).click();
  if (evidence) await first.locator(".private-lobby-panel").screenshot({ path: `${evidence}-lobby.png` });
  await first.getByRole("button", { name: "Créer un salon" }).click();
  const code = await first.getByTestId("lobby-code").innerText();
  await second.getByRole("button", { name: "Partie privée", exact: true }).click();
  await second.getByLabel("Code du salon").fill(code);
  await second.getByRole("button", { name: "Rejoindre", exact: true }).click();
  for (const page of [first, second]) await expect(page.getByRole("heading", { name: "Tour 1", exact: true })).toBeVisible();
  const duelWindow = first.getByRole("dialog", { name: "Arène · Partie privée" });
  await expect(duelWindow).toBeVisible();
  await expect(first.locator("main .identity")).toBeVisible();
  await expect(first.getByRole("navigation", { name: "Menu principal" })).toHaveCount(0);
  await expect(duelWindow.getByRole("group", { name: "Son du jeu" })).toBeVisible();
  const bounds = (await duelWindow.boundingBox())!;
  expect(bounds.x).toBeGreaterThan(30);
  expect(bounds.y).toBeGreaterThan(8);
  expect(bounds.x + bounds.width / 2).toBeCloseTo(viewport.width / 2, 0);
  expect(bounds.y + bounds.height / 2).toBeCloseTo(viewport.height / 2, 0);
  expect(bounds.width / viewport.width).toBeCloseTo(.71, 2);
  expect(bounds.height / viewport.height).toBeCloseTo(.94, 2);
  const boardBounds = (await duelWindow.locator(".combat-board").boundingBox())!;
  expect(bounds.height - boardBounds.height).toBeCloseTo(24, 0);
  const portraits = first.locator(".fighter .art");
  await expect(portraits).toHaveCount(6);
  await expect(portraits.first()).toHaveAttribute("src", /^\/cards\/[BRV]P\d+\.webp$/);
  await expect.poll(() => portraits.evaluateAll(images => images.map(img => (img as HTMLImageElement).naturalHeight))).toEqual(Array(6).fill(960));
  await expect(first.locator(".duel-champions .art")).toHaveCount(0);
  await expect(second.locator(".duel-champions .art")).toHaveCount(0);
  const openingDraw = first.locator('.duel-draw[data-camp="own"]');
  await expect(openingDraw.locator("span")).toHaveCount(5);
  expect(await openingDraw.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(5);
  for (const ms of [55, 215, 375]) {
    await openingDraw.evaluate((el, time) => {
      const arrivals = el.closest(".arena")!.querySelector(".hand")!.getAnimations({ subtree: true }).filter(a => a.id === "hand-arrival");
      [...el.getAnimations({ subtree: true }), ...arrivals].forEach(animation => {
        animation.pause();
        animation.currentTime = time;
      });
    }, ms);
    await expect(first.locator(".hand .hand-slot:visible")).toHaveCount(ms < 375 ? 0 : 1);
    if (evidence) await first.screenshot({ path: `${evidence}-draw-${ms}.png` });
  }
  await openingDraw.evaluate(el => {
    const arrivals = el.closest(".arena")!.querySelector(".hand")!.getAnimations({ subtree: true }).filter(a => a.id === "hand-arrival");
    [...el.getAnimations({ subtree: true }), ...arrivals].forEach(animation => animation.finish());
  });
  const active = await first.getByText("Votre initiative", { exact: true }).isVisible() ? first : second;
  const passive = active === first ? second : first;
  await expect(active.locator(".arena-rail").getByRole("button", { name: "Confirmer le duel" })).toBeVisible();
  await expect(passive.locator(".arena-rail").getByRole("status", { name: "En attente de l’adversaire" })).toBeVisible();
  await expect(active.locator(".duel-status")).toContainText("Choisissez vos héros");
  await expect(passive.locator(".duel-status")).toContainText("En attente de l’adversaire…");
  await expect(active.getByRole("button", { name: /Abandonner|Fermer le combat/ })).toHaveCount(0);
  const quit = active.getByRole("button", { name: "Quitter le combat" });
  await expect(quit).toBeVisible();
  active.once("dialog", async dialog => {
    expect(dialog.message()).toContain("La partie sera perdue.");
    await dialog.dismiss();
  });
  await quit.click();
  await expect(quit).toBeVisible();
  await expect(active.getByRole("group", { name: "Votre main" }).getByRole("progressbar", { name: "Temps restant" })).toHaveAttribute("data-color", "green");
  await expect(active.locator(".arena-rail time")).toHaveCount(0);
  const initialFighters = await Promise.all([".enemy-roster", ".own-roster"].map(async roster => {
    const fighter = active.locator(`${roster} [data-fighter]`).first();
    return { id: await fighter.getAttribute("data-fighter"), src: await fighter.locator(".art").getAttribute("src") };
  }));
  for (const page of [first, second]) {
    await expect(page.locator(".rail-card")).toHaveCount(0);
    await expect(page.locator(".arena-turn .initiative")).toHaveCount(1);
    await expect(page.locator(".duel-selection-hint")).toContainText("Le joueur à l’initiative choisit les deux héros");
    for (const plate of await page.locator(".duel-plate").all()) {
      expect(await plate.locator(".plate-counters > span").evaluateAll(counters => counters.map(counter => counter.getAttribute("title"))))
        .toEqual(["Cartes en main", "Cartes en pioche", "Cartes défaussées"]);
      await expect(plate.locator(".duel-wins")).toBeVisible();
    }
    const ownCounters = page.locator(".duel-plate-own .plate-counters > span");
    for (const counter of await ownCounters.all()) {
      const { width, height } = (await counter.boundingBox())!;
      expect(width).toBeCloseTo(34, 0);
      expect(height).toBeCloseTo(44, 0);
    }
  }
  for (const screen of [{ width: 853, height: 480 }, active.viewportSize()!]) {
    await active.setViewportSize(screen);
    await active.getByLabel("Votre ligne").getByRole("button").first().hover();
    await expectZoomClearOfBubbles(active);
  }
  await active.getByLabel("Votre ligne").getByRole("button").first().click();
  await expect(active.locator(".duel-champions .art")).toHaveCount(1);
  await expect(active.locator(".duelist-portrait")).toHaveCSS("animation-name", "duelist-enter");
  await expect(active.locator(".duelist-portrait")).toHaveCSS("animation-duration", "0.3s");
  await expect(active.locator(`[data-fighter="${initialFighters[1].id}"]`)).toHaveCount(0);
  const portrait = active.locator(".duelist-portrait");
  await portrait.locator("img").evaluate((img: HTMLImageElement) => img.decode());
  for (const ms of [0, 35, 145, 295, 320]) {
    const frame = await portrait.evaluate((el, time) => {
      const animation = el.getAnimations().find(animation => (animation as CSSAnimation).animationName === "duelist-enter")!;
      animation.pause();
      animation.currentTime = time;
      const id = el.parentElement!.dataset.duelist;
      return {
        center: el.getBoundingClientRect().toJSON(),
        copies: document.querySelectorAll(`[data-duelist="${id}"], [data-fighter="${id}"]`).length,
      };
    }, ms);
    expect(frame.copies).toBe(1);
    expect(frame.center.width).toBeGreaterThan(0);
    if (evidence) await active.screenshot({ path: `${evidence}-slide-${ms}.png` });
  }
  await portrait.evaluate(el => el.getAnimations().forEach(animation => animation.finish()));
  await active.getByLabel("Ligne adverse").getByRole("button").first().click();
  await expect(active.locator(".duel-champions .art")).toHaveCount(2);
  await expect((active === first ? second : first).locator(".duel-champions .art")).toHaveCount(0);
  const readyHero = active.locator(".own-roster .fighter").first();
  await expect(readyHero).toHaveAttribute("aria-disabled", "false");
  await expect(readyHero).toHaveCSS("filter", "none");
  await expectHandAvailability(active, "none");
  await expectHandAvailability(passive, "none");
  await expect.poll(() => active.locator(".duel-champions .art").evaluateAll(images => images.map(img => (img as HTMLImageElement).naturalHeight))).toEqual([960, 960]);
  for (const [i, roster] of [".enemy-roster", ".own-roster"].entries()) {
    const thumbnail = passive.locator(`${roster} .fighter`).first();
    await expect(thumbnail).toHaveAttribute("aria-disabled", "true");
    await expect(thumbnail).toHaveCSS("filter", dimmedFilter);
    await thumbnail.press("Enter");
    await expect(passive.locator(".duel-champions .art")).toHaveCount(0);
    await thumbnail.blur();
    await expect(thumbnail.locator(".card-compact")).toBeVisible();
    await expect(thumbnail.locator(".card-body")).toBeVisible();
    await thumbnail.hover();
    const body = passive.locator(".arena-detail .card-body");
    await expectVisibleHeroRules(body, "Passif");
    await expectVisibleHeroRules(body, "Ordre");
    const portrait = active.locator(".duel-champions .art").nth(i);
    await expect(portrait).toHaveAttribute("src", initialFighters[i].src!.replace(".webp", "-cutout.webp"));
    expect(await portrait.evaluate(async (img: HTMLImageElement) => {
      await img.decode();
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth; canvas.height = img.naturalHeight;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(img, 0, 0);
      return [[0, 0], [img.naturalWidth - 1, 0]].map(([x, y]) => ctx.getImageData(x, y, 1, 1).data[3]);
    })).toEqual([0, 0]);
  }
  await expect(active.locator(".duelist-portrait .art").first()).toHaveCSS("transform", "none");
  await expect(active.locator(".duel-gems")).toHaveCount(2);
  await expect(active.locator(".duel-gems").first().locator(".stat-gem > img")).toHaveCount(4);
  for (const page of [first, second]) {
    expect(await page.locator(".arena-canvas").evaluate(e => getComputedStyle(e).backgroundImage)).toContain("/ui/arena_bg.webp");
    await expect(page.getByLabel("Votre code de récupération")).toHaveCount(0);
  }
  await expect(first.locator(".duel-plate-enemy")).toContainText(`B${tag}`);
  await expect(second.locator(".duel-plate-enemy .avatar")).toHaveAttribute("src", uploadedAvatar);
  for (const size of [viewport, { width: 1920, height: 1080 }]) {
    await first.setViewportSize(size);
    expect(await first.evaluate(() => document.documentElement.scrollHeight)).toBe(size.height);
  }
  await first.setViewportSize(viewport);
  await first.setViewportSize({ width: 800, height: 450 });
  const miniHero = first.locator(".own-roster .hero-card").first();
  await expect(miniHero.locator(".compact-emblem img")).toBeVisible();
  await expect(miniHero.locator(".compact-emblem img")).toHaveAttribute("width", "64");
  await expect(miniHero.locator(".stat-gem b").first()).toBeVisible();
  for (const [hero, preceding] of [[miniHero, first.locator(".arena-rail h2")], [first.locator(".enemy-roster .hero-card").first(), first.locator(".duel-plate-enemy")]]) {
    const badge = (await hero.locator(".compact-emblem").boundingBox())!;
    const hud = (await preceding.boundingBox())!;
    expect(badge.y).toBeGreaterThan(hud.y + hud.height);
  }
  if (evidence) await first.screenshot({ path: `${evidence}-mini-hero.png` });
  await first.setViewportSize(viewport);
  await first.locator(".own-roster .fighter-item").first().hover();
  const heroPreview = first.locator(".arena-detail");
  await expect(heroPreview.locator(".art")).toBeVisible();
  const previewSize = (await heroPreview.boundingBox())!;
  expect(previewSize.width / previewSize.height).toBeCloseTo(5 / 7, 2);
  const previewBody = (await heroPreview.locator(".card-body").boundingBox())!;
  for (const gem of await heroPreview.locator(".stat-gem").all()) {
    const gemSize = (await gem.boundingBox())!;
    expect(gemSize.y + gemSize.height).toBeLessThan(previewSize.y + previewSize.height);
    expect(gemSize.x + gemSize.width).toBeGreaterThan(previewBody.x + previewBody.width - 2);
  }
  await expect(heroPreview.locator(".stat-gem")).toHaveCount(4);
  expect(await heroPreview.locator(".stat-gem").evaluateAll(gems => gems.map(gem => gem.getAttribute("data-stat"))))
    .toEqual(["spirit", "attack", "defense", "hp"]);
  await expect(heroPreview.locator('[data-stat="hp"] b')).toHaveText(/^\d+\/\d+$/);
  await expect(heroPreview.locator(".hero-faction-mark img")).toBeVisible();
  await expect(heroPreview.locator(".hero-race-mark").first()).toBeVisible();
  await expect(heroPreview.getByRole("img", { name: /^Classe : / })).toBeVisible();
  await expectHeroCorner(heroPreview.locator(".hero-card"));
  const artBounds = (await heroPreview.locator(".card-art-window").boundingBox())!;
  expect(artBounds.width / previewSize.width).toBeCloseTo(.91, 1);
  expect((previewBody.y - previewSize.y) / previewSize.height).toBeCloseTo(.70, 1);
  expect((await heroPreview.locator('[data-stat="hp"]').boundingBox())!.y).toBeGreaterThan(previewBody.y);
  await expect(heroPreview.locator(".hero-classes b")).not.toBeEmpty();
  await expect(heroPreview.locator(".hero-order-mark")).toBeVisible();
  await expect(heroPreview.locator(".card-art-window .art")).toHaveCSS("object-fit", "cover");
  await expect(heroPreview.locator(".card-kind")).toHaveCount(0);
  await expect(heroPreview.locator(".card-body")).toContainText("Passif");
  await expect(heroPreview.locator(".card-body")).toContainText("Ordre");
  await first.mouse.move(0, 0);
  await first.locator(".own-roster .fighter").first().focus();
  await expect(heroPreview).toBeVisible();
  if (evidence) await first.screenshot({ path: `${evidence}-hero-preview.png` });
  const enemyPortrait = active.locator(".duelist-portrait").first();
  await enemyPortrait.focus();
  await expect(active.locator(".duelist-order").first()).toContainText((await enemyPortrait.getAttribute("aria-label"))!.replace("Examiner ", ""));
  await expect(active.locator(".arena-detail")).toBeVisible();
  await active.getByRole("button", { name: /^Jarly Kyrk ·/ }).click();
  const jarlyPortrait = active.locator('.duel-champions .art[src="/cards/RP2-cutout.webp"]');
  await expect(jarlyPortrait).toBeVisible();
  await expect(active.locator('.duel-roster .art[src="/cards/RP2.webp"]')).toHaveCount(0);
  if (jarlyEvidence) {
    await active.mouse.move(0, 0);
    await active.screenshot({ path: `${jarlyEvidence}-arena.png` });
  }
  await jarlyPortrait.hover();
  await expect(active.locator(".duelist-order").filter({ hasText: "Jarly Kyrk" })).toBeVisible();
  await expect(active.locator(".arena-detail .card-name")).toHaveText("Jarly Kyrk");
  if (jarlyEvidence) await active.screenshot({ path: `${jarlyEvidence}-preview.png` });
  for (const fighter of initialFighters) {
    const original = active.locator(`[data-fighter="${fighter.id}"] .fighter`);
    if (await original.isVisible()) await original.click();
  }
  const confirmDuel = active.getByRole("button", { name: "Confirmer le duel" });
  const waiting = (page: Page) => page.getByRole("status", { name: "En attente de l’adversaire" });
  await expect(confirmDuel).toHaveAttribute("data-control", "play");
  await expect(waiting(active === first ? second : first).locator("svg")).toBeVisible();
  if (controlsEvidence) await active.screenshot({ path: `${controlsEvidence}-pair.png` });
  await confirmDuel.click();
  for (const page of [first, second]) {
    const pass = page.getByRole("button", { name: "Passer", exact: true });
    await expect(pass).toHaveAttribute("data-control", "play");
    await expect(page.locator(".duel-status")).toHaveText("Choisissez vos cartes");
    const enemyRail = (await page.getByRole("group", { name: "Cartes adverses engagées" }).boundingBox())!;
    const ownRail = (await page.getByRole("group", { name: "Vos cartes engagées" }).boundingBox())!;
    expect(enemyRail.y + enemyRail.height).toBeLessThan(ownRail.y);
    const fighters = await page.locator(".duel-champions [data-duelist]").evaluateAll(heroes => heroes.map(hero => hero.getAttribute("data-duelist")));
    expect(fighters).toHaveLength(2);
    for (const id of fighters) await expect(page.locator(`.duel-roster [data-fighter="${id}"]`)).toHaveCount(0);
    await expect(page.locator(".duel-roster .fighter")).toHaveCount(4);
    await expect(page.locator(".hand .card")).toHaveCount(5);
    await expect(page.locator(".hand .compact-kind").first()).toBeVisible();
    await expect(page.locator(".hand .card-name").first()).toBeVisible();
    const slots = page.locator(".hand-slot");
    await expectHandAvailability(page, "some");
    if (page === first) {
      const preview = page.locator(".arena-detail > .card");
      for (const size of [viewport, { width: 1920, height: 1080 }]) {
        await page.setViewportSize(size);
        await page.mouse.move(0, 0);
        await expect(preview).toBeHidden();
        const miniCards = page.locator(".hand-slot > .card");
        await miniCards.evaluateAll(cards => Promise.allSettled(cards.flatMap(card => card.getAnimations().map(animation => animation.finished))));
        await expectIllustratedThumbnails(miniCards);
        const [left, center, right] = await Promise.all([miniCards.first(), miniCards.nth(2), miniCards.last()].map(card => card.boundingBox()));
        expect(left!.y).toBe(center!.y);
        expect(right!.y).toBe(center!.y);
        expect((await miniCards.nth(1).boundingBox())!.x).toBeGreaterThan(left!.x + left!.width);
        expect(center!.width / (await page.locator(".arena").boundingBox())!.width).toBeCloseTo(.057, 2);
        expect(left!.y + left!.height).toBeLessThan(size.height);
        expect(right!.y + right!.height).toBeLessThan(size.height);
        if (evidence) {
          await miniCards.locator(".art").evaluateAll(images => Promise.all(images.map(image => (image as HTMLImageElement).decode())));
          await page.screenshot({ path: `${evidence}-rest-${size.height}p.png` });
        }
        const miniName = await miniCards.nth(2).locator(".card-name").innerText();
        await slots.nth(2).hover();
        await expect(preview.locator(".card-name")).toHaveText(miniName);
        await expectUnclippedTitles(preview);
        await expect(preview.locator(".card-body")).toBeVisible();
        await expect(preview.locator(".card-body")).toContainText(Object.values(cards).find(card => card.name === miniName)!.text);
        expect(await preview.locator(".card-body").evaluate(el => el.scrollHeight <= el.clientHeight)).toBe(true);
        const handBox = await page.locator(".hand").boundingBox();
        const portraitBox = await page.locator(".duel-champions").boundingBox();
        const rosterBox = await page.locator(".own-roster").boundingBox();
        const previewBox = await preview.boundingBox();
        expect(previewBox!.width / previewBox!.height).toBeCloseTo(5 / 7, 2);
        expect((await preview.locator(".art").boundingBox())!.height).toBeGreaterThan(30);
        const ownHeroes = page.locator(".own-roster .fighter .card");
        const enemyHeroes = page.locator(".enemy-roster .fighter .card");
        const board = (await page.locator(".combat-board").boundingBox())!;
        for (let i = 0; i < 2; i++) {
          const own = (await ownHeroes.nth(i).boundingBox())!;
          const enemy = (await enemyHeroes.nth(i).boundingBox())!;
          expect(own.width).toBeCloseTo(enemy.width, 2);
          expect(own.height).toBeCloseTo(enemy.height, 2);
          const rosterWidth = Math.min(.154 * board.width, .29 * board.height * 5 / 7);
          const slot = (await page.locator(".own-roster .fighter-item").nth(i).boundingBox())!;
          expect(slot.width).toBeCloseTo(rosterWidth, 0);
          expect(slot.height).toBeCloseTo(rosterWidth * 7 / 5, 0);
          expect(own.y + own.height).toBeLessThan(handBox!.y);
          for (const hero of [ownHeroes.nth(i), enemyHeroes.nth(i)]) {
            const banner = (await hero.locator(".card-name").boundingBox())!;
            const art = (await hero.locator(".art").boundingBox())!;
            const gems = (await hero.locator(".hero-stats").boundingBox())!;
            expect(gems.y).toBeGreaterThan(Math.max(banner.y + banner.height, art.y));
            expect(gems.y).toBeLessThan(art.y + art.height);
            expect(gems.y + gems.height).toBeGreaterThan(art.y + art.height);
          }
        }
        const controlBox = (await pass.boundingBox())!;
        const railBox = (await page.locator(".arena-rail").boundingBox())!;
        expect(controlBox.x).toBeGreaterThan(rosterBox!.x + rosterBox!.width);
        expect(controlBox.x).toBeGreaterThan(portraitBox!.x);
        expect(controlBox.x + controlBox.width).toBeGreaterThan(board.x + board.width * .98);
        expect(controlBox.y + controlBox.height / 2).toBeCloseTo(railBox.y + railBox.height / 2, 0);
        expect(controlBox.y + controlBox.height).toBeLessThan(handBox!.y);
        const plate = (await page.locator(".duel-plate-own").boundingBox())!;
        expect(left!.x).toBeGreaterThan(plate.x + plate.width);
        const order = (await page.locator(".duelist-order").last().boundingBox())!;
        const statSizes = await page.locator(".duel-gems .stat-gem > img").evaluateAll(images => images.map(img => {
          const { width, height } = img.getBoundingClientRect();
          return [width, height];
        }));
        expect(statSizes).toHaveLength(8);
        statSizes.slice(0, 4).forEach(([width, height], index) => {
          expect(width).toBeCloseTo(statSizes[index + 4][0], 2);
          expect(height).toBeCloseTo(statSizes[index + 4][1], 2);
        });
        for (const [camp, stat] of [["enemy", "spirit"], ["own", "hp"]]) {
          const duelist = page.locator(`.duel-hero[data-camp="${camp}"]`);
          const hero = heroes[(await duelist.getAttribute("data-duelist"))!.split("-")[1]];
          const gem = duelist.locator(`.stat-gem[data-stat="${stat}"]`);
          const medals = gem.getByRole("group", { name: "Faction, races et classes" });
          await expect(medals.getByRole("img")).toHaveCount(1 + Number(!!hero.races.length) + Number(!!hero.classes.length));
          await expect(medals.getByRole("img", { name: `Faction : ${factions[hero.faction].name}` })).toBeVisible();
          for (const [label, values] of [["Race", hero.races], ["Classe", hero.classes]] as const) {
            if (!values.length) continue;
            const medal = medals.getByRole("img", { name: `${label} : ${values.join(" · ")}` });
            await expect(medal).toBeVisible();
            await expect(medal).toHaveAttribute("title", values.join(" · "));
            await expect(medal.locator(".medallion-cross")).toHaveCount(Number(values.length > 1));
            await expect(medal.locator("img")).toHaveCount(Number(values.length === 1));
          }
          await expect(duelist.locator(".duelist-order .duelist-medallions")).toHaveCount(0);
          await expect(duelist.locator(".duelist-order")).toContainText(hero.order);
          expect(await duelist.locator(".duelist-order").evaluate(el => el.scrollHeight <= el.clientHeight)).toBe(true);
          const gemBox = (await gem.boundingBox())!, medalBox = (await medals.boundingBox())!;
          expect(gemBox.x - medalBox.x - medalBox.width).toBeCloseTo(4, 0);
          expect(medalBox.y + medalBox.height / 2).toBeCloseTo(gemBox.y + gemBox.height / 2, 0);
        }
        const reserve = ownHeroes.first();
        const reserveId = (await reserve.locator("xpath=ancestor::*[@data-fighter]").getAttribute("data-fighter"))!.split("-")[1];
        await expect(reserve.getByRole("img", { name: factions[heroes[reserveId].faction].name, exact: true })).toBeVisible();
        await expect(ownHeroes.first().getByRole("img", { name: /^Race :/ }).first()).toBeVisible();
        expect(order.x).toBeGreaterThanOrEqual(rosterBox!.x + rosterBox!.width);
        expect(order.y + order.height).toBeLessThan(handBox!.y);
        await expectZoomClearOfBubbles(page);
        expect(previewBox!.width).toBeGreaterThan(center!.width * 1.3);
        expect(await page.evaluate(() => getComputedStyle(document.body).overflow)).toBe("hidden");
        if (evidence) {
          await preview.locator(".art").evaluate((img: HTMLImageElement) => img.decode());
          await page.screenshot({ path: `${evidence}-hand-${size.height}p.png` });
        }
      }
      await page.setViewportSize(viewport);
    }
    const playable = page.locator(selectableHandCard).first();
    const selectedName = (await playable.getAttribute("aria-label"))!;
    await playable.hover();
    await expect(playable).toBeVisible();
    await expect(page.locator(".arena-detail .card-name")).toHaveText(selectedName);
    await expect(page.locator(".arena-detail")).toHaveCSS("pointer-events", "none");
    if (controlsEvidence && page === first) await first.screenshot({ path: `${controlsEvidence}-hover-slot-1280.png` });
    await playable.click();
    const selection = page.getByRole("button", { name: `Retirer ${selectedName}` });
    await expect(selection.locator("..").locator(".rail-surface .card-name")).toHaveText(selectedName);
    if (controlsEvidence && page === first) await first.screenshot({ path: `${controlsEvidence}-selected-slot-1280.png` });
    await selection.click();
    await expect(page.locator('.hand-slot[data-selected="true"]')).toHaveCount(0);
    await playable.click();
    await expect(page.locator('.hand-slot[data-selected="true"]')).toHaveCount(1);
    await expect(page.locator(".arena-detail .card-name"))
      .toHaveText(await page.locator('.hand-slot[data-selected="true"] .card-name').innerText());
    await page.mouse.move(0, 0);
    await expect(page.locator(".arena-detail")).toBeHidden();
    await expect(page.locator('.hand-slot[data-selected="true"]')).toHaveCount(1);
    const engage = page.getByRole("button", { name: "Verrouiller les cartes" });
    await expect(engage.locator("svg")).toBeVisible();
    if (controlsEvidence && page === first) await first.screenshot({ path: `${controlsEvidence}-engage.png` });
    await engage.click();
    if (page === first) {
      await expect(waiting(first).locator("svg")).toBeVisible();
      await expectHandAvailability(first, "none");
      if (controlsEvidence) await first.screenshot({ path: `${controlsEvidence}-wait.png` });
      const engaged = first.getByLabel(/^Engagement 1 ·/);
      await expect(engaged).toBeVisible();
      await expect(engaged.locator(".card-name strong")).not.toBeEmpty();
      await expect(engaged.locator(".rail-surface")).toHaveCSS("opacity", "1");
      await engaged.evaluate(el => Promise.all(el.getAnimations({ subtree: true }).map(a => a.finished)));
      await expectIllustratedThumbnails(engaged.locator(".card"));
      const engagedBox = (await engaged.locator(".card").boundingBox())!;
      expect(engagedBox.width / (await first.locator(".arena").boundingBox())!.width).toBeCloseTo(.063, 2);
      expect(engagedBox.width / engagedBox.height).toBeCloseTo(5 / 7, 2);
      await expect(second.locator(".rail-own img")).toHaveCount(0);
      await expect(second.locator(".duel-replay-card")).toHaveCount(0);
      if (evidence) await first.screenshot({ path: `${evidence}-engagement.png`, animations: "disabled" });
    }
  }
  const replaySides = await Promise.all([first, second].map(async page => {
    const card = page.locator(".duel-replay-card");
    await expect(card).toBeVisible();
    const origin = await card.getAttribute("data-origin");
    const firstCard = await card.getAttribute("data-card");
    if (page === first && evidence) {
      await card.locator(".art").evaluate((img: HTMLImageElement) => img.decode());
      await card.evaluate(element => element.getAnimations().forEach(animation => { animation.pause(); animation.currentTime = 270; }));
      await page.screenshot({ path: `${evidence}-played-card.png` });
    }
    await expect(card).toHaveAttribute("data-origin", origin === "own" ? "enemy" : "own");
    await expect(card.locator(".card-body")).toBeVisible();
    const secondCard = await card.getAttribute("data-card");
    const damage = page.locator('.duel-float[data-effect="damage"][data-gem=hp][data-negative]').first();
    await expect(damage).toBeVisible();
    await expect(damage).toContainText(/PV −\d+/);
    await expect(page.locator(".duel-impact")).toHaveCount(1);
    await expect(page.locator(".duel-impact")).toHaveAttribute("data-damage", /magic|direct|strike|physical/);
    await expect(page.locator(".duel-float")).toHaveCount(1);
    if (controlsEvidence && page === first) await first.screenshot({ path: `${controlsEvidence}-damage-stats-1280.png` });
    if (page === first && evidence) {
      await page.locator(".duel-impact").first().evaluate(el => el.getAnimations().forEach(animation => {
        animation.pause();
        animation.currentTime = 90;
      }));
      await page.screenshot({ path: `${evidence}-damage.png` });
    }
    const discardReady = page.getByRole("button", { name: "Garder la main" });
    await expect(page.locator(".duel-status")).toHaveText("Défaussez ou gardez votre main");
    await expect(page.getByRole("button", { name: "Passer l’animation" })).toHaveCount(0);
    await expect(discardReady).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole("group", { name: /cartes .*engagées/ })).toHaveCount(0);
    await expect(page.locator(".duel-replay-card, .duel-impact, .duel-draw")).toHaveCount(0);
    return { origin, cards: [firstCard, secondCard] };
  }));
  expect(replaySides[0].origin).not.toBe(replaySides[1].origin);
  expect(replaySides[0].cards).toEqual(replaySides[1].cards);
  for (const page of [first, second]) {
    await expect(page.locator(".fighter.tilted")).toHaveCount(2);
    await expect(page.locator(".duel-champions [data-duelist]")).toHaveCount(0);
  }
  if (evidence) {
    await first.mouse.move(0, 0);
    await first.screenshot({ path: `${evidence}-duel.png` });
    const desktop = first.viewportSize()!;
    await first.setViewportSize({ width: 844, height: 390 });
    await expect(first.locator(".hand").first()).toBeVisible();
    expect(await first.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(844);
    await first.screenshot({ path: `${evidence}-landscape.png`, fullPage: true });
    await first.setViewportSize(desktop);
  }
  await first.getByRole("button", { name: "Garder la main" }).click();
  await expect(waiting(first).locator("svg")).toBeVisible();
  await expectHandAvailability(first, "none");
  await expectHandAvailability(second, "all");
  await second.locator(selectableHandCard).first().click();
  const discard = second.getByRole("button", { name: "Défausser", exact: true });
  await expect(second.locator(".arena-rail").getByRole("button", { name: "Défausser", exact: true })).toBeVisible();
  await expect(discard).toHaveAttribute("data-control", "discard");
  await expect(discard.locator("svg")).toBeVisible();
  if (controlsEvidence) await second.screenshot({ path: `${controlsEvidence}-discard.png` });
  await discard.click();
  await expect(second.locator(".duel-discard-flight > div")).toHaveCount(1);
  await expect(first.getByRole("heading", { name: "Tour 2", exact: true })).toBeVisible();
  await expect(second.locator('.duel-draw[data-camp="own"] > span').first()).toBeAttached();
  await first.reload();
  await expect(first.getByRole("heading", { name: "Tour 2", exact: true })).toBeVisible();
  for (const page of [first, second]) {
    await page.getByRole("button", { name: "Journal", exact: true }).click();
    const events = page.getByRole("region", { name: "Historique du duel" });
    await expect(events).toBeVisible();
    await expect(events.getByRole("listitem").first()).toBeVisible();
    expect(await events.evaluate(el => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(14);
    const played = await events.locator("summary[data-card]").evaluateAll(items => items.map(item => item.getAttribute("data-card")));
    expect(played).toEqual(replaySides[0].cards);
    for (const row of await events.locator("details").filter({ hasText: /PV/ }).all()) {
      await row.locator("summary").click();
    }
    await expect(events.getByText(/Résultat : .*PV/).first()).toBeVisible();
    await expect(page.locator(".arena")).toBeHidden();
    if (evidence && page === first) await page.screenshot({ path: `${evidence}-combat-log.png` });
    await page.getByRole("button", { name: "Combat", exact: true }).click();
  }
  if (process.env.FACTION_SCREENSHOT) await first.screenshot({ path: process.env.FACTION_SCREENSHOT, fullPage: true });
  async function finish() {
    await forfeitMatch(second);
    const result = first.getByRole("region", { name: "Bilan du combat" });
    const defeat = second.getByRole("region", { name: "Bilan du combat" });
    const local = (page: Page) => page.locator('.match-profile[data-side="own"]');
    const opponent = (page: Page) => page.locator('.match-profile[data-side="enemy"]');
    await expect(result.getByRole("heading", { name: "Victoire !", exact: true })).toBeVisible();
    await expect(defeat.getByRole("heading", { name: "Défaite", exact: true })).toBeVisible();
    await expect(result.locator(".match-reason")).toHaveText("Ton adversaire a abandonné.");
    await expect(defeat.locator(".match-reason")).toHaveText("Tu as abandonné.");
    await expect(result.getByText("PARFAIT", { exact: true })).toHaveCount(0);
    await expect(result.locator(".match-points")).toHaveCount(2);
    await expect(result.locator('.match-points[data-outcome="win"]')).toHaveCSS("background-color", "rgb(73, 94, 62)");
    await expect(defeat.getByRole("group", { name: "Vos points totaux" })).toHaveCSS("background-color", "rgb(113, 63, 63)");
    await expect(result.getByRole("table")).toHaveCount(0);
    if (!firstVictoryCaptured) {
      await expect(result).toHaveAttribute("data-counting", "true");
      if (evidence) await first.screenshot({ path: `${evidence}-abandon-compteur.png` });
    }
    await expect(result).toHaveAttribute("data-counting", "false");
    await expect(result.getByText(/\+5 épées/)).toBeVisible();
    if (!firstVictoryCaptured) {
      firstVictoryCaptured = true;
      await expect(result.locator(".match-result-banner")).toContainText("Tour 2");
      await expect(local(first).locator(".match-player-name")).toHaveText(`A${tag}`);
      await expect(opponent(first).locator(".match-player-name")).toHaveText(`B${tag}`);
      await expect(local(first).locator(".avatar")).toHaveAttribute("src", uploadedAvatar);
      await expect(opponent(first).locator(".avatar")).toHaveAttribute("src", "/cards/RP1.webp");
      for (const [panel, faction] of [[result, "B"], [defeat, "R"]] as const) {
        await expect(panel.getByRole("list")).toHaveCount(1);
        const line = panel.getByRole("list", { name: "Vos héros" }).getByRole("listitem");
        const team = starterDecks.find(deck => deck.heroes[0].startsWith(faction))!;
        await expect(line.locator("strong")).toHaveText(team.heroes.map(id => heroes[id].name));
        for (const member of await line.all()) await expect(member.locator(".match-hp-label")).toHaveText(/^\d+\/\d+$|^Éliminé · 0 PV$/);
      }
      expect((await local(first).boundingBox())!.x).toBeLessThan((await opponent(first).boundingBox())!.x);
      if (evidence) await first.screenshot({ path: `${evidence}-abandon.png` });
      await first.setViewportSize({ width: 853, height: 480 });
      const [banner, lineup, menu, panel] = await Promise.all([
        result.locator(".match-result-banner").boundingBox(), result.getByRole("list", { name: "Vos héros" }).boundingBox(),
        result.getByRole("button", { name: "Menu" }).boundingBox(), result.boundingBox(),
      ]);
      expect(banner!.y + banner!.height).toBeLessThanOrEqual(lineup!.y);
      expect(menu!.y + menu!.height).toBeLessThanOrEqual(panel!.y + panel!.height);
      expect(await result.locator(".match-hp-label, .match-digit").evaluateAll(labels =>
        labels.every(label => parseFloat(getComputedStyle(label).fontSize) >= 10))).toBe(true);
      if (evidence) await first.screenshot({ path: `${evidence}-abandon-853.png` });
      await first.setViewportSize(viewport);
      await expect(defeat).toHaveAttribute("data-counting", "false");
      await expect(defeat.locator(".match-reward")).toHaveText("Tu gagnes +0 épées");
      for (const [left, right] of [[0, 1], [1, 0]]) {
        const points = result.locator(".match-points").nth(left).locator(".sr-only");
        await expect(points).toHaveText(/^\d{3,}$/);
        await expect(defeat.locator(".match-points").nth(right).locator(".sr-only")).toHaveText(await points.innerText());
      }
      if (evidence) await second.screenshot({ path: `${evidence}-defaite.png` });
    }
    await Promise.all([first, second].map(page => page.getByRole("button", { name: "Menu", exact: true }).click()));
  }
  let firstVictoryCaptured = false;
  await finish();
  await expect(first.getByRole("complementary", { name: "Progression" }).getByText("1 victoire", { exact: true })).toBeVisible();
  await expect(balances.getByRole("img", { name: "5 épées" })).toBeVisible();
  await expect(balances.getByRole("img", { name: "1 booster gratuit" })).toBeVisible();
  await expect(social.getByRole("listitem")).toHaveText([`B${tag}`]);
  const [ranking] = await Promise.all([
    first.waitForResponse(response => response.url().endsWith("/api/game") &&
      response.request().method() === "POST" && response.request().postDataJSON().op === "leaderboard"),
    first.getByRole("button", { name: "Classement", exact: true }).click(),
  ]);
  expect(ranking.ok()).toBe(true);
  const { leaders }: { leaders: { pseudo: string; wins: number }[] } = await ranking.json();
  expect(leaders.length).toBeGreaterThan(0);
  await expect(first.getByRole("table").getByRole("cell")).toHaveText(leaders.flatMap(leader => [
    String(leaders.findIndex(entry => entry.wins === leader.wins) + 1), leader.pseudo, String(leader.wins),
  ]));
  await first.getByRole("button", { name: "Boutique", exact: true }).click();
  await expect(first.getByRole("status", { name: "1 booster(s) gratuit(s) · 5 épées" })).toBeVisible();
  await first.getByRole("button", { name: "Ouvrir un booster gratuit" }).click();
  await expect(first.locator(".booster-pack.opened .pack-half")).toHaveCount(2);
  await expect(first.getByRole("heading", { name: "Carte obtenue" })).toHaveCount(0);
  await expect(first.locator(".draw .card-flip .card")).toHaveCount(0);
  if (evidence) {
    const scene = first.locator(".pack-display");
    await scene.scrollIntoViewIfNeeded();
    await scene.evaluate(e => e.getAnimations({ subtree: true }).forEach(a => { a.pause(); a.currentTime = 520; }));
    await first.screenshot({ path: `${evidence}-booster-slice.png` });
    await scene.evaluate(e => e.getAnimations({ subtree: true }).forEach(a => a.play()));
  }
  await first.getByRole("button", { name: "Retourner la carte" }).click();
  await expect(first.locator(".draw .card-flip .card")).toHaveCount(1);
  if (evidence) {
    await first.locator(".draw .art").evaluate((img: HTMLImageElement) => img.decode());
    await first.locator(".draw .card-flip").evaluate(e => Promise.allSettled(e.getAnimations().map(a => a.finished)));
    await first.screenshot({ path: `${evidence}-booster.png` });
  }
  await first.getByRole("button", { name: "Terminé" }).click();
  await expect(first.getByRole("status", { name: "0 booster(s) gratuit(s) · 5 épées" })).toBeVisible();
  await first.getByRole("button", { name: "Jouer", exact: true }).click();
  for (let i = 0; i < 3; i++) {
    await first.getByRole("button", { name: "Combat", exact: true }).click();
    await expect(first.getByText(/En file « Combat »/)).toBeVisible();
    await second.getByRole("button", { name: "Combat", exact: true }).click();
    await finish();
  }
  await first.getByRole("button", { name: "Boutique", exact: true }).click();
  await expect(first.getByRole("status", { name: "0 booster(s) gratuit(s) · 20 épées" })).toBeVisible();
  await first.getByRole("button", { name: "Acheter et ouvrir · 20 épées" }).click();
  await first.getByRole("button", { name: "Retourner la carte" }).click();
  await first.getByRole("button", { name: "Terminé" }).click();
  await expect(first.getByRole("status", { name: "0 booster(s) gratuit(s) · 0 épées" })).toBeVisible();
  await second.getByRole("button", { name: "Boutique", exact: true }).click();
  await expect(second.getByRole("status", { name: "1 booster(s) gratuit(s) · 0 épées" })).toBeVisible();
  await Promise.all([a.close(),b.close()]);
});

for (const result of ["victoire", "defaite", "egalite", "parfait"] as const) {
  test(`bilan · ${result} : PV finaux, scores et récompense serveur`, async ({ page, browserName }) => {
    const now = Date.now(), rng = () => 0;
    const initial = start([starterDecks[0], starterDecks[1]], now, rng);
    const state = perform(initial, 0, { kind: "pair", own: 2, enemy: 2 }, now, rng);
    const side = result === "defaite" ? 1 : 0, perfect = result === "parfait", draw = result === "egalite";
    state.phase = "done";
    state.winner = draw ? "draw" : 0;
    state.reason = "Forfait : délais expirés";
    const finalHp = [[7, 12, perfect ? 8 : 0], [10, 14, 0]];
    const impacts = state.players.flatMap((player, s) => player.line.map((hero, i) => ({
      side: s as 0 | 1, hero: hero.id, delta: finalHp[s][i] - hero.hp,
    })));
    state.duel = {
      turn: state.turn,
      opening: state.players.map(player => {
        const hero = player.line[2];
        return { hero: hero.id, hp: hero.hp, stats: heroes[hero.id] };
      }),
      steps: [{ label: "Derniers coups", impacts }, { label: "Éliminations", impacts: [],
        defeated: impacts.filter(hit => finalHp[hit.side][2] === 0 && hit.hero === state.players[hit.side].line[2].id) }],
    };
    state.duelHistory = [state.duel];
    state.players.forEach((player, s) => {
      player.score = s === 0 ? 1048 : 26;
      player.line.forEach((hero, i) => { hero.hp = finalHp[s][i]; hero.dead = hero.hp === 0; });
    });
    const id = `bilan-${result}`;
    let acknowledged = false;
    await page.route("**/api/game", route => {
      switch (route.request().postDataJSON().op) {
        case "lobby": return route.fulfill({ json: acknowledged ? {} : { match: id } });
        case "view": return route.fulfill({ json: { ...playerView(state, side), id, mode: "private", version: 1, names: ["Aurore", "Silex"], wins: [12, 9] } });
        case "ack":
          acknowledged = true;
          return route.fulfill({ json: {} });
        default: return route.continue();
      }
    });
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto("/");
    await page.getByRole("button", { name: "Pas encore de compte ? S’inscrire" }).click();
    await page.getByLabel("Identifiant").fill(`Bilan${result}${now.toString(36)}`);
    await page.getByLabel("Mot de passe").fill("local-test-password-123");
    await page.getByRole("button", { name: "Créer un compte", exact: true }).click();
    const panel = page.getByRole("region", { name: "Bilan du combat" });
    await expect(page.getByText("Résolution du duel", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Passer l’animation" })).toHaveCount(0);
    await expect(panel).toHaveCount(0);
    const hand = page.getByRole("group", { name: "Votre main" });
    await expect(hand.locator(".hand-slot:visible")).toHaveCount(5);
    await expect(hand.locator(selectableHandCard)).toHaveCount(0);
    await expect(hand.locator(".hand-slot").first()).toHaveCSS("filter", dimmedFilter);
    await expect(panel).toBeVisible();
    await expect(panel.getByRole("heading", { name: draw ? "Égalité" : side === 0 ? "Victoire !" : "Défaite", exact: true })).toBeVisible();
    await expect(panel.locator(".match-reason")).toHaveText("Forfait : délais expirés.");
    await expect(panel.locator(".match-reward")).toHaveText(`Tu gagnes +${perfect ? 10 : draw || side === 1 ? 0 : 5} épées`);
    await expect(panel.getByText("PARFAIT", { exact: true })).toHaveCount(perfect ? 1 : 0);
    await expect(panel).toHaveAttribute("data-counting", "false");
    expect(Math.abs((await panel.boundingBox())!.y - 126)).toBeLessThanOrEqual(720 * .03);
    const titleSize = await panel.getByRole("heading").evaluate(title => parseFloat(getComputedStyle(title).fontSize));
    expect(titleSize).toBeGreaterThanOrEqual(34);
    expect(titleSize).toBeLessThanOrEqual(40);
    if (perfect) {
      const reward = (await panel.locator(".match-reward").boundingBox())!;
      const stamp = (await panel.locator(".match-perfect").boundingBox())!;
      expect(stamp.y).toBeGreaterThanOrEqual(reward.y + reward.height);
    }
    const band = await panel.evaluate(frame => {
      const outer = frame.getBoundingClientRect(), inner = frame.querySelector(".match-score-band")!.getBoundingClientRect();
      const verdict = [...frame.querySelectorAll(".match-verdict > *")].map(item => item.getBoundingClientRect());
      return [(inner.top - outer.top) / outer.height, (inner.bottom - outer.top) / outer.height,
        verdict.every(item => item.bottom <= inner.bottom + 1)];
    });
    expect(band[0]).toBeCloseTo(.22, 2);
    expect(band[1]).toBeLessThanOrEqual(.325);
    expect(band[2]).toBe(true);
    await expect(panel.getByRole("list")).toHaveCount(1);
    const list = panel.getByRole("list", { name: "Vos héros" });
    await expect(list.locator(".match-hp-label")).toHaveText(state.players[side].line.map((hero, j) => {
      const hp = finalHp[side][j];
      return hp === 0 ? "Éliminé · 0 PV" : `${hp}/${heroes[hero.id].hp}`;
    }));
    const fill = await list.locator(".match-hp-fill").evaluateAll(fills => fills.map(fill => parseFloat((fill as HTMLElement).style.width)));
    fill.forEach((width, j) => expect(width).toBeCloseTo(100 * finalHp[side][j] / heroes[state.players[side].line[j].id].hp, 2));
    await expect(list.locator(".tombstone")).toHaveCount(perfect && side === 0 ? 0 : 1);
    for (const [i, team] of [side, 1 - side].entries()) {
      const points = panel.locator(".match-points").nth(i);
      await expect(points).toHaveCSS("background-color", draw ? "rgb(77, 77, 77)" : team === 0 ? "rgb(73, 94, 62)" : "rgb(113, 63, 63)");
      await expect(points.locator(".match-digit b:first-child")).toHaveText(team === 0 ? ["1", "0", "4", "8"] : ["0", "2", "6"]);
    }
    const directory = process.env.FACTION_RESULT_EVIDENCE;
    if (directory && (result === "victoire" || result === "defaite")) {
      await panel.locator("img").evaluateAll(images => Promise.all(images.map(image => (image as HTMLImageElement).decode())));
      await page.screenshot({ path: `${directory}/result-${result}-${browserName}.png`, animations: "disabled" });
    }
    if (result !== "victoire") return;
    for (const [width, height] of [[853, 480], [1280, 720], [1920, 1080]]) {
      await page.setViewportSize({ width, height });
      for (const name of ["Menu", "Rejouer", "Journal du combat", "Boutique"])
        await expect(panel.getByRole("button", { name, exact: true })).toBeInViewport({ ratio: 1 });
      const layout = await panel.evaluate(frame => {
        const members = [...frame.querySelectorAll(".match-heroes li")];
        return members.map(member => {
          const { left, right } = member.getBoundingClientRect();
          const name = member.querySelector("strong")!, hp = member.querySelector(".match-hp-label")!;
          const art = member.querySelector(".match-hero-art")!.getBoundingClientRect();
          return { left, right, y: member.getBoundingClientRect().top, readable: [name, hp].every(label =>
            parseFloat(getComputedStyle(label).fontSize) >= 10 && label.getBoundingClientRect().right <= right + .1) && art.height > 45 };
        });
      });
      expect(layout).toHaveLength(3);
      expect(await panel.evaluate(frame => {
        const band = frame.querySelector(".match-score-band")!.getBoundingClientRect();
        return [...frame.querySelectorAll(".match-verdict > *")].every(item => item.getBoundingClientRect().bottom <= band.bottom + 1);
      })).toBe(true);
      for (const [i, column] of layout.entries()) {
        expect(column.readable).toBe(true);
        expect(column.y).toBeCloseTo(layout[0].y, 0);
        if (i) expect(column.left).toBeGreaterThan(layout[i - 1].right);
      }
    }
    await panel.getByRole("button", { name: "Journal du combat" }).click();
    await expect(page.getByRole("region", { name: "Historique du duel" })).toBeVisible();
    await expect(panel).toBeHidden();
    await page.getByRole("button", { name: "Combat", exact: true }).click();
    await panel.getByRole("button", { name: "Boutique", exact: true }).click();
    await expect(page.getByRole("dialog", { name: /Arène/ })).toHaveCount(0);
    await expect(page.getByRole("region", { name: /^Ouvrir un booster/ })).toBeVisible();
  });
}

for (const dpr of [1, 1.25, 1.5]) {
  test.describe(`miniatures de combat · DPR ${dpr}`, () => {
    test.use({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: dpr });
    test("le second emplacement apparaît seulement pour un enchaînement, dans la résolution en N",
      ({ page, browserName }) => checkChainSlots(page, browserName, dpr));
  });
}

async function checkChainSlots(page: Page, browserName: string, dpr: number) {
  const now = Date.now(), rng = () => 0;
  let showReplay!: () => void;
  const waitForEngagedCards = new Promise<void>(resolve => { showReplay = resolve; });
  const initial = start([starterDecks[0], starterDecks[1]], now, rng);
  for (const player of initial.players) player.hand = ["N07", "N08", "N04"];
  let state = perform(initial, 0, { kind: "pair", own: 0, enemy: 0 }, now, rng);
  let version = 1;
  const id = "duel-chain-slots";
  const view = () => ({ ...playerView(state, 0), id, mode: "private", version });
  await page.route("**/api/game", async route => {
    const data = route.request().postDataJSON();
    if (data.op === "lobby") return route.fulfill({ json: { match: id } });
    if (data.op === "view") return route.fulfill({ json: view() });
    if (data.op !== "act") return route.continue();
    await waitForEngagedCards;
    state = perform(state, 0, data.action, now, rng);
    state = perform(state, 1, { kind: "play", picks: [{ index: 0 }, { index: 1 }] }, now, rng);
    version++;
    return route.fulfill({ json: view() });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Pas encore de compte ? S’inscrire" }).click();
  await page.getByLabel("Identifiant").fill(`Chain${now.toString(36)}`);
  await page.getByLabel("Mot de passe").fill("local-test-password-123");
  await page.getByRole("button", { name: "Créer un compte", exact: true }).click();
  const own = page.getByRole("group", { name: "Vos cartes engagées" }).locator(".rail-card");
  const enemy = page.getByRole("group", { name: "Cartes adverses engagées" }).locator(".rail-card");
  await expect(own).toHaveCount(1);
  await expect(enemy).toHaveCount(1);
  const pick = (id: string) => page.getByRole("group", { name: "Votre main" }).getByRole("button", { name: cards[id].name, exact: true });
  expect(await page.evaluate(() => devicePixelRatio)).toBe(dpr);
  if (dpr === 1.5) {
    await page.setViewportSize({ width: 911, height: 512 });
    await expectArenaLayout(page);
    await expectIllustratedThumbnails(page.locator(".hand-slot > .card-compact"));
    for (const slot of await page.locator(".hand-slot").all()) {
      await slot.hover();
      await expectZoomClearOfBubbles(page);
    }
    await page.mouse.move(0, 0);
    await page.setViewportSize({ width: 1280, height: 720 });
  }
  const hand = page.locator(".hand-slot > .card-compact");
  await expect(hand).toHaveCount(3);
  await expectIllustratedThumbnails(hand);
  await expectCompactRules(page.locator(".duel-roster .card-compact"));
  const controlsEvidence = dpr === 1 && process.env.FACTION_DUEL_CONTROLS_EVIDENCE;
  await pick("N04").hover();
  await expect(pick("N04")).toBeVisible();
  await expect(page.locator(".arena-detail")).toHaveCSS("pointer-events", "none");
  if (controlsEvidence) await page.screenshot({ path: `${controlsEvidence}-hover-1280.png` });
  if (process.env.FACTION_COMPACT_EVIDENCE && dpr === 1) {
    await page.locator(".arena-canvas .art").evaluateAll(images => Promise.all(images.map(image => (image as HTMLImageElement).decode())));
    await page.screenshot({ path: `${process.env.FACTION_COMPACT_EVIDENCE}/main-1280x720-${browserName}.png`, animations: "disabled" });
  }
  await pick("N04").click();
  await expect(own).toHaveCount(1);
  await expect(own.locator(".rail-surface .card-name")).toHaveText(cards.N04.name);
  if (controlsEvidence) await page.screenshot({ path: `${controlsEvidence}-selected-1280.png` });
  await page.getByRole("button", { name: `Retirer ${cards.N04.name}` }).click();
  const first = await own.first().boundingBox();
  await pick("N07").click();
  await expect(own).toHaveCount(2);
  await expect(pick("N04")).toHaveAttribute("aria-disabled", "true");
  await expect(pick("N04").locator("..")).toHaveCSS("filter", dimmedFilter);
  await expect(pick("N08")).toHaveAttribute("aria-disabled", "false");
  await expect(pick("N08").locator("..")).toHaveCSS("filter", "none");
  await pick("N04").hover();
  await expect(page.locator(".arena-detail .card-full .card-name")).toHaveText(cards.N04.name);
  await expect(page.locator(".arena-detail .card-full")).toHaveCSS("filter", "none");
  await expect(pick("N04").locator("..")).toHaveCSS("filter", dimmedFilter);
  await pick("N04").press("Enter");
  await expect(own.locator('[data-card="N04"]')).toHaveCount(0);
  expect((await own.first().boundingBox())!.x).toBe(first!.x);
  await expect(enemy).toHaveCount(1);
  if (process.env.FACTION_EVIDENCE) await page.screenshot({ path: `${process.env.FACTION_EVIDENCE}-chain-slot.png` });
  await pick("N08").click();
  await page.getByRole("button", { name: "Verrouiller les cartes" }).click();
  try {
    const engaged = own.locator(".rail-surface .card-compact");
    await expect(engaged).toHaveCount(2);
    await expectIllustratedThumbnails(engaged);
  } finally {
    showReplay();
  }
  await expect(page.locator('.duel-replay-card[data-card="N07"]')).toBeVisible();
  await expect(page.getByText("Résolution du duel", { exact: true })).toBeVisible();
  await expectHandAvailability(page, "none");
  await expect(page.getByRole("button", { name: "Garder la main" })).toHaveCount(0);
  await page.getByRole("button", { name: "Journal", exact: true }).click();
  await expect(page.getByRole("region", { name: "Historique du duel" })).not.toContainText(cards.N08.name);
  await expect(page.locator(".arena")).toBeHidden();
  await page.getByRole("button", { name: "Combat", exact: true }).click();
  expect(state.duel?.steps.filter(step => step.card).map(step => [step.side, step.card]))
    .toEqual([[0, "N07"], [1, "N07"], [0, "N08"], [1, "N08"]]);
  for (const [card, camp, ownSlots, enemySlots] of [
    ["N07", "own", 1, 1], ["N07", "enemy", 1, 1], ["N08", "own", 2, 1], ["N08", "enemy", 2, 2],
  ] as const) {
    await expect(page.locator(`.duel-replay-card[data-card="${card}"][data-origin="${camp}"]`)).toBeVisible();
    await expect(own).toHaveCount(ownSlots);
    await expect(enemy).toHaveCount(enemySlots);
    if (camp === "enemy" || card === "N08") {
      const played = page.locator(".rail-surface .card-compact");
      await expectIllustratedThumbnails(played);
      const geometry = await played.evaluateAll(cards => cards.map(card => {
        const slot = card.closest(".rail-card")!.getBoundingClientRect();
        const rail = card.closest(".rail-row")!.getBoundingClientRect();
        const last = card.closest(".duel-roster")!.querySelector(".fighter-item:last-child")!.getBoundingClientRect();
        return { gap: rail.left - last.right, ratio: slot.width / slot.height, transform: getComputedStyle(card).transform };
      }));
      for (const { gap, ratio, transform } of geometry) {
        expect(gap).toBeGreaterThanOrEqual(20);
        expect(ratio).toBeCloseTo(5 / 7, 2);
        expect(transform).toBe("none");
      }
    }
  }
  const strike = page.getByRole("img", { name: "Attaque − Défense" });
  await expect(strike).toBeVisible();
  await expect(page.locator(".duel-hero .stat-gem[data-value-state=boost] > b").first()).toHaveCSS("color", "rgb(171, 255, 130)");
  await expect(page.locator(".duel-hero .stat-gem[data-value-state=wounded] > b").first()).toHaveCSS("color", "rgb(255, 153, 143)");
  if (controlsEvidence) await page.screenshot({ path: `${controlsEvidence}-stats-1280.png` });
  await expect(page.getByRole("button", { name: "Garder la main" })).toBeVisible();
  await expect(own).toHaveCount(0);
  await expect(page.getByRole("group", { name: "Votre main" }).getByRole("button", { name: cards.N07.name })).toHaveCount(0);
}

for (const index of [0, 1, 2]) {
  test(`la réserve se compacte sans renuméroter le héros engagé · index ${index}`, async ({ page, browserName }) => {
    const now = Date.now(), rng = () => 0;
    await page.setViewportSize({ width: 1280, height: 720 });
    let state = start([starterDecks[0], starterDecks[1]], now, rng);
    state.players[0].hand = ["N07", "N08", "N04"];
    const dead = state.players[1].line[2];
    dead.hp = 0;
    dead.dead = true;
    const id = "arena-compact-reserve";
    const view = () => ({ ...playerView(state, 0), id, mode: "private", version: state.pair ? 2 : 1 });
    const ownIds = state.players[0].line.map(hero => hero.id);
    const enemyIds = state.players[1].line.map(hero => hero.id);
    await page.route("**/api/game", route => {
      const data = route.request().postDataJSON();
      if (data.op === "lobby") return route.fulfill({ json: { match: id } });
      if (data.op === "view") return route.fulfill({ json: view() });
      if (data.op !== "act") return route.continue();
      expect(data.action).toEqual({ kind: "pair", own: index, enemy: 0 });
      state = perform(state, 0, data.action, now, rng);
      return route.fulfill({ json: view() });
    });
    await page.goto("/");
    await page.getByRole("button", { name: "Pas encore de compte ? S’inscrire" }).click();
    await page.getByLabel("Identifiant").fill(`Arena${index}${now.toString(36)}`);
    await page.getByLabel("Mot de passe").fill("local-test-password-123");
    await page.getByRole("button", { name: "Créer un compte", exact: true }).click();
    const own = page.getByRole("group", { name: "Votre ligne" }), enemy = page.getByRole("group", { name: "Ligne adverse" });
    await expect(page.locator(".duel-champions .art")).toHaveCount(0);
    await expect(own.locator(".fighter-item")).toHaveCount(3);
    await expect(enemy.locator(".fighter-item").last().locator(".tombstone")).toBeVisible();
    await own.locator(".fighter").nth(index).click();
    await enemy.locator(".fighter").first().click();
    const compacted = async () => {
      const board = (await page.locator(".arena").boundingBox())!;
      for (const [row, side, ids] of [
        [own, 0, ownIds.filter((_, i) => i !== index)], [enemy, 1, enemyIds.slice(1)],
      ] as const) {
        const items = row.locator(".fighter-item");
        expect(await items.evaluateAll(nodes => nodes.map(node => node.getAttribute("data-fighter")))).toEqual(ids.map(id => `${side}-${id}`));
        const [first, second] = await Promise.all([items.first().boundingBox(), items.last().boundingBox()]);
        expect((first!.x - board.x) / board.width).toBeCloseTo(.014, 3);
        expect(second!.x - first!.x - first!.width).toBeCloseTo(12, 0);
      }
      await expect(enemy.locator(".fighter-item").last().locator(".tombstone")).toBeVisible();
    };
    await compacted();
    if (index === 0) await arenaShot(page, "selection", browserName);
    await page.getByRole("button", { name: "Confirmer le duel" }).click();
    await expect(page.getByRole("button", { name: "Passer", exact: true })).toBeVisible();
    expect(state.pair).toEqual([index, 0]);
    await expect(page.locator(`[data-duelist="0-${ownIds[index]}"]`)).toBeVisible();
    await compacted();
    if (index !== 0) return;
    await expect(page.locator(".hand-empty")).toHaveCount(2);
    await expect(page.locator(".hand-empty").first()).toHaveCSS("background-color", "rgb(58, 58, 58)");
    const name = page.locator(".hand-slot").first().locator(".compact-name strong");
    await expect(name).toHaveText(cards.N07.name);
    expect(await name.evaluate(el => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight)).toBe(true);
    await expect(page.locator(".hand-slot").first()).toHaveAttribute("title", cards.N07.name);
    await page.locator(".hand-slot").first().hover();
    await expect(page.locator(".arena-detail .card-name")).toHaveText(cards.N07.name);
    await expect(page.locator(".arena-detail .card-body")).toContainText(cards.N07.text);
    await page.mouse.move(0, 0);
    await expect(page.locator(".hand-slot .compact-effect")).toHaveCount(0);
    await expectArenaLayout(page);
    await page.setViewportSize({ width: 911, height: 512 });
    await expectArenaLayout(page);
    const hp = page.locator('[data-stat="hp"] b').filter({ hasText: /^12\/12$/ }).first();
    await expect(hp).toBeVisible();
    expect(await hp.evaluate(el => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return range.getClientRects().length;
    })).toBe(1);
  });
}

test("le replay remplace l’Armure à sa résolution et reprend le chrono serveur de défausse", async ({ page }) => {
  const now = Date.now(), rng = () => 0;
  const initial = start([starterDecks[1], starterDecks[0]], now, rng);
  initial.players[0].line[0].attached.Armure = { id: "N12", serial: 1, active: true };
  initial.serial = 1;
  initial.players[0].hand = ["R16", "N02"];
  const paired = perform(initial, 0, { kind: "pair", own: 0, enemy: 0 }, now, rng);
  const locked = perform(paired, 0, { kind: "play", picks: [{ index: 0 }] }, now, rng);
  const resolved = perform(locked, 1, { kind: "play", picks: [] }, now, rng);
  const id = "replay-armure";
  let resolvedOnServer = false, discardRemaining = 7000;
  await page.clock.setFixedTime(now + 150_000);
  await page.route("**/api/game", route => {
    const op = route.request().postDataJSON().op;
    if (op === "lobby") return route.fulfill({ json: { match: id } });
    if (op === "act") resolvedOnServer = true;
    if (op !== "view" && op !== "act") return route.continue();
    const state = resolvedOnServer ? resolved : paired;
    return route.fulfill({ json: { ...playerView(state, 0), id, mode: "private", version: resolvedOnServer ? 2 : 1,
      serverNow: state.deadline - (resolvedOnServer ? discardRemaining : 12000) } });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Pas encore de compte ? S’inscrire" }).click();
  await page.getByLabel("Identifiant").fill(`Armure${now.toString(36)}`);
  await page.getByLabel("Mot de passe").fill("local-test-password-123");
  await page.getByRole("button", { name: "Créer un compte", exact: true }).click();
  const plate = page.locator(".duel-plate-own");
  const discarded = plate.getByTitle("Cartes défaussées");
  const oldArmor = page.locator(`.attachment-mini[title="${cards.N12.name}"]`);
  await expect(oldArmor).toBeVisible();
  const initialDiscard = await discarded.textContent();
  await page.getByRole("button", { name: cards.R16.name, exact: true }).click();
  await page.getByRole("button", { name: "Verrouiller les cartes" }).click();
  await expect(page.locator('.duel-replay-card[data-card="R16"][data-phase="reveal"]')).toBeVisible();
  await expect(oldArmor).toBeVisible();
  await expect(discarded).toHaveText(initialDiscard!);
  await expect(page.getByRole("progressbar", { name: "Temps restant" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Garder la main" })).toHaveCount(0);
  await expect(page.locator('.duel-replay-card[data-card="R16"][data-phase="effect"]')).toBeVisible();
  await expect(oldArmor).toHaveCount(0);
  await expect(page.locator(`.attachment-mini[title="${cards.R16.name}"]`)).toBeVisible();
  await expect(discarded).toHaveText(/1$/);
  await expect(page.getByRole("button", { name: "Garder la main" })).toBeVisible({ timeout: 8000 });
  const timer = page.getByRole("progressbar", { name: "Temps restant" });
  await expect(timer).toHaveAttribute("aria-valuetext", "7 s");
  await expect(timer).toHaveAttribute("data-color", "orange");
  discardRemaining = 0;
  await expect(page.getByText("Temps écoulé")).toBeVisible();
  await expect(page.getByRole("button", { name: "Garder la main" })).toHaveCount(0);
});

test("une signature résolue déclenche l’animation et le MP3, jamais la signature annulée", async ({ page }) => {
  const id = "test-signature";
  const rng = () => 0;
  const now = Date.now();
  const deck = starterDecks[0];
  const state = start([{ ...deck, heroes: ["BP7", "BP1", "BP2"] }, { ...deck, heroes: ["BP8", "BP7", "BP2"] }], now, rng);
  state.players[0].hand = ["B24"];
  state.players[1].hand = ["B23"];
  const paired = perform(state, 0, { kind: "pair", own: 0, enemy: 0 }, now, rng);
  const play = { kind: "play", picks: [{ index: 0 }] } as const;
  const locked = perform(paired, 0, { ...play, picks: [...play.picks] }, now, rng);
  const resolved = perform(locked, 1, { ...play, picks: [...play.picks] }, now, rng);
  const requested = new Set<string>();
  page.on("request", req => { if (req.url().includes("/sfx/")) requested.add(new URL(req.url()).pathname); });
  await page.route("**/api/game", route => {
    switch (route.request().postDataJSON().op) {
      case "lobby": return route.fulfill({ json: { match: id } });
      case "view": return route.fulfill({ json: { ...playerView(resolved, 0), id, mode: "private", version: 1 } });
      default: return route.continue();
    }
  });
  const sound = page.waitForResponse(res => new URL(res.url()).pathname === "/sfx/B24.mp3");
  await page.clock.install();
  await page.goto("/");
  await page.getByRole("button", { name: "Pas encore de compte ? S’inscrire" }).click();
  await page.getByLabel("Identifiant").fill(`Sig${Date.now().toString(36)}`);
  await page.getByLabel("Mot de passe").fill("local-test-password-123");
  await page.clock.pauseAt(Date.now() + 1000);
  await page.getByRole("button", { name: "Créer un compte", exact: true }).click();
  await expect(page.locator('.duel-replay-card[data-card="B24"]')).toHaveAttribute("data-phase", "reveal");
  const journal = page.getByRole("button", { name: "Journal", exact: true });
  const combat = page.getByRole("button", { name: "Combat", exact: true });
  const events = page.getByRole("region", { name: "Historique du duel" });
  const played = events.locator("summary[data-card]");
  await journal.click();
  await expect(events).toContainText("Aucun événement rejoué.");
  await expect(played).toHaveCount(0);
  await combat.click();
  await page.clock.runFor(1500);
  const scene = page.locator('.duel-replay-card[data-card="B24"][data-phase="effect"]');
  await expect(scene).toHaveCount(1);
  await expect(scene).toBeVisible();
  await expect(scene).toContainText("Nothing ever happens");
  if (process.env.FACTION_EVIDENCE) {
    await page.locator(".signature-picture .art").evaluate((img: HTMLImageElement) => img.decode());
    await page.locator(".fighter .art").evaluateAll(images => Promise.all(images.map(img => (img as HTMLImageElement).decode())));
    await scene.evaluate(e => e.getAnimations({ subtree: true }).forEach(a => { a.pause(); a.currentTime = 950; }));
    await page.screenshot({ path: `${process.env.FACTION_EVIDENCE}-signature.png` });
    await scene.evaluate(e => e.getAnimations({ subtree: true }).forEach(a => a.play()));
  }
  expect([200, 206]).toContain((await sound).status());
  expect([...requested]).toEqual(["/sfx/B24.mp3"]);
  await page.clock.runFor(3100);
  await expect(page.locator('.duel-replay-card[data-card="B24"]')).toHaveAttribute("data-phase", "land");
  await page.clock.runFor(300);
  const cancelled = page.locator('.duel-replay-card[data-card="B23"]');
  await expect(cancelled).toHaveAttribute("data-phase", "reveal");
  await journal.click();
  await expect(played).toHaveCount(1);
  await expect(played.first()).toHaveAttribute("data-card", "B24");
  await combat.click();
  await page.clock.runFor(1500);
  await expect(cancelled.getByText("Annulée", { exact: true })).toBeVisible();
  await expect(cancelled.locator(".signature-effect")).toHaveCount(0);
  await page.clock.runFor(650);
  await expect(cancelled).toHaveAttribute("data-phase", "land");
  await page.clock.runFor(300);
  await expect(page.locator(".duel-replay-card")).toHaveCount(0);
  await journal.click();
  await expect(played).toHaveCount(2);
  await expect(played.last()).toHaveAttribute("data-card", "B23");
  expect([...requested]).toEqual(["/sfx/B24.mp3"]);
});

test("Hypergamy relie la carte à Chadus en réserve et les éliminations suivent la résolution", async ({ page }) => {
  const now = Date.now(), rng = () => 0;
  const state = start([{ ...starterDecks[0], heroes: ["BP7", "BP8", "BP2"] }, starterDecks[1]], now, rng);
  state.turn = 14;
  state.players[0].line[0].hp = 1;
  state.players[1].line[2].hp = 1;
  state.players[0].hand = ["B40"];
  state.players[1].hand = ["R06"];
  const paired = perform(state, 0, { kind: "pair", own: 0, enemy: 2 }, now, rng);
  const locked = perform(paired, 0, { kind: "play", picks: [{ index: 0 }] }, now, rng);
  const resolved = perform(locked, 1, { kind: "play", picks: [{ index: 0 }] }, now, rng);
  await page.route("**/api/game", route => {
    switch (route.request().postDataJSON().op) {
      case "lobby": return route.fulfill({ json: { match: "replay-hypergamy" } });
      case "view": return route.fulfill({ json: { ...playerView(resolved, 0), id: "replay-hypergamy", mode: "private", version: 1 } });
      default: return route.continue();
    }
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Pas encore de compte ? S’inscrire" }).click();
  await page.getByLabel("Identifiant").fill(`Hyper${Date.now().toString(36)}`);
  await page.getByLabel("Mot de passe").fill("local-test-password-123");
  await page.getByRole("button", { name: "Créer un compte", exact: true }).click();
  const chadus = page.locator('[data-fighter="0-BP8"]');
  await expect(chadus.locator('[data-stat="spirit"]')).toHaveAttribute("title", "Esprit : 3");
  const beam = page.locator(".duel-absorption-link path");
  await expect(beam).toHaveAttribute("d", /^M .+ Q /, { timeout: 12000 });
  await expect(chadus.locator('[data-stat="spirit"]')).toHaveAttribute("data-pulse", "true");
  await expect(chadus.getByText("+1 Esprit permanent")).toBeVisible();
  await expect(page.getByText("Absorbée par Chadus", { exact: true })).toHaveCount(0);
  const evidence = process.env.FACTION_EVIDENCE;
  if (evidence) {
    await beam.evaluate(element => element.getAnimations().forEach(animation => { animation.pause(); animation.currentTime = 470; }));
    await page.screenshot({ path: `${evidence}-absorption.png` });
  }
  const fallen = page.locator('.duel-hero[data-falling="true"]');
  for (const hero of ["0-BP7", "1-RP3"]) {
    await expect(fallen).toHaveAttribute("data-duelist", hero, { timeout: 12000 });
    await expect(fallen.locator('[data-effect="death"]')).toHaveCount(1);
    if (evidence && hero === "0-BP7") await page.screenshot({ path: `${evidence}-death.png` });
  }
  await expect(page.locator('[data-fighter="0-BP7"] .tombstone')).toBeVisible();
  await expect(page.locator('[data-fighter="0-BP7"] .tombstone')).toHaveAttribute("src", "/ui/fallen-reaper.svg");
  await expect(page.locator('[data-fighter="0-BP7"] .tombstone')).toHaveAttribute("alt", "Chudus · Éliminé");
  await expect(page.locator('[data-fighter="0-BP7"] .fighter')).toHaveCSS("filter", "none");
  await expect(page.locator('[data-fighter="1-RP3"] .tombstone')).toBeVisible();
  await expect(page.locator('[data-duelist="0-BP7"]')).toHaveCount(0);
  if (evidence) await page.screenshot({ path: `${evidence}-tombstones.png` });
  await page.getByRole("button", { name: "Journal", exact: true }).click();
  const history = page.getByRole("region", { name: "Historique du duel" });
  await expect(history).toBeVisible();
  await history.getByText(/Tour 14 · Plume de corbeau/).click();
  await expect(history).toContainText("Source : Yrsa");
  await expect(history).toContainText("Cible : Chadus");
  await expect(history).toContainText("Résultat : Absorbée · +1 Esprit permanent");
  if (evidence) await page.screenshot({ path: `${evidence}-historique.png` });
  await history.getByText(/Tour 14 · Éliminations/).click();
  await expect(history).toContainText("Chudus : éliminé");
  await expect(history).toContainText("Yrsa : éliminé");
});

test("le plateau distingue les cibles légales d’un soin hors du duel et de Dénouer", async ({ page }) => {
  const now = Date.now(), rng = () => 0;
  const initial = start([starterDecks[2], starterDecks[1]], now, rng);
  initial.players[0].hand = ["V16", "N05"];
  initial.players[1].line[0].attached = {
    Arme: { id: "R29", serial: 1, active: true },
    Armure: { id: "R02", serial: 2, active: true },
    Bijou: { id: "R06", serial: 3, active: true },
    Familier: { id: "V02", serial: 4, active: true },
  };
  initial.players[1].line[1].attached.Armure = { id: "N19", serial: 5, active: true };
  const paired = perform(initial, 0, { kind: "pair", own: 1, enemy: 0 }, now, rng);
  const id = "arena-targets";
  await page.route("**/api/game", route => {
    switch (route.request().postDataJSON().op) {
      case "lobby": return route.fulfill({ json: { match: id } });
      case "view": return route.fulfill({ json: { ...playerView(paired, 0), mode: "private", version: 1, id } });
      default: return route.continue();
    }
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Pas encore de compte ? S’inscrire" }).click();
  await page.getByLabel("Identifiant").fill(`Cible${now.toString(36)}`);
  await page.getByLabel("Mot de passe").fill("local-test-password-123");
  await page.getByRole("button", { name: "Créer un compte", exact: true }).click();
  await page.getByRole("button", { name: "Rappel des noms", exact: true }).click();
  const group = page.getByRole("group", { name: "Votre ligne" });
  const legal = group.locator('[data-target="legal"]'), illegal = group.locator('[data-target="illegal"]');
  await expect(legal).toHaveCount(2);
  await expect(illegal).toHaveCount(0);
  const enemyLine = page.getByRole("group", { name: "Ligne adverse" });
  await expect(enemyLine.locator('[data-target="legal"]')).toHaveCount(0);
  await expect(legal.first().getByRole("button")).toHaveCSS("filter", "none");
  const illegalHero = enemyLine.locator('[data-target="illegal"] .fighter').first();
  await expect(illegalHero).toHaveAttribute("aria-disabled", "true");
  await expect(illegalHero).toHaveCSS("filter", dimmedFilter);
  await illegalHero.hover();
  await expect(page.locator(".arena-detail")).toBeVisible();
  await illegalHero.press("Enter");
  await expect(legal).toHaveCount(2);
  if (process.env.FACTION_EVIDENCE) await page.screenshot({ path: `${process.env.FACTION_EVIDENCE}-ciblage.png` });
  await legal.first().getByRole("button").press("Enter");
  await expect(page.getByText(/Rappel des noms → Balam/)).toBeVisible();
  await expect(legal).toHaveCount(0);
  await page.getByRole("button", { name: `Retirer ${cards.V16.name}`, exact: true }).click();
  await page.getByRole("button", { name: "Dénouer", exact: true }).click();
  const stack = page.getByRole("button", { name: /^Voir les 4 attaches de / });
  await expect(page.locator(".duel-champions").getByRole("button", { name: /^Voir les 4 attaches de / })).toBeVisible();
  await expect(stack).toHaveAttribute("data-target", "legal");
  const illegalAttachment = page.getByTitle("Cape de route");
  await expect(illegalAttachment).toHaveAttribute("data-target", "illegal");
  await expect(illegalAttachment).toHaveAttribute("aria-disabled", "true");
  await expect(illegalAttachment).toHaveCSS("filter", dimmedFilter);
  await expect(stack).toHaveCSS("filter", "none");
  await stack.click();
  const panel = page.getByRole("group", { name: /^Liste des attaches de / });
  await expect(panel.locator('[data-target="legal"]')).toHaveCount(4);
  await panel.getByRole("button", { name: "Cibler Broigne" }).click();
  await expect(panel).toHaveCount(0);
  await expect(page.getByText(/Dénouer → Broigne/)).toBeVisible();
});

test("la pioche ciblée de Chudus alimente la réserve de Chadus sans exposer la carte", async ({ page }) => {
  const now = Date.now(), rng = () => 0;
  const initial = start([{ ...starterDecks[0], heroes: ["BP7", "BP8", "BP1"] }, starterDecks[1]], now, rng);
  initial.turn = 2;
  initial.players[0].hand = [];
  initial.players[0].deck = ["B08", "B01"];
  const paired = perform(initial, 0, { kind: "pair", own: 0, enemy: 0 }, now, rng);
  const locked = perform(paired, 0, { kind: "play", picks: [] }, now, rng);
  const resolved = perform(locked, 1, { kind: "play", picks: [] }, now, rng);
  const id = "arena-tactics";
  await page.route("**/api/game", route => {
    switch (route.request().postDataJSON().op) {
      case "lobby": return route.fulfill({ json: { match: id } });
      case "view": return route.fulfill({ json: { ...playerView(resolved, 1), mode: "private", version: 1, id } });
      default: return route.continue();
    }
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Pas encore de compte ? S’inscrire" }).click();
  await page.getByLabel("Identifiant").fill(`Reserve${now.toString(36)}`);
  await page.getByLabel("Mot de passe").fill("local-test-password-123");
  await page.getByRole("button", { name: "Créer un compte", exact: true }).click();
  await expect(page.getByRole("button", { name: "Garder la main" })).toBeVisible({ timeout: 8000 });
  await page.getByRole("button", { name: "Journal", exact: true }).click();
  await expect(page.getByRole("region", { name: "Historique du duel" }).getByText(/Chudus · Marque-page/).first()).toBeVisible();
  await page.getByRole("button", { name: "Combat", exact: true }).click();
  await expect(page.locator('[data-fighter="0-BP8"] [title*="Il prend tout"]')).toBeVisible();
  await expect(page.getByText("Compas d’or", { exact: true })).toHaveCount(0);
  if (process.env.FACTION_EVIDENCE) await page.screenshot({ path: `${process.env.FACTION_EVIDENCE}-reserve-pioche.png` });
});

for (const fixture of [
  { id: "R35", faction: 1, duelist: "RP1", prepare: { Arme: { id: "R01", active: true, serial: 1 } }, stat: "amin", delta: 1 },
  { id: "B38", faction: 0, duelist: "BP4", spirit: 1, delta: -8 },
  { id: "V38", faction: 2, duelist: "VP2", delta: 1 },
  { id: "V17", faction: 2, duelist: "VP2", condition: "Affaiblissement" },
]) {
  test(`la résolution de ${fixture.id} montre sa carte et son effet`, async ({ page, browserName }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    const deck = starterDecks[fixture.faction], foe = starterDecks[1];
    const now = Date.now(), rng = () => 0;
    const state = start([{ ...deck, heroes: [fixture.duelist, ...deck.heroes.filter(id => id !== fixture.duelist).slice(0, 2)] }, foe], now, rng);
    const fighter = state.players[0].line[0];
    fighter.hp -= 2;
    if (fixture.spirit) fighter.lastingSpirit = fixture.spirit;
    if (fixture.prepare?.Arme) fighter.attached.Arme = fixture.prepare.Arme;
    state.players[0].hand = fixture.id === "R35" ? [fixture.id, "N04"] : [fixture.id];
    const paired = perform(state, 0, { kind: "pair", own: 0, enemy: 0 }, now, rng);
    const played = perform(paired, 0, { kind: "play", picks: [{ index: 0 }] }, now, rng);
    const resolved = perform(played, 1, { kind: "play", picks: [] }, now, rng);
    const step = resolved.duel!.steps.find(s => s.card === fixture.id)!;
    if (fixture.condition) {
      expect(resolved.duel?.steps.find(s => s.label === "Fin du duel")?.conditions)
        .toContainEqual({ side: 1, hero: "RP1", label: fixture.condition });
    } else if (fixture.stat) {
      expect(step.statChanges).toContainEqual({ side: 0, hero: fixture.duelist, stat: fixture.stat, delta: fixture.delta });
    } else if (fixture.id === "V38") {
      expect(resolved.duel?.steps.find(s => s.label === "Fin du duel")?.impacts).toContainEqual({ side: 0, hero: fixture.duelist, delta: fixture.delta });
    } else {
      expect(step.impacts).toContainEqual({ side: 1, hero: "RP1", delta: fixture.delta, damage: "magic" });
    }
    const id = `replay-${fixture.id}`;
    if (fixture.id === "V38" || fixture.id === "R35") {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await page.clock.install();
    }
    await page.route("**/api/game", route => {
      switch (route.request().postDataJSON().op) {
        case "lobby": return route.fulfill({ json: { match: id } });
        case "view": return route.fulfill({ json: { ...playerView(resolved, 0), id, mode: "private", version: 1 } });
        default: return route.continue();
      }
    });
    await page.goto("/");
    if (fixture.id === "V38" || fixture.id === "R35") await page.clock.pauseAt(Date.now() + 1000);
    await page.getByRole("button", { name: "Pas encore de compte ? S’inscrire" }).click();
    await page.getByLabel("Identifiant").fill(`${fixture.id}${now.toString(36)}`);
    await page.getByLabel("Mot de passe").fill("local-test-password-123");
    await page.getByRole("button", { name: "Créer un compte", exact: true }).click();
    const card = page.locator(`.duel-replay-card[data-card="${fixture.id}"]`);
    await expect(card).toBeVisible();
    await expect(page.locator(".duelist-order")).toHaveCount(0);
    await expect(card.locator(".card-body")).toContainText(cards[fixture.id].text);
    if (fixture.id === "B38") await expect(card.getByText("Réservé : Mage.", { exact: true })).toHaveCount(1);
    expect(await card.locator(".art").evaluate(async (img: HTMLImageElement) => {
      await img.decode();
      return [img.naturalWidth, img.naturalHeight];
    })).toEqual([744, 600]);
    if (fixture.id === "R35") {
      await expect(page.locator('.duel-roster [data-fighter="0-RP1"]')).toHaveCount(0);
    }
    const evidence = process.env.FACTION_EVIDENCE;
    if (evidence) {
      await page.locator(".fighter .art").evaluateAll(images => Promise.all(images.map(img => (img as HTMLImageElement).decode())));
      await card.locator(".art").evaluate((img: HTMLImageElement) => img.decode());
      await card.evaluate(element => element.getAnimations().forEach(animation => { animation.pause(); animation.currentTime = 270; }));
      await page.screenshot({ path: `${evidence}-${fixture.id}.png` });
    }
    if (fixture.id === "V38") {
      await expect(card).toHaveAttribute("data-phase", "reveal");
      await expect(card.locator(".duel-reveal-back")).toBeAttached();
      await expect.poll(() => card.evaluate(element => Number((element as HTMLElement).style.getPropertyValue("--from-scale")))).toBeGreaterThan(0);
      await page.clock.runFor(1500);
      await expect(card).toHaveAttribute("data-phase", "effect");
      await page.clock.runFor(650);
      const landing = page.locator('.duel-replay-card[data-phase="land"]');
      await expect(landing).toBeVisible();
      const ratio = await landing.evaluate(element => {
        const animation = element.getAnimations().find(a => a instanceof CSSAnimation && a.animationName === "duel-card-out")!;
        animation.pause();
        animation.currentTime = 280;
        const { width, height } = element.getBoundingClientRect();
        return width / height;
      });
      expect(ratio).toBeCloseTo(5 / 7, 2);
      await page.clock.runFor(300);
      const heal = page.locator('.duel-float[data-effect="heal"][data-gem=hp]').filter({ hasText: "PV +1" });
      for (const camp of ["enemy", "own"]) {
        await expect(page.getByRole("img", { name: "Attaque − Défense" })).toHaveCount(1);
        await expect(page.locator(`.duel-hero[data-camp="${camp}"] .duel-impact[data-damage="strike"]`)).toBeVisible();
        await expect(heal).toHaveCount(0);
        await page.clock.runFor(680);
      }
      await expect(heal).toBeVisible();
      await expect(page.locator('.duel-aura[data-aura="heal"]')).toHaveCount(1);
      if (evidence) await page.screenshot({ path: `${evidence}-V38-soin.png` });
    }
    if (fixture.condition) {
      const condition = page.locator('.duel-float[data-effect="debuff"]').filter({ hasText: fixture.condition });
      await expect(condition).toBeVisible();
      await expect(page.locator('.duel-aura[data-aura="debuff"]')).not.toHaveCount(0);
      if (evidence) await page.screenshot({ path: `${evidence}-debuff.png` });
    }
    if (fixture.id === "R35") {
      await arenaShot(page, "revelation", browserName);
      await page.locator('.duel-hero[data-camp="own"] .duelist-portrait').focus();
      await expect(page.locator(".arena-detail .card-body")).toContainText("Passif");
      await expect(page.locator(".arena-detail .card-body")).toContainText("Ordre");
      await page.clock.resume();
      await expect(card).toHaveCount(0);
      const rail = page.locator(".rail-surface .card");
      const { width, height } = (await rail.boundingBox())!;
      expect(width / height).toBeCloseTo(5 / 7, 2);
      await expect(page.getByRole("button", { name: "Garder la main" })).toBeVisible();
      await expect(page.getByRole("button", { name: /Passer l’animation/ })).toBeHidden();
      await expect(page.locator(".duel-impact, .duel-draw")).toHaveCount(0);
      const lineup = page.getByRole("group", { name: "Votre ligne" });
      const inclined = lineup.locator(".fighter.tilted");
      await expect(inclined).toHaveCount(1);
      await expect(inclined).toHaveAttribute("aria-disabled", "true");
      await expect(inclined).toHaveCSS("filter", dimmedFilter);
      await expect(page.locator(".duelist-order")).toHaveCount(0);
      await expect(inclined.locator(".compact-emblem img")).toBeVisible();
      await expect(inclined.locator(".card-kind")).toHaveCount(0);
      await expect(inclined.locator(".fighter-status")).toHaveText("Incliné");
      await expect(inclined.locator(".card-body")).toBeVisible();
      await expect(inclined).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
      const heroCard = inclined.locator(".hero-card");
      const tilt = await heroCard.evaluate(element => new DOMMatrix(getComputedStyle(element).transform).m23);
      expect(tilt).toBeGreaterThan(.7);
      expect(tilt).toBeLessThan(.85);
      for (const size of [{ width: 1280, height: 720 }, { width: 800, height: 450 }]) {
        await page.setViewportSize(size);
        const [cardBox, slotBox] = await Promise.all([heroCard.boundingBox(), inclined.boundingBox()]);
        expect(cardBox!.x).toBeGreaterThanOrEqual(slotBox!.x);
        expect(cardBox!.x + cardBox!.width).toBeLessThanOrEqual(slotBox!.x + slotBox!.width);
        expect(cardBox!.y).toBeGreaterThanOrEqual(slotBox!.y);
        expect(cardBox!.y + cardBox!.height).toBeLessThanOrEqual(slotBox!.y + slotBox!.height + 1);
        expect(cardBox!.height).toBeLessThan(slotBox!.height * .65);
      }
      await page.setViewportSize({ width: 1280, height: 720 });
      await expect(lineup.locator(".fighter:not(.tilted) .hero-card").first()).toHaveCSS("transform", "none");
      await expect(rail).toHaveCount(0);
      await arenaShot(page, "heros-incline", browserName);
      if (evidence) await page.screenshot({ path: `${evidence}-inclined-heroes.png` });
      await inclined.hover();
      const preview = page.locator(".arena-detail .hero-card");
      await expect(preview).toBeVisible();
      await expect(preview).toHaveCSS("transform", "none");
      await expect(preview.locator(".card-name")).toHaveText("Hald");
      await expectVisibleHeroRules(preview.locator(".card-body"), "Passif");
      await expectVisibleHeroRules(preview.locator(".card-body"), "Ordre");
      await expect(preview.getByRole("img", { name: "Race : Humain" })).toBeVisible();
      if (evidence) await page.screenshot({ path: `${evidence}-inclined-preview.png` });
      const timer = page.getByRole("progressbar", { name: "Temps restant" });
      for (const { left, color } of [{ left: 18000, color: "green" }, { left: 8000, color: "orange" }, { left: 3000, color: "red" }, { left: 0, color: "red" }]) {
        await page.clock.setFixedTime(resolved.deadline - left);
        await expect(timer).toHaveAttribute("aria-valuenow", String(left / 200));
        await expect(timer).toHaveAttribute("data-color", color);
        await expect(timer.locator("span")).toHaveCSS("transform", `matrix(${left / 20000}, 0, 0, 1, 0, 0)`);
        if (evidence && left > 0) await page.screenshot({ path: `${evidence}-timer-${color}.png` });
      }
      await expectHandAvailability(page, "none");
    }
  });
}

test("les 22 signatures et la révélation ultra-rare s’affichent", async ({ page }) => {
  const evidence = process.env.FACTION_EVIDENCE;
  const signatures = Object.entries(cards).filter(([, card]) => card.signature);
  expect(signatures).toHaveLength(22);
  const deck = starterDecks[0];
  const now = Date.now(), rng = () => 0;
  const resolutions = signatures.map(([id, card]) => {
    const line = id === "B23" ? ["BP8", "BP7", "BP1"] : [card.signature!, ...deck.heroes.filter(hero => hero !== card.signature).slice(0, 2)];
    const state = start([{ ...deck, heroes: line }, starterDecks[1]], now, rng);
    state.players[0].hand = [id];
    const paired = perform(state, 0, { kind: "pair", own: 0, enemy: 0 }, now, rng);
    const played = perform(paired, 0, { kind: "play", picks: [playerView(paired, 0).first[0]] }, now, rng);
    const resolved = perform(played, 1, { kind: "play", picks: [] }, now, rng);
    const step = resolved.duel?.steps.find(step => step.card === id && !step.cancelled);
    expect(step, id).toBeDefined();
    return { resolved, step: step! };
  });
  const arena = playerView(resolutions[0].resolved, 0);
  const closingStrike = arena.duel!.steps.find(step => step.impacts.some(impact => impact.damage === "strike" && impact.delta < 0))!;
  Object.assign(arena.players[0].line[2], { hp: 0, dead: true });
  arena.players[0].line[1].attached.Bijou = { id: "B32", active: true, serial: 1 };
  arena.players[0].line[1].lastingSpirit = 1;
  arena.players[0].line[1].regeneration = 2;
  arena.players[1].line[1].attached = {
    Arme: { id: "R29", active: true, serial: 2, forgeLevel: 2 },
    Armure: { id: "R02", active: true, serial: 3 },
    Bijou: { id: "R06", active: true, serial: 4 },
    Familier: { id: "V02", active: true, serial: 5 },
  };
  let inMatch = false;
  await page.route("**/api/game", async route => {
    switch (route.request().postDataJSON().op) {
      case "profile": {
        const response = await route.fetch();
        const payload = await response.json();
        return route.fulfill({ response, json: { ...payload, profile: { ...payload.profile, boosters: 1 } } });
      }
      case "booster": return route.fulfill({ json: { card: "VP7" } });
      case "queue":
        inMatch = true;
        return route.fulfill({ json: { match: "signature-gallery" } });
      case "lobby": return route.fulfill({ json: inMatch ? { match: "signature-gallery" } : {} });
      case "view": return route.fulfill({ json: { ...arena, id: "signature-gallery", mode: "public", version: 1,
        duel: { ...arena.duel, steps: [...resolutions.map(({ step }) => step), closingStrike] } } });
      default: return route.continue();
    }
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Pas encore de compte ? S’inscrire" }).click();
  await page.getByLabel("Identifiant").fill(`Art${Date.now().toString(36)}`);
  await page.getByLabel("Mot de passe").fill("local-test-password-123");
  await page.getByRole("button", { name: "Créer un compte", exact: true }).click();
  await page.getByRole("button", { name: "J’ai noté ce code" }).click();
  await page.getByRole("button", { name: "Boutique", exact: true }).click();
  const play = page.getByRole("button", { name: "Jouer", exact: true });
  await expect(page.getByRole("region", { name: /1 % de chance de tirer un personnage ultra rare/ })).toBeVisible();
  await expect(play).toBeVisible();
  await expect(page.locator(".masthead")).toBeVisible();
  if (evidence) {
    await page.evaluate(async () => {
      await Promise.all(["/ui/booster_room.webp", "/ui/booster.webp"].map(async src => {
        const image = new Image();
        image.src = src;
        await image.decode();
      }));
      await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    });
    await page.screenshot({ path: `${evidence}-booster-room.png` });
  }
  await page.getByRole("button", { name: "Ouvrir un booster gratuit" }).click();
  const back = page.getByRole("button", { name: "Retourner la carte" });
  await expect(back).toHaveClass(/drop-ultra/);
  await expect(page.locator(".ultra-burst")).toHaveCount(0);
  if (evidence) {
    await expect(back).toBeVisible();
    await page.screenshot({ path: `${evidence}-booster-face-down.png` });
  }
  await back.click();
  const pack = page.locator(".pack-display.ultra-reveal");
  await expect(pack).toBeVisible();
  await expect(page.locator(".identity, .masthead, .main-menu")).toHaveCount(0);
  await expect(pack.locator(".draw .rarity-ultra")).toContainText("Miloudi");
  await expect(pack.locator(".draw .art")).toHaveAttribute("src", "/cards/VP7.webp");
  if (evidence) {
    await pack.scrollIntoViewIfNeeded();
    await pack.locator(".draw .art").evaluate((img: HTMLImageElement) => img.decode());
    await pack.evaluate(element => element.getAnimations({ subtree: true }).forEach(animation => {
      animation.pause();
      animation.currentTime = animation.effect instanceof KeyframeEffect && animation.effect.target instanceof Element &&
        animation.effect.target.classList.contains("ultra-burst") ? 310 : 1100;
    }));
    await page.screenshot({ path: `${evidence}-ultra-booster.png` });
  }
  await page.getByRole("button", { name: "Terminé" }).click();
  await page.clock.install();
  await page.clock.pauseAt(Date.now() + 1000);
  await play.click();
  await page.getByRole("button", { name: "Combat", exact: true }).click();
  await expect(page.getByRole("group", { name: "Votre ligne" }).locator(".tombstone")).toBeVisible();
  const lens = page.getByTitle("Lentille à facettes", { exact: true });
  await expect(lens).toBeVisible();
  await expect(lens.locator("img")).toHaveAttribute("src", "/cards/B32.webp");
  await expect(lens.locator("b")).toHaveCount(0);
  await expect(page.getByTitle("Esprit permanent · 1")).toContainText("1");
  await expect(page.getByTitle("Régénération : +1 PV à la fin de chaque duel restant · 2")).toContainText("2");
  const defaultViewport = page.viewportSize()!;
  await page.setViewportSize({ width: 853, height: 480 });
  const markerValue = page.getByTitle("Régénération : +1 PV à la fin de chaque duel restant · 2").locator("b");
  expect(await markerValue.evaluate(el => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(10);
  await page.setViewportSize(defaultViewport);
  const boosted = heroes[arena.players[0].line[1].id];
  const owningFighter = page.locator(`[data-fighter="0-${arena.players[0].line[1].id}"]`);
  await expect(owningFighter.getByTitle(`Esprit : ${boosted.spi + 1}`)).toBeVisible();
  expect((await lens.boundingBox())!.y).toBeGreaterThanOrEqual((await owningFighter.boundingBox())!.y + (await owningFighter.boundingBox())!.height);
  if (evidence) await page.screenshot({ path: `${evidence}-equipment-tombstone.png` });
  for (const [id] of signatures) {
    await expect(page.getByText("Résolution du duel", { exact: true })).toBeVisible();
    const scene = page.locator(`.duel-replay-card[data-card="${id}"]`);
    const art = scene.locator(".signature-picture .art");
    await expect(art).toHaveAttribute("src", `/cards/${id}.webp`);
    await art.evaluate((img: HTMLImageElement) => img.decode());
    const sizes = await scene.evaluate(element => {
      const grow = element.getAnimations().find(a => a instanceof CSSAnimation && a.animationName === "duel-card-in")!;
      grow.pause();
      grow.currentTime = 0;
      const start = element.getBoundingClientRect().width;
      grow.currentTime = 330;
      const { width, height, y } = element.getBoundingClientRect();
      const rail = document.querySelector(".arena-rail")!.getBoundingClientRect();
      return { width, offset: Math.abs(y + height / 2 - rail.y), start, viewport: innerWidth };
    });
    expect(sizes.width).toBeGreaterThan(sizes.start * 2);
    expect(sizes.width).toBeLessThan(sizes.viewport / 3);
    expect(sizes.offset).toBeLessThan(3);
    await page.clock.runFor(1500);
    await expect(scene.locator(".signature-effect")).toBeVisible();
    if (evidence) {
      await scene.evaluate(element => element.getAnimations({ subtree: true }).forEach(animation => {
        animation.pause();
        animation.currentTime = 825;
      }));
      await page.screenshot({ path: `${evidence}-${id}.png` });
    }
    await page.clock.runFor(3100);
    for (let elapsed = 0; elapsed < 6500 && await scene.getAttribute("data-phase") === "effect"; elapsed += 650) {
      await page.clock.runFor(650);
    }
    await expect(scene).toHaveAttribute("data-phase", "land");
    if (id === signatures[0][0]) {
      const end = await scene.evaluate(element => {
        const land = element.getAnimations().find(a => a instanceof CSSAnimation && a.animationName === "duel-card-out")!;
        land.pause();
        land.currentTime = 299;
        return element.getBoundingClientRect().width;
      });
      expect(end).toBeLessThan(sizes.width / 2);
    }
    await page.clock.runFor(300);
  }
  const playedCards = page.locator(".rail-row .rail-surface:not(.rail-back)");
  await expect(page.getByRole("img", { name: "Attaque − Défense" })).toBeVisible();
  await expect(playedCards).toHaveCount(2);
  await page.clock.runFor(680);
  const stack = page.getByRole("button", { name: /^Voir les 4 attaches de / });
  await expect(stack).toHaveAttribute("aria-expanded", "false");
  await expect(stack.locator("b")).toHaveText("+1");
  await expect(stack.locator("xpath=..").locator(":scope > .attachment-item")).toHaveCount(3);
  await lens.hover();
  await expect(page.locator(".arena-detail")).toContainText("Lentille");
  if (evidence) await page.screenshot({ path: `${evidence}-attachment-preview.png` });
  await stack.click();
  const panel = page.getByRole("group", { name: /^Liste des attaches de / });
  await expect(panel.locator(".attachment-mini")).toHaveCount(4);
  const axe = panel.getByTitle("Hache de revers · Forge +2");
  await expect(axe.locator("b")).toHaveText("+2");
  if (evidence) await page.screenshot({ path: `${evidence}-attachment-stack.png` });
  await axe.hover();
  const axePreview = page.locator(".arena-detail").filter({ hasText: "Hache de revers" });
  await expect(axePreview).toBeVisible();
  await expect(axePreview.locator(".card")).toHaveCSS("background-color", "rgb(51, 35, 27)");
  if (evidence) await page.screenshot({ path: `${evidence}-attachment-stack-preview.png` });
  await stack.press("Escape");
  await expect(panel).toHaveCount(0);
  await expect(page.locator(".duel-replay-card")).toHaveCount(0);
  await expect(playedCards).toHaveCount(0);
});
