import { supabaseAdmin } from "@/lib/supabase/admin";
import type { Client } from "@/types";

/**
 * Valida o token da URL (?token=) contra a tabela access_tokens e devolve
 * o cliente correspondente, ou null se o token for inválido/revogado/não bater
 * com o slug da URL (evita que o token de um cliente abra o dashboard de outro).
 */
export async function validateClientToken(
  slug: string,
  token: string | undefined
): Promise<Client | null> {
  if (!token) return null;

  const db = supabaseAdmin();
  const { data, error } = await db
    .from("access_tokens")
    .select("client_id, revoked, clients!inner(*)")
    .eq("token", token)
    .eq("revoked", false)
    .eq("clients.slug", slug)
    .maybeSingle();

  if (error || !data) return null;
  return (data as any).clients as Client;
}
