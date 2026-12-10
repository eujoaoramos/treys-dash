"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { syncAllMetaAccounts } from "@/lib/syncMeta";
import { nanoid } from "nanoid";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { clerkClient } from "@clerk/nextjs/server";
import { requireAdmin } from "@/lib/adminAuth";
import { supabaseServer } from "@/lib/supabase/server";

// Toda action daqui é um endpoint POST público e usa a service-role key:
// cada uma começa com requireAdmin() (o middleware só protege as páginas).

export async function createClient(formData: FormData) {
  await requireAdmin();
  const name = String(formData.get("name") || "").trim();
  const slug = String(formData.get("slug") || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "-");
  const gestorSlug = String(formData.get("gestor_slug") || "eujoaoramos").trim();
  const niche = String(formData.get("niche") || "").trim() || null;
  const metaAccountId = String(formData.get("meta_account_id") || "").trim();

  if (!name || !slug) throw new Error("Nome e slug são obrigatórios.");

  const db = supabaseAdmin();
  const { data: client, error } = await db
    .from("clients")
    .insert({ name, slug, gestor_slug: gestorSlug, niche })
    .select()
    .single();

  if (error) throw new Error(error.message);

  if (metaAccountId) {
    await db.from("ad_accounts").insert({
      client_id: client.id,
      meta_account_id: metaAccountId.startsWith("act_") ? metaAccountId : `act_${metaAccountId}`,
    });
  }

  // já cria o primeiro token de acesso automaticamente
  await db.from("access_tokens").insert({ client_id: client.id, token: nanoid(24) });

  revalidatePath("/admin/clients");
  redirect(`/admin/clients/${client.id}`);
}

export async function generateNewToken(clientId: string) {
  await requireAdmin();
  const db = supabaseAdmin();
  await db.from("access_tokens").insert({ client_id: clientId, token: nanoid(24) });
  revalidatePath(`/admin/clients/${clientId}`);
}

export async function revokeToken(tokenId: string, clientId: string) {
  await requireAdmin();
  const db = supabaseAdmin();
  await db.from("access_tokens").update({ revoked: true }).eq("id", tokenId);
  revalidatePath(`/admin/clients/${clientId}`);
}

export async function addAdAccount(clientId: string, formData: FormData) {
  await requireAdmin();
  const metaAccountId = String(formData.get("meta_account_id") || "").trim();
  const label = String(formData.get("label") || "").trim() || null;
  if (!metaAccountId) throw new Error("Informe o ID da conta de anúncio.");

  const db = supabaseAdmin();
  await db.from("ad_accounts").insert({
    client_id: clientId,
    meta_account_id: metaAccountId.startsWith("act_") ? metaAccountId : `act_${metaAccountId}`,
    label,
  });
  revalidatePath(`/admin/clients/${clientId}`);
}

export async function setImobileadLink(clientId: string, formData: FormData) {
  await requireAdmin();
  const imobileadAccountId = String(formData.get("imobilead_account_id") || "").trim();
  // cada cliente tem o próprio login no Imobilead — guardamos a credencial
  // dele aqui, nunca uma chave global compartilhada entre clientes
  const apiKey = String(formData.get("imobilead_api_key") || "").trim();
  const username = String(formData.get("imobilead_username") || "").trim();
  const password = String(formData.get("imobilead_password") || "").trim();

  const credentials: Record<string, string> = {};
  if (apiKey) credentials.api_key = apiKey;
  if (username) credentials.username = username;
  if (password) credentials.password = password;

  const db = supabaseAdmin();
  const { data: existing } = await db
    .from("imobilead_links")
    .select("id")
    .eq("client_id", clientId)
    .maybeSingle();

  if (existing) {
    await db
      .from("imobilead_links")
      .update({ imobilead_account_id: imobileadAccountId, credentials })
      .eq("id", existing.id);
  } else {
    await db
      .from("imobilead_links")
      .insert({ client_id: clientId, imobilead_account_id: imobileadAccountId, credentials });
  }
  revalidatePath(`/admin/clients/${clientId}`);
}

function generateTempPassword() {
  // senha temporária legível, o cliente deve trocar depois (ainda sem fluxo de troca)
  return nanoid(14).replace(/[_-]/g, "x");
}

export async function createClientLogin(clientId: string, formData: FormData) {
  await requireAdmin();
  const email = String(formData.get("email") || "")
    .trim()
    .toLowerCase();
  if (!email) throw new Error("Informe o e-mail do cliente.");

  const db = supabaseAdmin();
  const tempPassword = generateTempPassword();

  const clerk = await clerkClient();
  const created = await clerk.users.createUser({
    emailAddress: [email],
    password: tempPassword,
    skipPasswordChecks: true,
  });

  const { error: linkError } = await db.from("client_users").insert({
    client_id: clientId,
    user_id: created.id,
    email,
  });
  if (linkError) throw new Error(linkError.message);

  revalidatePath(`/admin/clients/${clientId}`);
  return { email, tempPassword };
}

/**
 * Corrige um vínculo client_users que aponta pra um usuário do Clerk que
 * não existe mais, trocando pelo usuário do Clerk correto (ex: um órfão
 * criado com e-mail digitado de forma diferente do que está no banco).
 */
export async function relinkClientUser(
  oldClientUserId: string,
  clientId: string,
  newClerkUserId: string,
  newEmail: string
) {
  await requireAdmin();
  const db = supabaseAdmin();
  await db.from("client_users").delete().eq("id", oldClientUserId);
  const { error } = await db
    .from("client_users")
    .insert({ client_id: clientId, user_id: newClerkUserId, email: newEmail });
  if (error) throw new Error(error.message);
  revalidatePath("/admin/debug-clerk");
  revalidatePath(`/admin/clients/${clientId}`);
}

export async function removeClientLogin(clientUserId: string, clientId: string) {
  await requireAdmin();
  const db = supabaseAdmin();
  const { data: row } = await db
    .from("client_users")
    .select("user_id")
    .eq("id", clientUserId)
    .single();
  await db.from("client_users").delete().eq("id", clientUserId);
  if (row?.user_id) {
    const clerk = await clerkClient();
    await clerk.users.deleteUser(row.user_id).catch(() => {});
  }
  revalidatePath(`/admin/clients/${clientId}`);
}

export async function deleteClient(clientId: string) {
  await requireAdmin();
  const db = supabaseAdmin();
  const { error } = await db.from("clients").delete().eq("id", clientId);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/clients");
}

export async function syncNow(clientId: string) {
  await requireAdmin();
  const result = await syncAllMetaAccounts(clientId);
  revalidatePath(`/admin/clients/${clientId}`);
  return result;
}

export async function logout() {
  const supabase = await supabaseServer();
  await supabase.auth.signOut();
  redirect("/admin/login");
}
