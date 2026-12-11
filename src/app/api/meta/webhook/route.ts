import { NextRequest, NextResponse, after } from "next/server";
import { createHmac, timingSafeEqual } from "crypto";
import { ingestMetaLead } from "@/lib/metaConnect";

/** Verificação do webhook pela Meta (feita uma vez, no painel do app). */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const expected = process.env.META_WEBHOOK_VERIFY_TOKEN;
  if (expected && sp.get("hub.mode") === "subscribe" && sp.get("hub.verify_token") === expected) {
    return new NextResponse(sp.get("hub.challenge") || "", { status: 200, headers: { "content-type": "text/plain" } });
  }
  return new NextResponse("forbidden", { status: 403 });
}

/** Novos leads de formulário (campo "leadgen" do objeto Page). */
export async function POST(req: NextRequest) {
  const raw = await req.text();
  const sig = req.headers.get("x-hub-signature-256") || "";
  const secret = process.env.META_APP_SECRET;
  if (!secret) return new NextResponse("not configured", { status: 503 });
  const expect = "sha256=" + createHmac("sha256", secret).update(raw).digest("hex");
  if (sig.length !== expect.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(expect))) {
    return new NextResponse("invalid signature", { status: 401 });
  }

  let body: any;
  try {
    body = JSON.parse(raw);
  } catch {
    return new NextResponse("bad json", { status: 400 });
  }

  const jobs: { pageId: string; leadgenId: string }[] = [];
  if (body.object === "page") {
    for (const entry of body.entry || []) {
      for (const ch of entry.changes || []) {
        if (ch.field === "leadgen" && ch.value?.leadgen_id) jobs.push({ pageId: String(ch.value.page_id || entry.id), leadgenId: String(ch.value.leadgen_id) });
      }
    }
  }

  // responde rápido pra Meta; grava os leads logo em seguida
  after(async () => {
    for (const j of jobs) {
      try {
        await ingestMetaLead(j.pageId, j.leadgenId);
      } catch (e: any) {
        console.error("[meta webhook] lead", j.leadgenId, e?.message);
      }
    }
  });
  return NextResponse.json({ ok: true, received: jobs.length });
}
