import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { starterDecks, validDeck, withDeckSignature, type Deck } from "../../../lib/catalog";
import { parseFriendCommand } from "../../../lib/friends";
import { playerCollection } from "../../../lib/player-collection";

const response = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
const problem = (error: string, status = 400) => response({ error }, status);

export async function POST(req: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return problem("Supabase n’est pas configuré.", 503);
  const token = req.headers.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token) return problem("Connexion requise.", 401);
  const command = parseFriendCommand(await req.json().catch(() => null));
  if (!command) return problem("Demande invalide.");
  const db = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
  try {
    const { data: auth, error: authError } = await db.auth.getUser(token);
    if (authError || !auth.user) return problem("Session expirée. Reconnectez-vous.", 401);
    let deck: Deck | null = null;
    if (command.deckId) {
      const { data: profile, error } = await db.from("profiles").select("collection,decks").eq("id", auth.user.id).single<{
        collection: Record<string, number>; decks: Record<string, Deck>;
      }>();
      if (error || !profile) return problem("Profil indisponible.", 503);
      const collection = playerCollection(profile.collection);
      const stored = Object.hasOwn(profile.decks, command.deckId) ? profile.decks[command.deckId] : undefined;
      const selected = starterDecks.find(candidate => candidate.heroes[0][0] === command.deckId) ??
        (stored && withDeckSignature(stored, collection));
      if (!validDeck(selected, collection)) return problem("Choisissez un deck valide.");
      deck = selected;
    }
    const { data, error } = await db.rpc("faction_friends", {
      actor: auth.user.id, action: command.action, target: command.target ?? null, term: command.term ?? null, deck,
    });
    if (error || !data) return problem("Le service d’amis est indisponible.", 503);
    return data.error ? problem(data.error, 409) : response(data);
  } catch {
    return problem("Le service d’amis est indisponible.", 503);
  }
}
