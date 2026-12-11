import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { debugToken, encryptToken, exchangeCode, graph, graphAll, longLived, META_REDIRECT_PATH, readState, safeReturn } from "@/lib/metaConnect";

/**
 * Volta do login da Meta: troca o código por token (só aqui no servidor),
 * guarda criptografado e lista as páginas e contas de anúncio do cliente.
 */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const st = readState(sp.get("state"));
  const nonce = req.cookies.get("tl_meta_nonce")?.value;
  const back = safeReturn(req.cookies.get("tl_meta_return")?.value);
  const go = (q: string) => {
    const res = NextResponse.redirect(new URL(`${back}${back.includes("?") ? "&" : "?"}${q}`, req.nextUrl.origin));
    res.cookies.delete({ name: "tl_meta_nonce", path: "/api/meta" });
    res.cookies.delete({ name: "tl_meta_return", path: "/api/meta" });
    return res;
  };

  if (!st || !nonce || nonce !== st.n) return go(`meta_error=${encodeURIComponent("O login expirou. Tente conectar de novo.")}`);
  if (sp.get("error")) return go(`meta_error=${encodeURIComponent("Conexão cancelada.")}`);
  const code = sp.get("code");
  if (!code) return go(`meta_error=${encodeURIComponent("A Meta não devolveu o código de acesso.")}`);

  try {
    const first = await exchangeCode(code, req.nextUrl.origin + META_REDIRECT_PATH);
    let info = await debugToken(first.access_token);
    let token = first.access_token;
    let expiresIn = first.expires_in;
    if (info.type === "USER") {
      const ll = await longLived(token);
      token = ll.access_token;
      expiresIn = ll.expires_in;
      info = await debugToken(token);
    }

    // cada passo com alternativa: tokens de usuário do sistema (Login for Business)
    // não aceitam todos os edges que um token de usuário comum aceita
    const step = async <T,>(label: string, ...tries: (() => Promise<T>)[]) => {
      let last: any;
      for (const t of tries) {
        try {
          return await t();
        } catch (e) {
          last = e;
        }
      }
      throw new Error(`${label}: ${last?.message || "erro desconhecido"}`);
    };

    const me = await step<{ id: string; name?: string; client_business_id?: string }>(
      "Perfil",
      () => graph("/me", token, { fields: "id,name,client_business_id" }),
      () => graph("/me", token, { fields: "id,name" }),
    );

    const AD_FIELDS = { fields: "id,account_id,name,account_status,currency" };
    // contas de anúncio são opcionais: se a Meta recusar, a conexão continua
    const adAccounts = await step<any[]>(
      "Contas de anúncio",
      () => graphAll<any>("/me/adaccounts", token, AD_FIELDS),
      () => graphAll<any>(`/${me.id}/assigned_ad_accounts`, token, AD_FIELDS),
      () => (me.client_business_id ? graphAll<any>(`/${me.client_business_id}/client_ad_accounts`, token, AD_FIELDS) : Promise.reject(new Error("sem portfólio"))),
    ).catch((e) => {
      console.error("[meta callback]", e.message);
      return [] as any[];
    });

    const PAGE_FIELDS = { fields: "id,name,access_token,picture{url}" };
    const pages = await step<any[]>(
      "Páginas",
      () => graphAll<any>("/me/accounts", token, PAGE_FIELDS),
      () => graphAll<any>(`/${me.id}/accounts`, token, PAGE_FIELDS),
      () => graphAll<any>(`/${me.id}/assigned_pages`, token, PAGE_FIELDS),
    );
    for (const p of pages) {
      if (p.access_token) continue;
      try {
        p.access_token = (await graph<{ access_token?: string }>(`/${p.id}`, token, { fields: "access_token" })).access_token;
      } catch {}
    }

    const db = supabaseAdmin();
    const { userId } = await auth();
    const expiresAt = info.expires_at ? new Date(info.expires_at * 1000).toISOString() : expiresIn ? new Date(Date.now() + expiresIn * 1000).toISOString() : null;

    const { data: conn, error } = await db
      .from("meta_connections")
      .upsert(
        {
          client_id: st.c,
          fb_user_id: me.id,
          fb_user_name: me.name || null,
          business_id: me.client_business_id || null,
          token_type: info.type,
          token_enc: encryptToken(token),
          token_expires_at: expiresAt,
          scopes: info.scopes || [],
          assets: {
            ad_accounts: adAccounts.map((a) => ({ id: a.id, account_id: a.account_id, name: a.name, status: a.account_status, currency: a.currency })),
          },
          status: "connected",
          last_error: null,
          connected_by: userId || null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "client_id" },
      )
      .select("id")
      .single();
    if (error) throw new Error(error.message);

    // Páginas: guarda todas (desligadas); o cliente escolhe quais recebem leads
    for (const p of pages) {
      await db.from("meta_pages").upsert(
        {
          client_id: st.c,
          connection_id: conn.id,
          page_id: p.id,
          name: p.name,
          picture_url: p.picture?.data?.url || null,
          page_token_enc: p.access_token ? encryptToken(p.access_token) : null,
        },
        { onConflict: "client_id,page_id" },
      );
    }

    return go("meta=connected");
  } catch (e: any) {
    return go(`meta_error=${encodeURIComponent(e.message || "Falha ao conectar com a Meta.")}`);
  }
}
