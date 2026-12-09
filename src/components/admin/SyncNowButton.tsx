"use client";

import { useState, useTransition } from "react";
import { syncNow } from "@/app/admin/actions";

export function SyncNowButton({ clientId }: { clientId: string }) {
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  function handleClick() {
    setMessage(null);
    startTransition(async () => {
      try {
        const result = await syncNow(clientId);
        const entries = Object.entries(result.results);
        if (entries.length === 0) {
          setMessage("Nenhuma conta de anúncio cadastrada pra esse cliente.");
        } else {
          const summary = entries.map(([acc, status]) => `${acc}: ${status}`).join(" · ");
          setMessage(summary);
        }
      } catch (e: any) {
        setMessage(`Erro: ${e.message}`);
      }
    });
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleClick}
        disabled={isPending}
        className="rounded-md bg-accent px-4 py-2 text-sm disabled:opacity-50"
      >
        {isPending ? "Sincronizando..." : "Sincronizar agora"}
      </button>
      {message && <p className="kpi-label text-xs break-words">{message}</p>}
    </div>
  );
}
