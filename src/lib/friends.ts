export type FriendPlayer = { id: string; pseudo: string; avatar: string | null };
export type Friendship = {
  id: string; player: string; pseudo: string; avatar: string | null;
  status: "pending" | "accepted" | "declined"; incoming: boolean; online: boolean;
};
export type FriendsState = { friends: Friendship[]; invites: { id: string; pseudo: string }[] };
export type FriendLobby = { code?: string; match?: string };

const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const pseudo = /^[\p{L}\p{N}][\p{L}\p{N} _'-]{1,23}$/u;

export function parseFriendCommand(input: unknown) {
  if (!input || typeof input !== "object" || !("action" in input)) return null;
  const { action } = input;
  if (action === "list" || action === "heartbeat") return { action };
  if (action === "search") {
    const term = "term" in input && typeof input.term === "string" ? input.term.normalize("NFKC").trim() : "";
    return pseudo.test(term) ? { action, term } : null;
  }
  if (action !== "request" && action !== "accept" && action !== "decline" && action !== "remove" &&
      action !== "invite" && action !== "joinInvite" && action !== "dismissInvite") return null;
  if (!("target" in input) || typeof input.target !== "string" || !uuid.test(input.target)) return null;
  const { target } = input;
  if (action === "invite" || action === "joinInvite") {
    if (!("deckId" in input) || typeof input.deckId !== "string" ||
        !(/^[BRV]$/.test(input.deckId) || uuid.test(input.deckId))) return null;
    return { action, target, deckId: input.deckId };
  }
  return { action, target };
}
