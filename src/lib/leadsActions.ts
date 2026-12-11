"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { sendStageEvent } from "@/lib/capi";
import { nanoid } from "nanoid";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { LEAD_CHANNELS } from "@/lib/leadSources";
import { STAGES } from "@/lib/leadsMock";
import { assertClientAccess, type ClientCtx } from "@/lib/clientGuard";

/**
 * Ações de leads (lista, Kanban, notas). Toda ação confere o acesso ao
 * cliente — pelo token do link ou pelo login do portal — antes de mexer
 * no banco.
 */

const STAGE_IDS = new Set<string>(STAGES.map((s) => s.id));

async function checkCampaign(clientId: string, campaignId: string | null) {
  if (!campaignId) return null;
  const { data } = await supabaseAdmin()
    .from("campaigns")
    .select("id")
    .eq("id", campaignId)
    .eq("client_id", clientId)
    .maybeSingle();
  return data ? campaignId : null;
}

export type LeadInput = {
  name: string;
  phone?: string;
  email?: string;
  product?: string;
  origin?: string;
  channel?: string;
  campaign_id?: string;
  responsavel?: string;
  stage?: string;
  value?: string | number | null;
};

function clean(input: LeadInput) {
  const s = (v?: string | null) => (v == null ? "" : String(v)).trim();
  const valueRaw = s(input.value as any).replace(/\./g, "").replace(",", ".");
  const value = valueRaw ? Number(valueRaw) : null;
  const stage = s(input.stage) || "sem_atendimento";
  return {
    name: s(input.name) || null,
    phone: s(input.phone) || null,
    email: s(input.email) || null,
    product: s(input.product) || null,
    origin: s(input.origin) || null,
    channel: LEAD_CHANNELS.some((c) => c.id === s(input.channel)) ? s(input.channel) : null,
    campaign_id: s(input.campaign_id) || null,
    responsavel: s(input.responsavel) || null,
    stage: STAGE_IDS.has(stage) ? stage : "sem_atendimento",
    value: value != null && !Number.isNaN(value) ? value : null,
  };
}

export async function createLead(ctx: ClientCtx, input: LeadInput) {
  await assertClientAccess(ctx);
  const fields = clean(input);
  if (!fields.name) throw new Error("Informe o nome do lead.");
  fields.campaign_id = await checkCampaign(ctx.clientId, fields.campaign_id);
  const { data, error } = await supabaseAdmin()
    .from("leads")
    .insert({ client_id: ctx.clientId, imobilead_lead_id: `manual_${nanoid(12)}`, status: "novo", ...fields })
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  revalidatePath("/", "layout");
  // API de Conversões: evento da etapa inicial
  after(() => sendStageEvent(data.id, data.stage));
  return data;
}

export async function updateLead(ctx: ClientCtx, leadId: string, input: LeadInput) {
  await assertClientAccess(ctx);
  const fields = clean(input);
  if (!fields.name) throw new Error("Informe o nome do lead.");
  fields.campaign_id = await checkCampaign(ctx.clientId, fields.campaign_id);
  const db = supabaseAdmin();
  const { data: current } = await db.from("leads").select("stage").eq("id", leadId).eq("client_id", ctx.clientId).single();
  const patch: Record<string, unknown> = { ...fields };
  if (current && current.stage !== fields.stage) patch.stage_changed_at = new Date().toISOString();
  const { error } = await db.from("leads").update(patch).eq("id", leadId).eq("client_id", ctx.clientId);
  if (error) throw new Error(error.message);
  revalidatePath("/", "layout");
  if (current && current.stage !== fields.stage) after(() => sendStageEvent(leadId, fields.stage));
}

/** Arrastar no Kanban: só muda a etapa. */
export async function moveLeadStage(ctx: ClientCtx, leadId: string, stage: string) {
  await assertClientAccess(ctx);
  if (!STAGE_IDS.has(stage)) throw new Error("Etapa inválida.");
  const { error } = await supabaseAdmin()
    .from("leads")
    .update({ stage, stage_changed_at: new Date().toISOString() })
    .eq("id", leadId)
    .eq("client_id", ctx.clientId);
  if (error) throw new Error(error.message);
  revalidatePath("/", "layout");
  after(() => sendStageEvent(leadId, stage));
}

export async function deleteLead(ctx: ClientCtx, leadId: string) {
  await assertClientAccess(ctx);
  const { error } = await supabaseAdmin().from("leads").delete().eq("id", leadId).eq("client_id", ctx.clientId);
  if (error) throw new Error(error.message);
  revalidatePath("/", "layout");
}

/* ------------------------------------------------------------------ notas */

export type LeadNote = { id: string; body: string; author: string | null; created_at: string };

export async function listLeadNotes(ctx: ClientCtx, leadId: string): Promise<LeadNote[]> {
  await assertClientAccess(ctx);
  const { data } = await supabaseAdmin()
    .from("lead_notes")
    .select("id, body, author, created_at")
    .eq("client_id", ctx.clientId)
    .eq("lead_id", leadId)
    .order("created_at", { ascending: false });
  return (data || []) as LeadNote[];
}

export async function addLeadNote(ctx: ClientCtx, leadId: string, body: string, author?: string) {
  await assertClientAccess(ctx);
  const text = body.trim();
  if (!text) throw new Error("Escreva a anotação.");
  const db = supabaseAdmin();
  const { data: lead } = await db.from("leads").select("id").eq("id", leadId).eq("client_id", ctx.clientId).maybeSingle();
  if (!lead) throw new Error("Lead não encontrado.");
  const { data, error } = await db
    .from("lead_notes")
    .insert({ client_id: ctx.clientId, lead_id: leadId, body: text.slice(0, 4000), author: author?.slice(0, 80) || null })
    .select("id, body, author, created_at")
    .single();
  if (error) throw new Error(error.message);
  return data as LeadNote;
}

export async function deleteLeadNote(ctx: ClientCtx, noteId: string) {
  await assertClientAccess(ctx);
  await supabaseAdmin().from("lead_notes").delete().eq("id", noteId).eq("client_id", ctx.clientId);
}
