import { createHash, randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

const headers = { "Cache-Control": "no-store" };
const hash = (value: string) => createHash("sha256").update(value).digest("hex");
const failure = (error: string, status = 400) => NextResponse.json({ error }, { status, headers });

export async function POST(req: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, role = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !role) return failure("Récupération momentanément indisponible.", 503);
  const db = createClient(url, role, { auth: { autoRefreshToken: false, persistSession: false } });
  try {
    const body = await req.json();
    if (body?.action === "generate") {
      const token = req.headers.get("authorization")?.match(/^Bearer (\S+)$/)?.[1];
      if (!token) return failure("Connectez-vous pour créer un code.", 401);
      const { data: { user } } = await db.auth.getUser(token);
      if (!user?.email || !/^[a-f\d]{40}@identifiant\.faction\.invalid$/.test(user.email)) {
        return failure("Code réservé aux comptes avec un identifiant FACTION.", 403);
      }
      const code = randomBytes(24).toString("base64url");
      const { error } = await db.from("faction_recovery_codes").upsert({ player: user.id, digest: hash(code) });
      if (error) return failure("Impossible de générer un code.", 503);
      return NextResponse.json({ code }, { headers });
    }
    if (body?.action !== "reset" || typeof body.identifier !== "string" || body.identifier.length > 100 ||
      typeof body.code !== "string" || !/^[\w-]{32}$/.test(body.code.trim()) ||
      typeof body.password !== "string" || body.password.length < 8 || body.password.length > 72) {
      return failure("Vérifiez le code et choisissez un mot de passe de 8 à 72 caractères.");
    }
    const pseudo = body.identifier.trim().normalize("NFKC").toLowerCase();
    const alias = `${hash(pseudo).slice(0, 40)}@identifiant.faction.invalid`;
    const source = req.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() || "default";
    const { data: id, error } = await db.rpc("faction_recovery_consume", {
      alias_email: alias, supplied_digest: hash(body.code.trim()), source_bucket: hash(source),
    });
    if (error) return failure("Récupération momentanément indisponible.", 503);
    if (!id) return failure("Identifiant ou code invalide, ou trop de tentatives. Réessayez dans 15 minutes.");
    const account = await db.auth.admin.updateUserById(id, { password: body.password });
    if (account.error) return failure("Impossible de mettre à jour le mot de passe. Le code n’est plus valide.", 503);
    return NextResponse.json({ ok: true }, { headers });
  } catch {
    return failure("Demande de récupération invalide.");
  }
}
