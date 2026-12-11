import { NextRequest, NextResponse } from "next/server";
import { assertClientAccess } from "@/lib/clientGuard";
import { GRAPH_VERSION, META_REDIRECT_PATH, META_SCOPES, metaConfigured, safeReturn, signState } from "@/lib/metaConnect";

/** Abre o diálogo de login da Meta para o cliente conectar a própria conta. */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const clientId = sp.get("client") || "";
  const back = safeReturn(sp.get("return"));
  const fail = (msg: string) => NextResponse.redirect(new URL(`${back}${back.includes("?") ? "&" : "?"}meta_error=${encodeURIComponent(msg)}`, req.nextUrl.origin));

  if (!metaConfigured()) return fail("A integração com a Meta ainda não foi ativada.");
  try {
    await assertClientAccess({ clientId, token: sp.get("token") || undefined });
  } catch {
    return fail("Acesso negado.");
  }

  const { state, nonce } = signState({ c: clientId, r: "" });
  const url = new URL(`https://www.facebook.com/${GRAPH_VERSION}/dialog/oauth`);
  url.searchParams.set("client_id", process.env.META_APP_ID!);
  // volta para o mesmo domínio em que a pessoa está (cookies e sessão ficam lá)
  url.searchParams.set("redirect_uri", req.nextUrl.origin + META_REDIRECT_PATH);
  url.searchParams.set("state", state);
  url.searchParams.set("response_type", "code");
  if (process.env.META_LOGIN_CONFIG_ID) {
    url.searchParams.set("config_id", process.env.META_LOGIN_CONFIG_ID);
    url.searchParams.set("override_default_response_type", "true");
  } else {
    url.searchParams.set("scope", META_SCOPES.join(","));
  }

  const res = NextResponse.redirect(url);
  // o callback só aceita o state se vier do mesmo navegador
  res.cookies.set("tl_meta_nonce", nonce, { httpOnly: true, secure: true, sameSite: "lax", maxAge: 600, path: "/api/meta" });
  // o caminho de volta (que pode ter o token do link) fica só no cookie, nunca vai para a Meta
  res.cookies.set("tl_meta_return", back, { httpOnly: true, secure: true, sameSite: "lax", maxAge: 600, path: "/api/meta" });
  return res;
}
