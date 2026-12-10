"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { ChevronLeft } from "lucide-react";
import PortalFieldCollection from "@/components/ui/portal-field";

/** true a partir de 1024px (lg). Começa como `null` até medir no navegador. */
function useIsDesktop() {
  const [desktop, setDesktop] = useState<boolean | null>(null);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const update = () => setDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return desktop;
}

/**
 * Moldura das telas de acesso — responsiva:
 * - celular/tablet: o anel de luz (Portal Field) ocupa o fundo da tela
 *   inteira, atrás do formulário centralizado;
 * - desktop: o anel fica no painel da esquerda e o formulário, centralizado,
 *   à direita.
 * Só um Portal Field é montado por vez (o do tamanho de tela atual).
 */
export function AuthShell({
  children,
  onBack,
  backLabel = "Voltar",
  wide,
}: {
  children: ReactNode;
  onBack?: () => void;
  backLabel?: string;
  wide?: boolean;
  compactOrb?: boolean;
}) {
  const desktop = useIsDesktop();

  const back = onBack ? (
    <button
      type="button"
      onClick={onBack}
      className="inline-flex h-9 items-center gap-1 rounded-full border border-white/[0.10] bg-black/30 pl-2.5 pr-3.5 text-[14px] text-white/85 backdrop-blur-md transition hover:bg-white/[0.08] hover:text-white"
    >
      <ChevronLeft className="size-4" /> {backLabel}
    </button>
  ) : null;

  const content = (
    <div className={wide ? "w-full max-w-[440px]" : "w-full max-w-[360px]"}>{children}</div>
  );

  return (
    <main className="portal-theme relative min-h-[100dvh] bg-[#0A0A0A] lg:grid lg:grid-cols-[1.05fr_1fr] lg:gap-3 lg:p-3">
      {/* ---------- celular/tablet: anel no fundo da tela inteira ---------- */}
      {desktop === false && (
        <div className="pointer-events-none fixed inset-0 z-0" aria-hidden>
          <PortalFieldCollection className="absolute inset-0" length={0.42} size={0.9} speed={0.7} />
          {/* escurece onde fica o texto, pra leitura */}
          <div className="absolute inset-0 bg-[radial-gradient(70%_45%_at_50%_55%,rgba(10,10,10,0.55),transparent_75%)]" />
          <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[#0A0A0A] to-transparent" />
        </div>
      )}

      {/* ---------- desktop: painel da esquerda ---------- */}
      <section className="relative hidden overflow-hidden rounded-[28px] border border-white/[0.06] bg-[#0A0A0A] lg:sticky lg:top-3 lg:block lg:h-[calc(100dvh-24px)]">
        {desktop && <PortalFieldCollection className="absolute inset-0" length={0.55} size={0.8} speed={0.8} />}
        <Link href="/" className="absolute left-8 top-8 flex items-center gap-2">
          <span className="brand-mark size-5" />
          <span className="text-[16px] font-semibold tracking-[-0.02em]">TrueLead®</span>
        </Link>
      </section>

      {/* ---------- formulário (centralizado) ---------- */}
      <section className="auth-bg-soft relative z-10 flex min-h-[100dvh] flex-col lg:min-h-0 lg:rounded-[28px]">
        <div className="flex h-16 items-center px-4 pt-[env(safe-area-inset-top)] lg:h-20 lg:px-6">
          {back}
          <Link href="/" className="mx-auto flex items-center gap-2 lg:hidden">
            <span className="brand-mark size-4" />
            <span className="text-[15px] font-semibold tracking-[-0.02em]">TrueLead®</span>
          </Link>
          {back && <span className="w-[88px] lg:hidden" />}
        </div>
        <div className="flex flex-1 flex-col items-center justify-center px-5 py-6">{content}</div>
        <LegalFooter />
      </section>
    </main>
  );
}

export function LegalFooter() {
  return (
    <footer className="px-5 pb-[max(env(safe-area-inset-bottom),20px)] text-center text-[12px] leading-relaxed text-white/40">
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
    </footer>
  );
}

export function ScreenTitle({ title, subtitle }: { title: string; subtitle?: ReactNode }) {
  return (
    <header className="mb-8 text-center">
      <h1 className="animate-[fade-up_.4s_ease-out_both] text-[26px] font-medium leading-tight tracking-[-0.02em] md:text-[28px]">{title}</h1>
      {subtitle && (
        <p className="mx-auto mt-2 max-w-[320px] animate-[fade-up_.4s_ease-out_.05s_both] text-[15px] leading-relaxed text-white/55">{subtitle}</p>
      )}
    </header>
  );
}
