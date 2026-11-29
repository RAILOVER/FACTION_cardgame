import { randomInt, randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { baseCollection, drawBooster, starterDecks, validDeck, withBaseCollection, withDeckSignature, type Deck } from "../../../lib/catalog";
import { playerCollection } from "../../../lib/player-collection";
import { advanceExpired, perform, playerView, start, type State, type Side } from "../../../lib/engine";

type Profile = { id: string; pseudo: string; avatar_url: string | null; collection: Record<string, number>; decks: Record<string, Deck>; wins: number; coins: number; boosters: number; collection_rev: number };
type Match = { id: string; p0: string; p1: string; mode: string; state: State | null; deck0: Deck; deck1: Deck; version: number; ended_at: string | null };
type MissionDefinition = { id: "play" | "win"; title: string; goal: number; reward_coins: number; reward_boosters: number };
type PlayerMission = { player_id: string; mission_id: MissionDefinition["id"]; progress: number; completed_at: string | null; rewarded_at: string | null };
type Table<Row> = { Row: Row; Insert: Partial<Row>; Update: Partial<Row>; Relationships: [] };
type Schema = { public: {
  Tables: { profiles: Table<Profile>; matches: Table<Match>; mission_definitions: Table<MissionDefinition>; player_missions: Table<PlayerMission> };
  Views: Record<never, never>;
  Functions: {
    faction_lobby: { Args: { actor: string; action: string; payload: object }; Returns: { error?: string } };
    faction_match: { Args: { actor: string; match_id: string; expected: number; next_state: State }; Returns: boolean };
    faction_booster: { Args: { actor: string; operation: string; expected: number; card_id: string; buy: boolean }; Returns: { retry?: boolean; error?: string; card?: string } };
  };
} };
type Db = SupabaseClient<Schema>;
const UUID = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const validId = (value: unknown): value is string => typeof value === "string" && UUID.test(value);
const ok = (result: unknown) => NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
const problem = (error: string, status = 400) => NextResponse.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
const defaultDecks = Object.fromEntries(starterDecks.map(d => [d.heroes[0][0], d]));

function checked<T>(result: { data: T; error: unknown }): T {
  if (result.error) throw Error("Erreur de stockage.");
  return result.data;
}

async function getProfile(db: Db, id: string, testingCollection = true): Promise<Profile | null> {
  const profile = checked(await db.from("profiles").select("*").eq("id", id).maybeSingle());
  if (!profile) return null;
  const collection = testingCollection ? playerCollection(profile.collection) : withBaseCollection(profile.collection);
  const decks = Object.fromEntries(Object.entries(profile.decks).map(([key, deck]) => [key, withDeckSignature(deck, collection)]));
  return { ...profile, collection, decks: { ...decks, ...defaultDecks } };
}

async function getMissions(db: Db, id: string) {
  const [definitions, progress] = await Promise.all([
    db.from("mission_definitions").select("id,title,goal,reward_coins,reward_boosters").order("id"),
    db.from("player_missions").select("mission_id,progress,completed_at,rewarded_at").eq("player_id", id),
  ]);
  const states = checked(progress) ?? [];
  return (checked(definitions) ?? []).map(definition => {
    const state = states.find(row => row.mission_id === definition.id);
    return { ...definition, progress: state?.progress ?? 0, completed_at: state?.completed_at ?? null,
      rewarded_at: state?.rewarded_at ?? null };
  });
}

async function lobby(db: Db, id: string, action: string, payload = {}) {
  const value = checked(await db.rpc("faction_lobby", { actor: id, action, payload }));
  if (!value) throw Error("Réponse de salon manquante.");
  return value.error ? problem(value.error) : ok(value);
}

async function match(db: Db, actor: string, data: Record<string, unknown>) {
  if (!validId(data.id)) return problem("Partie inconnue.", 404);
  const command = data.op === "act";
  for (let attempt = 0; attempt < 5; attempt++) {
    const row = checked(await db.from("matches").select("id,p0,p1,mode,state,deck0,deck1,version")
      .eq("id", data.id).or(`p0.eq.${actor},p1.eq.${actor}`).maybeSingle());
    if (!row) return problem("Partie inconnue.", 404);
    const side: Side = actor === row.p0 ? 0 : 1;
    const view = async (state: State, version: number) => {
      const members = checked(await db.from("profiles").select("id,pseudo,avatar_url,wins").in("id", [row.p0, row.p1]));
      const players = [row.p0, row.p1].map(id => members?.find(member => member.id === id));
      return ok({ ...playerView(state, side), id: row.id, mode: row.mode, version, serverNow: Date.now(),
        names: players.map(player => player?.pseudo ?? "Duelliste"), avatars: players.map(player => player?.avatar_url ?? null),
        wins: players.map(player => player?.wins ?? 0) });
    };
    const now = Date.now();
    const state = row.state ? advanceExpired(row.state, now, randomInt) : start([row.deck0, row.deck1], now, randomInt);
    if (state !== row.state) {
      checked(await db.rpc("faction_match", { actor, match_id: row.id, expected: row.version, next_state: state }));
      continue;
    }
    if (command) {
      if (data.turn !== state.turn || data.phase !== state.phase) return problem("La phase a changé. Actualisez votre partie.", 409);
      let updated: State;
      try { updated = perform(state, side, data.action, now, randomInt); }
      catch (err) { return problem((err as Error).message); }
      const saved = checked(await db.rpc("faction_match", { actor, match_id: row.id, expected: row.version, next_state: updated }));
      if (!saved) continue;
      return await view(updated, row.version + 1);
    }
    return await view(state, row.version);
  }
  return problem("Plusieurs actions simultanées. Réessayez.", 409);
}

export async function POST(req: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return problem("Supabase n’est pas configuré.", 503);
  const token = req.headers.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token) return problem("Connexion requise.", 401);
  const db = createClient<Schema>(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
  try {
    const { data: session, error: authError } = await db.auth.getUser(token);
    if (authError || !session.user) return problem("Session expirée. Reconnectez-vous.", 401);
    const id = session.user.id;
    const data = await req.json().catch(() => null);
    if (!data || typeof data !== "object" || Array.isArray(data)) return problem("Requête invalide.");
    if (data.op === "view" || data.op === "act") return await match(db, id, data);
    let profile = await getProfile(db, id);
    if (!profile) {
      const raw = session.user.user_metadata?.pseudo;
      const pseudo = typeof raw === "string" ? raw.trim() : "";
      if (!/^[\p{L}\p{N}][\p{L}\p{N} _'-]{1,23}$/u.test(pseudo)) return problem("Pseudo invalide (2 à 24 caractères).");
      checked(await db.from("profiles").upsert({
        id, pseudo, collection: baseCollection, decks: defaultDecks,
      }, { onConflict: "id", ignoreDuplicates: true }));
      profile = await getProfile(db, id);
      if (!profile) throw Error("Impossible de créer le profil.");
    }
    switch (data.op) {
      case "profile": return ok({ profile: { ...profile, missions: await getMissions(db, id) } });
      case "avatar": {
        const bucket = db.storage.from("avatars"), path = `${id}/avatar.webp`;
        const { data: uploaded, error } = await bucket.info(path);
        if (error || !uploaded) return problem("Photo introuvable.");
        const avatar = new URL(bucket.getPublicUrl(path).data.publicUrl);
        avatar.searchParams.set("v", uploaded.version);
        const avatar_url = avatar.toString();
        checked(await db.from("profiles").update({ avatar_url }).eq("id", id));
        return ok({ avatar_url });
      }
      case "leaderboard": {
        const leaders = checked(await db.from("profiles").select("pseudo,wins").order("wins", { ascending: false }).order("pseudo").order("id").limit(100));
        return ok({ leaders });
      }
      case "recentOpponents": {
        const matches = checked(await db.from("matches").select("p0,p1").not("ended_at", "is", null)
          .or(`p0.eq.${id},p1.eq.${id}`).order("ended_at", { ascending: false }).limit(20));
        const ids = [...new Set((matches ?? []).map(match => match.p0 === id ? match.p1 : match.p0))].slice(0, 4);
        if (!ids.length) return ok({ opponents: [] });
        const profiles = checked(await db.from("profiles").select("id,pseudo,avatar_url").in("id", ids));
        return ok({ opponents: ids.flatMap(opponent => (profiles ?? []).filter(member => member.id === opponent)) });
      }
      case "history": {
        const rows = checked(await db.from("matches").select("id,p0,mode,state,ended_at").not("ended_at", "is", null)
          .or(`p0.eq.${id},p1.eq.${id}`).order("ended_at", { ascending: false }).limit(20));
        return ok({ history: (rows ?? []).filter(m => m.state !== null).map(m => ({ id: m.id, mode: m.mode, reason: m.state!.reason, date: m.ended_at,
          result: m.state!.winner === "draw" ? "Nul" : m.state!.winner === (m.p0 === id ? 0 : 1) ? "Victoire" : "Défaite" })) });
      }
      case "deck": {
        if (!validDeck(data.deck, profile.collection)) return problem("Deck invalide : 3 personnages et 20 cartes compatibles, dont une signature.");
        const deckId = validId(data.id) ? data.id : randomUUID();
        if (!Object.hasOwn(profile.decks, deckId) && Object.keys(profile.decks).length >= 20) return problem("Limite de 20 decks atteinte.");
        checked(await db.from("profiles").update({ decks: { ...profile.decks, [deckId]: data.deck } }).eq("id", id));
        return ok({ id: deckId });
      }
      case "deleteDeck": {
        if (!validId(data.id) || !Object.hasOwn(profile.decks, data.id)) return problem("Seuls vos decks personnalisés sont supprimables.");
        const { [data.id]: _removed, ...decks } = profile.decks;
        checked(await db.from("profiles").update({ decks }).eq("id", id));
        return ok({});
      }
      case "lobby": case "leave": return await lobby(db, id, data.op === "lobby" ? "status" : "leave");
      case "ack": {
        if (!validId(data.id)) return problem("Partie inconnue.", 404);
        return await lobby(db, id, "ack", { id: data.id });
      }
      case "create": case "join": case "queue": {
        const deck = typeof data.deckId === "string" && Object.hasOwn(profile.decks, data.deckId) && profile.decks[data.deckId];
        if (!validDeck(deck, profile.collection)) return problem("Choisissez un deck valide.");
        const code = typeof data.code === "string" ? data.code.trim().toUpperCase() : "";
        if (data.op === "join" && !/^[A-F0-9]{8}$/.test(code)) return problem("Le code doit comporter 8 caractères.");
        return await lobby(db, id, data.op, { deck, code });
      }
      case "booster": {
        if (!validId(data.operation) || typeof data.buy !== "boolean") return problem("Demande de booster invalide.");
        for (let i = 0; i < 5; i++) {
          const ownedProfile = await getProfile(db, id, false);
          if (!ownedProfile) throw Error("Profil introuvable.");
          const result = checked(await db.rpc("faction_booster", { actor: id, operation: data.operation,
            expected: ownedProfile.collection_rev, card_id: drawBooster(ownedProfile.collection, randomInt), buy: data.buy }));
          if (!result) throw Error("Réponse de booster manquante.");
          if (!result.retry) return result.error ? problem(result.error === "Il faut 20 pièces." ? "Il faut 20 épées." : result.error) : ok(result);
        }
        return problem("Ouverture simultanée. Réessayez.", 409);
      }
      default: return problem("Action inconnue.");
    }
  } catch {
    return problem("Le serveur n’a pas pu traiter la demande.", 500);
  }
}
