"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSignIn } from "@clerk/nextjs/legacy";
import { isClerkAPIResponseError } from "@clerk/nextjs/errors";
import { OpalOrb } from "@/components/portal/OpalOrb";

export default function PortalLoginPage() {
  const router = useRouter();
  const { isLoaded, signIn, setActive } = useSignIn();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  // Clerk's Device Trust: quando o login é de um aparelho novo, ele pede um
  // código de verificação por e-mail antes de liberar a sessão, mesmo com a
  // senha correta. Quando isso acontece, trocamos o formulário pelo de código.
  const [needsCode, setNeedsCode] = useState(false);

  async function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isLoaded) return;
    setLoading(true);
    setError(null);

    try {
      const result = await signIn.create({
        identifier: email,
        password,
      });

      if (result.status === "complete") {
        await setActive({ session: result.createdSessionId });
        router.push("/portal");
        router.refresh();
      } else if (result.status === "needs_client_trust") {
        const factor = (result.supportedSecondFactors || []).find(
          (f: any) => f.strategy === "email_code"
        ) as any;
        if (!factor) {
          setError(
            "Esse login precisa de verificação por e-mail, mas não achei um e-mail configurado pra isso."
          );
          return;
        }
        await signIn.prepareSecondFactor({
          strategy: "email_code",
          emailAddressId: factor.emailAddressId,
        });
        setNeedsCode(true);
      } else {
        setError(`Status inesperado: ${result.status}`);
      }
    } catch (err) {
      if (isClerkAPIResponseError(err)) {
        const first = err.errors?.[0];
        if (first?.code === "session_exists") {
          router.push("/portal");
          router.refresh();
          return;
        }
        setError(
          `${first?.code ?? "erro"}: ${first?.longMessage || first?.message || "falha desconhecida"}`
        );
      } else {
        setError(`Erro inesperado: ${err instanceof Error ? err.message : String(err)}`);
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleCodeSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isLoaded) return;
    setLoading(true);
    setError(null);

    try {
      const result = await signIn.attemptSecondFactor({
        strategy: "email_code",
        code,
      });

      if (result.status === "complete") {
        await setActive({ session: result.createdSessionId });
        router.push("/portal");
        router.refresh();
      } else {
        setError(`Status inesperado: ${result.status}`);
      }
    } catch (err) {
      if (isClerkAPIResponseError(err)) {
        const first = err.errors?.[0];
        if (first?.code === "session_exists") {
          // já tinha uma tentativa anterior que completou o login — a sessão
          // já existe, então só falta ir pro portal.
          router.push("/portal");
          router.refresh();
          return;
        }
        setError(
          `${first?.code ?? "erro"}: ${first?.longMessage || first?.message || "falha desconhecida"}`
        );
      } else {
        setError(`Erro inesperado: ${err instanceof Error ? err.message : String(err)}`);
      }
    } finally {
      setLoading(false);
    }
  }

  const inputCls =
    "h-12 w-full rounded-2xl border border-p-line bg-white/[0.04] px-4 text-[15px] text-p-fg placeholder:text-p-subtle outline-none transition focus:border-p-line-strong focus:bg-white/[0.07]";

  return (
    <main className="portal-theme relative min-h-[100dvh] overflow-hidden">
      {/* feixe de luz vindo de cima, atrás da peça */}
      <div className="pointer-events-none absolute left-1/2 top-[-20%] h-[70vh] w-[60vw] -translate-x-1/2 bg-[radial-gradient(ellipse_at_top,rgba(203,213,225,0.16),transparent_65%)] lg:left-1/4" />

      <div className="relative mx-auto grid min-h-[100dvh] max-w-6xl grid-cols-1 content-center gap-2 lg:grid-cols-2 lg:items-center">
        {/* Peça 3D + chamada */}
        <section className="flex flex-col items-center px-6 pt-[max(env(safe-area-inset-top),16px)] lg:items-start lg:px-12 lg:pt-0">
          <OpalOrb className="h-[30vh] max-h-[260px] w-full max-w-[260px] lg:h-[420px] lg:max-h-none lg:max-w-[420px]" />
          <div className="mt-2 text-center lg:mt-6 lg:text-left">
            <h1 className="animate-[fade-up_.7s_ease-out_.15s_both] text-[28px] font-semibold leading-tight tracking-tight lg:text-5xl">
              Seus resultados,
              <br />
              <span className="text-iris">em tempo real.</span>
            </h1>
            <p className="mt-3 hidden animate-[fade-up_.7s_ease-out_.3s_both] text-p-muted lg:block lg:max-w-sm">
              Campanhas, leads e vendas num só lugar — do clique ao fechamento.
            </p>
          </div>
        </section>

        {/* Formulário */}
        <section className="flex items-start justify-center px-5 pb-[max(env(safe-area-inset-bottom),24px)] pt-4 lg:px-12 lg:pt-0">
          {!needsCode ? (
            <form
              onSubmit={handlePasswordSubmit}
              className="glass w-full max-w-sm animate-[fade-up_.7s_ease-out_.45s_both] space-y-3 rounded-[28px] p-6 lg:p-8"
            >
              <div className="mb-3 flex items-center gap-2.5">
                <div className="brand-mark h-7 w-7" />
                <span className="font-semibold text-p-fg">Portal do cliente</span>
              </div>
              <input
                type="email"
                placeholder="E-mail"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputCls}
                required
              />
              <input
                type="password"
                placeholder="Senha"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputCls}
                required
              />
              {error && <p className="text-sm text-red-300">{error}</p>}
              <button
                type="submit"
                disabled={loading || !isLoaded}
                className="btn-glow mt-2 h-12 w-full rounded-full bg-p-fg text-[15px] font-medium text-p-bg transition active:scale-[0.99] disabled:opacity-50"
              >
                {loading ? "Entrando..." : "Entrar"}
              </button>
            </form>
          ) : (
            <form
              onSubmit={handleCodeSubmit}
              className="glass w-full max-w-sm animate-[fade-up_.5s_ease-out_both] space-y-3 rounded-[28px] p-6 lg:p-8"
            >
              <div className="mb-3 flex items-center gap-2.5">
                <div className="brand-mark h-7 w-7" />
                <span className="font-semibold text-p-fg">Confirme que é você</span>
              </div>
              <p className="text-sm text-p-muted">
                Esse é um aparelho novo, então enviamos um código de verificação pro seu e-mail.
                Digite o código abaixo pra confirmar o login.
              </p>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="Código recebido por e-mail"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className={`${inputCls} tracking-[0.3em]`}
                required
              />
              {error && <p className="text-sm text-red-300">{error}</p>}
              <button
                type="submit"
                disabled={loading || !isLoaded}
                className="btn-glow mt-2 h-12 w-full rounded-full bg-p-fg text-[15px] font-medium text-p-bg transition active:scale-[0.99] disabled:opacity-50"
              >
                {loading ? "Verificando..." : "Confirmar código"}
              </button>
            </form>
          )}
        </section>
      </div>
    </main>
  );
}
