"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Tamanhos padrão dos controles do portal (ver docs/design-system.md):
 * - md: 44px de altura, 20px de lado — ações principais de cada tela
 * - sm: 36px de altura, 16px de lado — ações secundárias, filtros
 * Tudo em pílula. Use estas classes em vez de inventar paddings novos.
 */
export const btn = {
  primary:
    "inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-white px-5 text-[14px] font-semibold text-black transition active:scale-[0.98] disabled:opacity-50",
  secondary:
    "inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.05] px-5 text-[14px] font-medium text-p-fg transition hover:bg-white/[0.09] active:scale-[0.98] disabled:opacity-50",
  smPrimary:
    "inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full bg-white px-4 text-[13px] font-semibold text-black transition active:scale-[0.98] disabled:opacity-50",
  smSecondary:
    "inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.04] px-4 text-[13px] font-medium text-p-fg2 transition hover:bg-white/[0.08] active:scale-[0.98] disabled:opacity-50",
  icon: "grid size-11 shrink-0 place-items-center rounded-full text-p-muted transition hover:bg-white/[0.06] hover:text-p-fg",
  /** botão redondo com ícone (ex.: "+" no celular) */
  iconPrimary: "grid size-11 shrink-0 place-items-center rounded-full bg-white text-black transition active:scale-[0.96]",
};

/** Cabeçalho das seções: texto à esquerda, ações à direita, alinhados na mesma linha. */
export function SectionBar({ children, actions, className }: { children?: ReactNode; actions?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex min-w-0 items-center gap-3", className)}>
      <div className="min-w-0 flex-1">{children}</div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
}

/** Painel que sobe de baixo no celular e vira janela no computador. */
export function Sheet({ title, onClose, children, footer }: { title: string; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative flex max-h-[90dvh] w-full max-w-[480px] animate-[sheet-up_.22s_ease-out] flex-col rounded-t-[28px] border border-white/[0.08] bg-[#0E0E0E] md:rounded-[28px]">
        <div className="mx-auto mt-2.5 h-1 w-9 rounded-full bg-white/15 md:hidden" />
        <div className="flex items-center px-5 pb-2 pt-3">
          <h2 className="flex-1 text-[17px] font-semibold">{title}</h2>
          <button onClick={onClose} aria-label="Fechar" className={btn.icon}>
            <X className="size-5" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4">{children}</div>
        {footer && <div className="border-t border-white/[0.06] px-5 pb-[max(env(safe-area-inset-bottom),16px)] pt-4">{footer}</div>}
      </div>
    </div>
  );
}
