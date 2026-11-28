import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { proposalBucket, proposalFactions, proposalPageSize, proposalStatuses, proposalTypes, type AdminProposal } from "../../../../lib/card-proposals";

const cookieName = "faction_admin";
const lifetime = 8 * 60 * 60;
const digest = (value: string) => createHash("sha256").update(value).digest();
const same = (a: string, b: string) => timingSafeEqual(digest(a), digest(b));
const json = (value: unknown, status = 200) => NextResponse.json(value, { status, headers: { "Cache-Control": "no-store" } });
const problem = (error: string, status: number) => json({ error }, status);

function config() {
  const { ADMIN_PASSWORD: password, SUPABASE_SERVICE_ROLE_KEY: key, NEXT_PUBLIC_SUPABASE_URL: url } = process.env;
  if (!password || !key || !url) return;
  const sign = (expires: string) => createHmac("sha256", key).update("faction-admin\0").update(password).update("\0").update(expires).digest("hex");
  const db = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
  return { db, password, sign };
}

function authorized(req: NextRequest, sign: (expires: string) => string) {
  const [expires, signature, extra] = (req.cookies.get(cookieName)?.value ?? "").split(".");
  return !extra && /^\d{10}$/.test(expires) && Number(expires) > Math.floor(Date.now() / 1000) &&
    !!signature && /^[0-9a-f]{64}$/.test(signature) && same(signature, sign(expires));
}

function session(req: NextRequest, value: string, maxAge: number) {
  const response = json({ ok: true });
  response.cookies.set(cookieName, value, { maxAge, httpOnly: true, sameSite: "strict", secure: !!process.env.VERCEL || req.nextUrl.protocol === "https:", path: "/api/admin/proposals" });
  return response;
}

export async function POST(req: NextRequest) {
  const app = config();
  if (!app) return problem("Administration indisponible.", 503);
  const body = await req.json().catch(() => null);
  if (typeof body?.password !== "string" || body.password.length > 256) return problem("Mot de passe invalide.", 400);
  const source = req.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const limit = await app.db.rpc("card_proposal_admin_throttle", { source: digest(source).toString("hex") });
  if (limit.error) return problem("Administration indisponible.", 503);
  if (!limit.data) return problem("Trop de tentatives. Réessayez plus tard.", 429);
  if (!same(body.password, app.password)) return problem("Mot de passe incorrect.", 401);
  const expires = String(Math.floor(Date.now() / 1000) + lifetime);
  return session(req, `${expires}.${app.sign(expires)}`, lifetime);
}

export async function DELETE(req: NextRequest) {
  return session(req, "", 0);
}

export async function GET(req: NextRequest) {
  const app = config();
  if (!app || !authorized(req, app.sign)) return problem("Connexion administrateur requise.", 401);
  const filters = req.nextUrl.searchParams;
  const faction = filters.get("faction"), type = filters.get("type"), status = filters.get("status");
  const offset = Number(filters.get("offset") ?? 0);
  if (!Number.isSafeInteger(offset) || offset < 0 || (faction && !proposalFactions.some(f => f === faction)) ||
    (type && !proposalTypes.some(t => t === type)) || (status && !Object.hasOwn(proposalStatuses, status))) return problem("Filtres invalides.", 400);
  let query = app.db.from("card_proposals").select("*,author:profiles(pseudo)", { count: "exact" });
  if (faction) query = query.eq("faction", faction);
  if (type) query = query.eq("type", type);
  if (status) query = query.eq("status", status);
  const { data, count, error } = await query.order("created_at", { ascending: false }).order("id").range(offset, offset + proposalPageSize - 1);
  if (error) return problem("Impossible de charger les propositions.", 502);
  const proposals = data as unknown as AdminProposal[];
  const paths = proposals.flatMap(p => p.image_path ? [p.image_path] : []);
  const signed = paths.length ? await app.db.storage.from(proposalBucket).createSignedUrls(paths, 300) : null;
  const urls = new Map(signed?.data?.map(item => [item.path, item.signedUrl]));
  return json({ proposals: proposals.map(p => ({ ...p, imageUrl: p.image_path ? urls.get(p.image_path) : undefined })), count });
}

export async function PATCH(req: NextRequest) {
  const app = config();
  if (!app || !authorized(req, app.sign)) return problem("Connexion administrateur requise.", 401);
  const body = await req.json().catch(() => null);
  const { id, status, comment } = body ?? {};
  if (typeof id !== "string" || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id) ||
    typeof status !== "string" || status === "pending" || !Object.hasOwn(proposalStatuses, status) ||
    typeof comment !== "string" || comment.trim().length > 1000) return problem("Décision invalide.", 400);
  const { data, error } = await app.db.from("card_proposals")
    .update({ status, admin_comment: comment.trim() || null, updated_at: new Date().toISOString() }).eq("id", id).select("id").maybeSingle();
  if (error) return problem("Impossible d’enregistrer la décision.", 502);
  if (!data) return problem("Proposition introuvable.", 404);
  return json({ ok: true });
}
