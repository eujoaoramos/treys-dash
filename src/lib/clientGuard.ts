import "server-only";
import { auth } from "@clerk/nextjs/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

/**
 * Contexto de acesso a um cliente, passado pelas telas às ações de servidor.
 * - `token`: quem entrou pelo link do cliente (/slug?token=…)
 * - sem token: quem entrou pelo portal com login (Clerk)
 */
export type ClientCtx = { clientId: string; token?: string };

/**
 * Confere se quem chama a ação pode mexer nesse cliente. Ações de servidor são
 * endpoints públicos, então nunca dá pra confiar só no clientId vindo do
 * navegador.
 */
export async function assertClientAccess(ctx: ClientCtx) {
  if (!ctx?.clientId) throw new Error("Acesso negado.");
  const db = supabaseAdmin();

  if (ctx.token) {
    const { data } = await db
      .from("access_tokens")
      .select("id")
      .eq("token", ctx.token)
      .eq("client_id", ctx.clientId)
      .eq("revoked", false)
      .maybeSingle();
    if (data) return { via: "token" as const, userId: null };
  }

  const { userId } = await auth();
  if (userId) {
    const { data } = await db
      .from("client_users")
      .select("id")
      .eq("user_id", userId)
      .eq("client_id", ctx.clientId)
      .maybeSingle();
    if (data) return { via: "login" as const, userId };
  }

  throw new Error("Acesso negado.");
}
