import { NextRequest, NextResponse } from "next/server";
import { syncAllMetaAccounts } from "@/lib/syncMeta";

export const maxDuration = 60; // segundos — ajuste se a Vercel permitir mais no seu plano

/**
 * Sincroniza as últimas 7 dias de todas as contas de anúncio cadastradas.
 * Protegido por CRON_SECRET: só aceita chamadas que mandem esse segredo
 * no header Authorization (a Vercel Cron já faz isso automaticamente
 * quando CRON_SECRET está configurado nas env vars do projeto).
 */
export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  // fecha por padrão: sem CRON_SECRET configurado, ninguém chama
  if (!process.env.CRON_SECRET || authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  try {
    const result = await syncAllMetaAccounts();
    return NextResponse.json(result);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
