"use client";

import { useState, useTransition } from "react";
import { createClientLogin, removeClientLogin } from "@/app/admin/actions";

type ExistingLogin = { id: string; email: string | null };

export function ClientLoginPanel({
  clientId,
  logins,
  portalUrl,
}: {
  clientId: string;
  logins: ExistingLogin[];
  portalUrl: string;
}) {
  const [isPending, startTransition] = useTransition();
  const [email, setEmail] = useState("");
  const [created, setCreated] = useState<{ email: string; tempPassword: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setCreated(null);
    const formData = new FormData();
    formData.set("email", email);
    startTransition(async () => {
      try {
        const result = await createClientLogin(clientId, formData);
        setCreated(result);
        setEmail("");
      } catch (err: any) {
        setError(err.message);
      }
    });
  }

  return (
    <div className="space-y-3">
      <p className="kpi-label text-xs">
        Login próprio do cliente pra acessar o dashboard em {portalUrl} (além do link direto com
        token acima).
      </p>

      {logins.map((l) => {
        const remove = removeClientLogin.bind(null, l.id, clientId);
        return (
          <div
            key={l.id}
            className="flex items-center justify-between text-sm border-t border-border pt-2"
          >
            <span>{l.email}</span>
            <form action={remove}>
              <button className="text-red-400 text-sm underline">Remover</button>
            </form>
          </div>
        );
      })}

      <form onSubmit={handleSubmit} className="flex gap-2 pt-2">
        <input
          type="email"
          required
          placeholder="email@cliente.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="flex-1 rounded-md bg-bg border border-border px-3 py-2 text-sm"
        />
        <button
          type="submit"
          disabled={isPending}
          className="rounded-md bg-accent px-4 text-sm disabled:opacity-50"
        >
          {isPending ? "Criando..." : "Criar login"}
        </button>
      </form>

      {error && <p className="text-sm text-red-400">{error}</p>}

      {created && (
        <div className="rounded-md border border-accent/40 bg-accent/10 p-3 text-xs space-y-1">
          <p className="font-medium">Login criado — copie agora, a senha não aparece de novo:</p>
          <p>E-mail: {created.email}</p>
          <p>Senha temporária: {created.tempPassword}</p>
          <p className="kpi-label">Repasse pro cliente entrar em {portalUrl}.</p>
        </div>
      )}
    </div>
  );
}
