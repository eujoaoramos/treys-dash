import { supabaseServer } from "@/lib/supabase/server";

/**
 * Exige o login de admin (Supabase Auth). Ações de servidor são endpoints
 * POST públicos — o middleware que protege as páginas /admin/* não as
 * protege — então toda action do admin precisa chamar isto antes de usar
 * o cliente service-role.
 */
export async function requireAdmin() {
  const supabase = await supabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Acesso negado.");
  return user;
}
