import { validDeck, type Deck } from "./catalog";

const prefix = "FACTION1-";

export function encodeDeckCode(deck: Deck) {
  const bytes = new TextEncoder().encode(JSON.stringify([deck.name, deck.heroes, deck.cards]));
  return prefix + btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

export function decodeDeckCode(code: string): Deck | undefined {
  const input = code.trim();
  if (input.length > 2048 || !input.startsWith(prefix) || !/^[\w-]+$/.test(input.slice(prefix.length))) return;
  try {
    const raw = atob(input.slice(prefix.length).replaceAll("-", "+").replaceAll("_", "/"));
    const data: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(raw, c => c.charCodeAt(0))));
    if (!Array.isArray(data) || data.length !== 3) return;
    const [name, heroes, cards] = data;
    const deck = { name, heroes, cards };
    // A code describes a deck, not ownership. Saving still uses the real collection.
    if (validDeck(deck, new Proxy({}, { get: () => 3 }))) return deck;
  } catch {
    return undefined;
  }
}
