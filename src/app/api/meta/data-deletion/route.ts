import { NextRequest, NextResponse } from "next/server";
import { createHash } from "crypto";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { parseSignedRequest, siteUrl } from "@/lib/metaConnect";

/**
 * Pedido de exclusão de dados vindo da Meta: apaga a conexão (tokens,
 * páginas) da pessoa e devolve o código de confirmação exigido.
 */
export async function POST(req: NextRequest) {
  const form = await req.formData().catch(() => null);
  const data = parseSignedRequest((form?.get("signed_request") as string) || null);
  if (!data?.user_id) return new NextResponse("invalid", { status: 400 });
  await supabaseAdmin().from("meta_connections").delete().eq("fb_user_id", data.user_id);
  const code = createHash("sha256").update(`del:${data.user_id}`).digest("hex").slice(0, 16);
  return NextResponse.json({ url: `${siteUrl()}/api/meta/data-deletion?code=${code}`, confirmation_code: code });
}

/** Página de status que a Meta mostra para quem pediu a exclusão. */
export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code") || "";
  return new NextResponse(
    `TrueLead® — pedido de exclusão de dados\n\nCódigo: ${code.replace(/[^a-f0-9]/g, "")}\nSituação: concluído. A conexão com a Meta e os tokens de acesso foram apagados.\n`,
    { headers: { "content-type": "text/plain; charset=utf-8" } },
  );
}
