import { expect, type Page } from "@playwright/test";

export async function forfeitMatch(page: Page) {
  const token = await page.evaluate(() => {
    const sessionKey = Object.keys(localStorage).find(key => /^sb-.*-auth-token$/.test(key))!;
    return JSON.parse(localStorage.getItem(sessionKey)!).access_token as string;
  });
  const post = (data: object) => page.request.post("/api/game", { headers: { Authorization: `Bearer ${token}` }, data });
  const lobby = await post({ op: "lobby" });
  await expect(lobby).toBeOK();
  const { match: id } = await lobby.json();
  expect(id).toBeTruthy();
  const current = await post({ op: "view", id });
  await expect(current).toBeOK();
  const { phase, turn } = await current.json();
  const result = await post({ op: "act", id, phase, turn, action: { kind: "resign" } });
  await expect(result).toBeOK();
}
