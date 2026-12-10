import Link from "next/link";
import type { ReactNode } from "react";

/** Layout das páginas legais (Termos, Privacidade) no visual do portal. */
export function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <main className="portal-theme min-h-[100dvh] px-5 pb-24 pt-[max(env(safe-area-inset-top),24px)]">
      <div className="mx-auto max-w-[720px]">
        <Link href="/portal/login" className="inline-flex items-center gap-2 text-[15px] font-semibold">
          <span className="brand-mark size-6" /> TrueLead®
        </Link>
        <h1 className="mt-12 text-[36px] font-semibold leading-tight tracking-[-0.03em] md:text-[44px]">{title}</h1>
        <p className="mt-2 text-[14px] text-white/45">Atualizado em {updated}</p>
        <p className="mt-6 rounded-[14px] bg-amber-400/10 px-4 py-3 text-[14px] text-amber-200 shadow-[inset_0_0_0_1px_rgba(251,191,36,0.2)]">
          Versão preliminar. Este texto é um modelo e precisa ser revisado por assessoria jurídica antes de valer
          para clientes. Os campos entre colchetes devem ser preenchidos.
        </p>
        <article className="legal mt-10 space-y-8 text-[16px] leading-[1.7] text-white/75">{children}</article>
        <p className="mt-16 text-[14px] text-white/40">
          <Link href="/termos" className="hover:text-white">Termos de Uso</Link>
          <span className="mx-2">·</span>
          <Link href="/privacidade" className="hover:text-white">Política de Privacidade</Link>
        </p>
      </div>
    </main>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 text-[20px] font-semibold tracking-[-0.01em] text-white">{title}</h2>
      <div className="space-y-3">{children}</div>
    </section>
  );
}
