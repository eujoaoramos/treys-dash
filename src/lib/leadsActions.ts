"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { revalidatePath } from "next/cache";
import { nanoid } from "nanoid";

/**
 * Ações de CRM dos leads — usadas direto pelo cliente no dashboard dele
 * (tanto no link com token quanto no portal com login). O clientId e o
 * basePath vêm presos (bind) na própria página, que já validou o acesso
 * antes de renderizar o componente, então essas actions confiam neles.
 */

function readLeadForm(formData: FormData) {
  const name = String(formData.get("name") || "").trim();
  const phone = String(formData.get("phone") || "").trim();
  const email = String(formData.get("email") || "").trim();
  const product = String(formData.get("product") || "").trim();
  const origin = String(formData.get("origin") || "").trim();
  const responsavel = String(formData.get("responsavel") || "").trim();
  const stage = String(formData.get("stage") || "sem_atendimento").trim();
  const valueRaw = String(formData.get("value") || "").trim();
  const value = valueRaw ? Number(valueRaw.replace(",", ".")) : null;

  return {
    name: name || null,
    phone: phone || null,
    email: email || null,
    product: product || null,
    origin: origin || null,
    responsavel: responsavel || null,
    stage,
    value: value != null && !Number.isNaN(value) ? value : null,
  };
}

export async function createLead(clientId: string, basePath: string, formData: FormData) {
  const fields = readLeadForm(formData);
  if (!fields.name) throw new Error("Informe o nome do lead.");

  const db = supabaseAdmin();
  const { error } = await db.from("leads").insert({
    client_id: clientId,
    imobilead_lead_id: `manual_${nanoid(12)}`,
    status: "novo",
    ...fields,
  });
  if (error) throw new Error(error.message);
  revalidatePath(basePath);
}

export async function updateLead(
  leadId: string,
  clientId: string,
  basePath: string,
  formData: FormData
) {
  const fields = readLeadForm(formData);
  if (!fields.name) throw new Error("Informe o nome do lead.");

  const db = supabaseAdmin();
  const { error } = await db
    .from("leads")
    .update(fields)
    .eq("id", leadId)
    .eq("client_id", clientId);
  if (error) throw new Error(error.message);
  revalidatePath(basePath);
}

export async function deleteLead(leadId: string, clientId: string, basePath: string) {
  const db = supabaseAdmin();
  const { error } = await db.from("leads").delete().eq("id", leadId).eq("client_id", clientId);
  if (error) throw new Error(error.message);
  revalidatePath(basePath);
}
