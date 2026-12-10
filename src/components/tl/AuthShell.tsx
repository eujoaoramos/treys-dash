"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { LockKeyhole } from "lucide-react";
import PortalFieldCollection from "@/components/ui/portal-field";

/**
 * Moldura das telas de acesso (Clean Dark):
 * - desktop: painel à esquerda com o Portal Field (arco de luz neutro),
 *   marca e slogan; formulário à direita, alinhado à esquerda.
 * - celular: o painel vira um "cartão de capa" baixo no topo.
 */
export function AuthShell({ children }: { children: ReactNode; compactOrb?: boolean }) {
  return (
    <main className="portal-theme min-h-[100dvh]">
      <div className="mx-auto grid min-h-[100dvh] max-w-[1440px] grid-cols-1 gap-3 p-3 lg:grid-cols-[1.1fr_1fr]">
        {/* Capa */}
        <section className="relative h-[220px] overflow-hidden rounded-[24px] border border-white/[0.08] bg-[#0A0A0A] lg:sticky lg:top-3 lg:h-[calc(100dvh-24px)] lg:rounded-[28px]">
          <PortalFieldCollection className="absolute inset-0" speed={0.8} length={0.55} size={0.8} />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/80 to-transparent" />
          <Link href="/" className="absolute left-5 top-5 flex items-center gap-2 lg:left-8 lg:top-8">
            <span className="brand-mark size-5" />
            <span className="text-[16px] font-semibold tracking-[-0.02em]">TrueLead®</span>
          </Link>
          <div className="absolute inset-x-5 bottom-5 lg:inset-x-8 lg:bottom-8">
            <p className="text-[22px] font-semibold leading-tight tracking-[-0.03em] lg:text-[40px] lg:leading-[1.05]">
              Do clique ao fechamento.
            </p>
            <p className="mt-2 hidden max-w-sm text-[15px] leading-relaxed text-white/55 lg:block">
              Campanhas, leads, kanban e agenda da sua empresa num só lugar — sem complicação.
            </p>
          </div>
        </section>

        {/* Formulário */}
        <section className="flex flex-col px-2 pb-[max(env(safe-area-inset-bottom),16px)] pt-6 sm:px-6 lg:justify-center lg:px-16 lg:py-12">
          <div className="mx-auto w-full max-w-[400px] flex-1 lg:flex-none">{children}</div>
          <LegalFooter />
        </section>
      </div>
    </main>
  );
}

export function LegalFooter() {
  return (
    <footer className="mx-auto mt-10 w-full max-w-[400px] space-y-2 text-[12px] leading-relaxed text-white/40">
      <p className="inline-flex items-center gap-1.5">
        <LockKeyhole className="size-3.5" />
        Conexão criptografada · login verificado por e-mail
      </p>
      <p>
        <Link href="/termos" className="hover:text-white/80">
          Termos de Uso
        </Link>
        <span className="mx-2">·</span>
        <Link href="/privacidade" className="hover:text-white/80">
          Privacidade
        </Link>
        <span className="mx-2">·</span>
        <a href="mailto:contato@truelead.com.br" className="hover:text-white/80">
          Ajuda
        </a>
      </p>
    </footer>
  );
}

export function ScreenTitle({ title, subtitle }: { title: string; subtitle?: ReactNode }) {
  return (
    <header className="mb-8">
      <h1 className="animate-[fade-up_.4s_ease-out_both] text-[28px] font-semibold leading-[1.15] tracking-[-0.03em] lg:text-[32px]">
        {title}
      </h1>
      {subtitle && (
        <p className="mt-2 animate-[fade-up_.4s_ease-out_.05s_both] text-[15px] leading-relaxed text-white/55">
          {subtitle}
        </p>
      )}
    </header>
  );
}
