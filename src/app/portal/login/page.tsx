"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSignIn } from "@clerk/nextjs/legacy";
import { isClerkAPIResponseError } from "@clerk/nextjs/errors";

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

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f6f6f8]">
      {!needsCode ? (
        <form
          onSubmit={handlePasswordSubmit}
          className="w-full max-w-sm space-y-4 rounded-2xl border border-[#e4e4e7] bg-white p-8"
        >
          <div className="flex items-center gap-2 mb-2">
            <div className="h-8 w-8 rounded-lg bg-[#7f77dd]" />
            <span className="font-semibold text-[#18181b]">Portal do cliente</span>
          </div>
          <input
            type="email"
            placeholder="E-mail"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-[#e4e4e7] px-3 py-2 text-[#18181b]"
            required
          />
          <input
            type="password"
            placeholder="Senha"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-[#e4e4e7] px-3 py-2 text-[#18181b]"
            required
          />
          {error && <p className="text-sm text-red-500">{error}</p>}
          <button
            type="submit"
            disabled={loading || !isLoaded}
            className="w-full rounded-xl bg-[#18181b] py-2 font-medium text-white disabled:opacity-50"
          >
            {loading ? "Entrando..." : "Entrar"}
          </button>
        </form>
      ) : (
        <form
          onSubmit={handleCodeSubmit}
          className="w-full max-w-sm space-y-4 rounded-2xl border border-[#e4e4e7] bg-white p-8"
        >
          <div className="flex items-center gap-2 mb-2">
            <div className="h-8 w-8 rounded-lg bg-[#7f77dd]" />
            <span className="font-semibold text-[#18181b]">Portal do cliente</span>
          </div>
          <p className="text-sm text-[#52525b]">
            Esse é um aparelho novo, então o Clerk mandou um código de verificação pro seu
            e-mail. Digite o código abaixo pra confirmar o login.
          </p>
          <input
            type="text"
            inputMode="numeric"
            placeholder="Código recebido por e-mail"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="w-full rounded-xl border border-[#e4e4e7] px-3 py-2 text-[#18181b]"
            required
          />
          {error && <p className="text-sm text-red-500">{error}</p>}
          <button
            type="submit"
            disabled={loading || !isLoaded}
            className="w-full rounded-xl bg-[#18181b] py-2 font-medium text-white disabled:opacity-50"
          >
            {loading ? "Verificando..." : "Confirmar código"}
          </button>
        </form>
      )}
    </main>
  );
}
