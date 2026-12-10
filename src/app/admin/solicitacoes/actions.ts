"use server";

import { revalidatePath } from "next/cache";
import { nanoid } from "nanoid";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { supabaseServer } from "@/lib/supabase/server";

/** Toda ação daqui exige o login de admin (Supabase) — ações de servidor são endpoints públicos. */
async function requireAdmin() {
  const supabase = await supabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Acesso negado.");
}

function slugify(text: string) {
  return (
    text
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/(ltda|me|eireli|epp|s\/?a)\.?$/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "cliente"
  );
}

/**
 * Aprova o pedido: liga o login (Clerk) a um cliente. Pode criar um cliente
 * novo com os dados da empresa ou usar um cliente que já existe.
 */
export async function approveAccessRequest(requestId: string, formData: FormData) {
  await requireAdmin();
  const db = supabaseAdmin();

  const { data: req, error: reqError } = await db
    .from("access_requests")
    .select("*")
    .eq("id", requestId)
    .single();
  if (reqError || !req) throw new Error("Pedido não encontrado.");
  if (req.status === "approved") return;

  const target = String(formData.get("client_id") || "new");
  let clientId = target;

  if (target === "new") {
    const name = String(formData.get("client_name") || "").trim() || req.trade_name || req.company_name;
    const base = slugify(String(formData.get("client_slug") || "").trim() || name);
    // garante slug único: empresa, empresa-2, empresa-3…
    let slug = base;
    for (let i = 2; i < 50; i++) {
      const { data: taken } = await db.from("clients").select("id").eq("slug", slug).maybeSingle();
      if (!taken) break;
      slug = `${base}-${i}`;
    }
    const { data: client, error } = await db
      .from("clients")
      .insert({ name, slug, niche: req.segment || null })
      .select("id")
      .single();
    if (error || !client) throw new Error(error?.message || "Não foi possível criar o cliente.");
    clientId = client.id;
    await db.from("access_tokens").insert({ client_id: clientId, token: nanoid(24) });
  }

  const { error: linkError } = await db
    .from("client_users")
    .upsert({ client_id: clientId, user_id: req.user_id, email: req.email }, { onConflict: "user_id" });
  if (linkError) throw new Error(linkError.message);

  await db
    .from("access_requests")
    .update({ status: "approved", client_id: clientId, reviewed_at: new Date().toISOString(), review_note: null })
    .eq("id", requestId);

  revalidatePath("/admin/solicitacoes");
  revalidatePath("/admin/clients");
}

export async function rejectAccessRequest(requestId: string, formData: FormData) {
  await requireAdmin();
  const note = String(formData.get("note") || "").trim() || null;
  const db = supabaseAdmin();
  const { error } = await db
    .from("access_requests")
    .update({ status: "rejected", review_note: note, reviewed_at: new Date().toISOString() })
    .eq("id", requestId);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/solicitacoes");
}

/** Volta um pedido recusado pra análise. */
export async function reopenAccessRequest(requestId: string) {
  await requireAdmin();
  const db = supabaseAdmin();
  await db
    .from("access_requests")
    .update({ status: "pending", review_note: null, reviewed_at: null })
    .eq("id", requestId);
  revalidatePath("/admin/solicitacoes");
}
