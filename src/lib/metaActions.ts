"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { assertClientAccess, type ClientCtx } from "@/lib/clientGuard";
import { FIELD_TARGETS, LEAD_FIELDS, PAGE_COLS, decryptToken, graph, graphAll, saveMetaLead } from "@/lib/metaConnect";
import { syncAllMetaAccounts } from "@/lib/syncMeta";

/** A inscrição na Meta é do app + página: só desinscreve se nenhum outro cliente usa a página. */
async function pageUsedElsewhere(pageId: string, clientId: string) {
  const { data } = await supabaseAdmin().from("meta_pages").select("id").eq("page_id", pageId).eq("subscribed", true).neq("client_id", clientId).limit(1);
  return Boolean(data?.length);
}

/** Liga/desliga o recebimento de leads de formulário de uma página. */
export async function setPageLeads(ctx: ClientCtx, pageRowId: string, on: boolean) {
  await assertClientAccess(ctx);
  const db = supabaseAdmin();
  const { data: p } = await db.from("meta_pages").select("id, page_id, page_token_enc").eq("id", pageRowId).eq("client_id", ctx.clientId).maybeSingle();
  if (!p) throw new Error("Página não encontrada.");
  if (!p.page_token_enc) throw new Error("Sem permissão nesta página. Conecte de novo com uma conta que administre a página.");
  const token = decryptToken(p.page_token_enc);
  try {
    if (on) await graph(`/${p.page_id}/subscribed_apps`, token, { subscribed_fields: "leadgen" }, "POST");
    else if (!(await pageUsedElsewhere(p.page_id, ctx.clientId))) await graph(`/${p.page_id}/subscribed_apps`, token, {}, "DELETE");
  } catch (e: any) {
    throw new Error(`A Meta recusou: ${e.message}`);
  }
  await db.from("meta_pages").update({ subscribed: on }).eq("id", p.id);
  revalidatePath("/", "layout");
}

/** Usa (ou deixa de usar) uma conta de anúncios da conexão nas métricas do painel. */
export async function setAdAccount(ctx: ClientCtx, metaAccountId: string, on: boolean) {
  await assertClientAccess(ctx);
  const db = supabaseAdmin();
  const { data: conn } = await db.from("meta_connections").select("id, assets").eq("client_id", ctx.clientId).maybeSingle();
  const acc = ((conn?.assets as any)?.ad_accounts || []).find((a: any) => a.id === metaAccountId);
  if (!conn || !acc) throw new Error("Conta de anúncios não encontrada nesta conexão.");
  if (on) {
    const { error } = await db
      .from("ad_accounts")
      .upsert({ client_id: ctx.clientId, meta_account_id: acc.id, label: acc.name, connection_id: conn.id }, { onConflict: "client_id,meta_account_id" });
    if (error) throw new Error(error.message);
    // sincroniza logo depois de responder, sem ser interrompido pela Vercel
    after(() => syncAllMetaAccounts(ctx.clientId).catch((e) => console.error("[meta sync]", e?.message)));
  } else {
    await db.from("ad_accounts").delete().eq("client_id", ctx.clientId).eq("meta_account_id", acc.id).eq("connection_id", conn.id);
  }
  revalidatePath("/", "layout");
}

/** Desconecta a Meta: para de receber leads e apaga os tokens. */
export async function disconnectMeta(ctx: ClientCtx) {
  await assertClientAccess(ctx);
  const db = supabaseAdmin();
  const { data: pages } = await db.from("meta_pages").select("page_id, page_token_enc, subscribed").eq("client_id", ctx.clientId);
  for (const p of pages || []) {
    if (p.subscribed && p.page_token_enc && !(await pageUsedElsewhere(p.page_id, ctx.clientId)))
      await graph(`/${p.page_id}/subscribed_apps`, decryptToken(p.page_token_enc), {}, "DELETE").catch(() => {});
  }
  // contas de anúncio que vieram desta conexão deixam de valer (o token some junto)
  const { data: conn } = await db.from("meta_connections").select("id").eq("client_id", ctx.clientId).maybeSingle();
  if (conn) await db.from("ad_accounts").delete().eq("client_id", ctx.clientId).eq("connection_id", conn.id);
  await db.from("meta_connections").delete().eq("client_id", ctx.clientId);
  revalidatePath("/", "layout");
}

