import { createClient } from "@supabase/supabase-js";

/**
 * Cliente Supabase com a service role key — só pode ser usado em código
 * que roda no servidor (API routes, server components, cron jobs).
 * Nunca importe isso em um componente de cliente ("use client").
 */
export function supabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error(
      "Faltam variáveis de ambiente do Supabase (NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY)."
    );
  }

  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
