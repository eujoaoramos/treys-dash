import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { fetchImobileadLeads } from "@/lib/imobilead";
import { subDays, formatISO } from "date-fns";

export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  // fecha por padrão: sem CRON_SECRET configurado, ninguém chama
  if (!process.env.CRON_SECRET || authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const db = supabaseAdmin();
  const { data: links, error } = await db
    .from("imobilead_links")
    .select("client_id, imobilead_account_id, credentials")
    .not("imobilead_account_id", "is", null);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const since = formatISO(subDays(new Date(), 30));
  const results: Record<string, string> = {};

  for (const link of links || []) {
    try {
      // cada cliente tem seu próprio login no Imobilead — a credencial vem
      // do banco (coluna credentials), nunca de uma env var compartilhada
      const leads = await fetchImobileadLeads(
        link.imobilead_account_id!,
        since,
        link.credentials || {}
      );
      const rows = leads.map((l) => ({
        client_id: link.client_id,
        imobilead_lead_id: l.id,
        name: l.name ?? null,
        status: l.status,
        value: l.value ?? null,
        updated_at: l.updatedAt,
      }));
      if (rows.length) {
        await db.from("leads").upsert(rows, { onConflict: "client_id,imobilead_lead_id" });
      }
      results[link.imobilead_account_id!] = `ok (${rows.length} leads)`;
    } catch (e: any) {
      results[link.imobilead_account_id!] = `erro: ${e.message}`;
    }
  }

  return NextResponse.json({ since, results });
}
