"use server";

import { revalidatePath } from "next/cache";
import { auth, clerkClient } from "@clerk/nextjs/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { assertClientAccess, type ClientCtx } from "@/lib/clientGuard";
import { METRIC_KEYS } from "@/lib/metricCatalog";
import { onlyDigits } from "@/lib/documents";

/* ----------------------------------------------------------------- tarefas */

const KINDS = new Set(["tarefa", "ligacao", "visita", "whatsapp", "reuniao"]);

export type TaskInput = { title: string; kind: string; due_at: string; lead_id?: string | null; notes?: string };

export async function saveTask(ctx: ClientCtx, input: TaskInput, taskId?: string) {
  await assertClientAccess(ctx);
  const title = input.title?.trim();
  if (!title) throw new Error("Dê um nome pra tarefa.");
  const due = new Date(input.due_at);
  if (Number.isNaN(due.getTime())) throw new Error("Escolha data e hora.");
  const db = supabaseAdmin();
  let leadId = input.lead_id || null;
  if (leadId) {
    const { data } = await db.from("leads").select("id").eq("id", leadId).eq("client_id", ctx.clientId).maybeSingle();
    if (!data) leadId = null;
  }
  const row = {
    title: title.slice(0, 200),
    kind: KINDS.has(input.kind) ? input.kind : "tarefa",
    due_at: due.toISOString(),
    lead_id: leadId,
    notes: input.notes?.trim().slice(0, 2000) || null,
  };
  const { error } = taskId
    ? await db.from("tasks").update(row).eq("id", taskId).eq("client_id", ctx.clientId)
    : await db.from("tasks").insert({ ...row, client_id: ctx.clientId });
  if (error) throw new Error(error.message);
  revalidatePath("/", "layout");
}

export async function toggleTask(ctx: ClientCtx, taskId: string, done: boolean) {
  await assertClientAccess(ctx);
  const { error } = await supabaseAdmin()
    .from("tasks")
    .update({ done, done_at: done ? new Date().toISOString() : null })
    .eq("id", taskId)
    .eq("client_id", ctx.clientId);
  if (error) throw new Error(error.message);
  revalidatePath("/", "layout");
}

export async function deleteTask(ctx: ClientCtx, taskId: string) {
  await assertClientAccess(ctx);
  await supabaseAdmin().from("tasks").delete().eq("id", taskId).eq("client_id", ctx.clientId);
  revalidatePath("/", "layout");
}

/* ------------------------------------------------------------------- metas */

export type GoalsInput = { month: string; leads?: number | null; visits?: number | null; sales?: number | null; revenue?: number | null };

export async function saveGoals(ctx: ClientCtx, input: GoalsInput) {
  await assertClientAccess(ctx);
  if (!/^\d{4}-\d{2}-01$/.test(input.month)) throw new Error("Mês inválido.");
  const n = (v: unknown) => {
    const x = Number(v);
    return Number.isFinite(x) && x >= 0 ? x : null;
  };
  const { error } = await supabaseAdmin().from("goals").upsert(
    {
      client_id: ctx.clientId,
      month: input.month,
      leads: n(input.leads),
      visits: n(input.visits),
      sales: n(input.sales),
      revenue: n(input.revenue),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "client_id,month" },
  );
  if (error) throw new Error(error.message);
  revalidatePath("/", "layout");
}

/* --------------------------------------------------- painel personalizável */

export async function saveDashboardMetrics(ctx: ClientCtx, metrics: string[]) {
  await assertClientAccess(ctx);
  const valid = metrics.filter((m) => METRIC_KEYS.has(m)).slice(0, 16);
  if (!valid.length) throw new Error("Escolha pelo menos uma métrica.");
  const { error } = await supabaseAdmin()
    .from("dashboard_prefs")
    .upsert({ client_id: ctx.clientId, metrics: valid, updated_at: new Date().toISOString() }, { onConflict: "client_id" });
  if (error) throw new Error(error.message);
  revalidatePath("/", "layout");
}

/* ------------------------------------------------------------------ perfil */

export type ProfileInput = { firstName: string; lastName: string; phone: string; role: string };

/** Atualiza o perfil de quem está logado no portal (nome no Clerk, resto no pedido de acesso). */
export async function updateProfile(input: ProfileInput) {
  const { userId } = await auth();
  if (!userId) throw new Error("Entre com sua conta pra editar o perfil.");
  const firstName = input.firstName.trim().slice(0, 60);
  const lastName = input.lastName.trim().slice(0, 60);
  if (!firstName) throw new Error("Informe seu nome.");
  const clerk = await clerkClient();
  await clerk.users.updateUser(userId, { firstName, lastName });
  const phone = onlyDigits(input.phone);
  await supabaseAdmin()
    .from("access_requests")
    .update({ name: `${firstName} ${lastName}`.trim(), phone: phone || null, role: input.role || null })
    .eq("user_id", userId);
  revalidatePath("/", "layout");
}