async function loadPage(ctx: ClientCtx, pageRowId: string) {
  await assertClientAccess(ctx);
  const { data: p } = await supabaseAdmin().from("meta_pages").select(PAGE_COLS).eq("id", pageRowId).eq("client_id", ctx.clientId).maybeSingle();
  if (!p) throw new Error("Página não encontrada.");
  if (!(p as any).page_token_enc) throw new Error("Sem permissão nesta página. Conecte de novo com uma conta que administre a página.");
  return { page: p as any, token: decryptToken((p as any).page_token_enc) };
}

export type FormInfo = { id: string; name: string; status: string; leads_count?: number; questions: { key: string; label: string }[] };

/** Formulários de cadastro da página e as perguntas de cada um (para o mapeamento). */
export async function getPageForms(ctx: ClientCtx, pageRowId: string): Promise<FormInfo[]> {
  const { page, token } = await loadPage(ctx, pageRowId);
  try {
    const forms = await graphAll<any>(`/${page.page_id}/leadgen_forms`, token, { fields: "id,name,status,leads_count,questions{key,label}" }, 5);
    return forms.map((f) => ({
      id: f.id,
      name: f.name,
      status: f.status,
      leads_count: f.leads_count,
      questions: (f.questions || []).map((q: any) => ({ key: q.key, label: q.label || q.key })),
    }));
  } catch (e: any) {
    throw new Error(`Não foi possível ler os formulários: ${e.message}`);
  }
}

const TARGET_IDS = new Set<string>(FIELD_TARGETS.map((t) => t.id));

/** Responsável padrão, produto padrão e mapeamento das perguntas da página. */
export async function savePageConfig(ctx: ClientCtx, pageRowId: string, input: { responsavel?: string; product?: string; field_map?: Record<string, string> }) {
  await assertClientAccess(ctx);
  const map: Record<string, string> = {};
  for (const [k, v] of Object.entries(input.field_map || {})) if (k.length <= 200 && TARGET_IDS.has(v) && v !== "auto") map[k] = v;
  const { error } = await supabaseAdmin()
    .from("meta_pages")
    .update({ responsavel: input.responsavel?.trim() || null, product: input.product?.trim() || null, field_map: map })
    .eq("id", pageRowId)
    .eq("client_id", ctx.clientId);
  if (error) throw new Error(error.message);
  revalidatePath("/", "layout");
}

/** Busca na Meta os leads dos últimos dias (caso algum aviso tenha se perdido). */
export async function syncPageLeads(ctx: ClientCtx, pageRowId: string, days = 7) {
  const { page, token } = await loadPage(ctx, pageRowId);
  const since = Math.floor(Date.now() / 1000) - days * 86400;
  let novos = 0;
  let total = 0;
  try {
    const forms = await graphAll<any>(`/${page.page_id}/leadgen_forms`, token, { fields: "id" }, 5);
    for (const f of forms) {
      const leads = await graphAll<any>(`/${f.id}/leads`, token, {
        fields: `id,${LEAD_FIELDS}`,
        filtering: JSON.stringify([{ field: "time_created", operator: "GREATER_THAN", value: since }]),
      }, 10);
      for (const l of leads) {
        total++;
        if ((await saveMetaLead(page, l.id, { ...l, form_id: l.form_id || f.id })) === "novo") novos++;
      }
    }
  } catch (e: any) {
    await supabaseAdmin().from("meta_pages").update({ last_error: String(e.message).slice(0, 300), last_error_at: new Date().toISOString() }).eq("id", page.id);
    throw new Error(`A Meta recusou: ${e.message}`);
  }
  revalidatePath("/", "layout");
  return { novos, total };
}

/** Confere se a página continua inscrita no app para receber leads. */
export async function checkPage(ctx: ClientCtx, pageRowId: string) {
  const { page, token } = await loadPage(ctx, pageRowId);
  const db = supabaseAdmin();
  try {
    const apps = await graph<{ data: { id: string; subscribed_fields?: string[] }[] }>(`/${page.page_id}/subscribed_apps`, token);
    const ours = apps.data?.find((a) => String(a.id) === String(process.env.META_APP_ID));
    const ok = Boolean(ours && (ours.subscribed_fields || []).includes("leadgen"));
    await db
      .from("meta_pages")
      .update({ subscribed: ok, checked_at: new Date().toISOString(), ...(ok ? { last_error: null } : { last_error: "A página não está mais inscrita para enviar leads." }) })
      .eq("id", page.id);
    revalidatePath("/", "layout");
    return { ok };
  } catch (e: any) {
    await db.from("meta_pages").update({ last_error: String(e.message).slice(0, 300), last_error_at: new Date().toISOString(), checked_at: new Date().toISOString() }).eq("id", page.id);
    revalidatePath("/", "layout");
    return { ok: false, error: e.message as string };
  }
}
