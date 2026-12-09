import Link from "next/link";
import type { Client } from "@/types";
import { PortalLogoutButton } from "./PortalLogoutButton";
import { NavIcon } from "./NavIcon";

export type NavItem = {
  key: string;
  label: string;
  href: string;
  active: boolean;
  badge?: string;
};

function greetingForHour(hour: number) {
  if (hour < 12) return "Bom dia";
  if (hour < 18) return "Boa tarde";
  return "Boa noite";
}

/** Nome curto pra barra de baixo do celular, onde o espaço é pouco. */
const SHORT_LABEL: Record<string, string> = { configuracoes: "Ajustes" };

/**
 * Layout do dashboard do cliente, pensado mobile-first:
 * - celular (< 768px): cabeçalho fixo em cima + barra de navegação fixa embaixo
 * - tablet (768–1023px): barra lateral fina, só com ícones
 * - desktop (≥ 1024px): barra lateral completa
 */
export function PortalLayout({
  client,
  navItems,
  firstName,
  showLogout,
  children,
}: {
  client: Client;
  navItems: NavItem[];
  firstName?: string;
  showLogout?: boolean;
  children: React.ReactNode;
}) {
  const now = new Date();
  const greeting = greetingForHour(now.getHours());
  const dateLabel = now.toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
  });

  return (
    <div className="portal-theme min-h-screen md:flex">
      {/* Cabeçalho — só no celular */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-p-line bg-p-bg/60 px-4 backdrop-blur-xl md:hidden">
        <div className="flex min-w-0 items-center gap-2">
          <div className="h-7 w-7 shrink-0 brand-mark" />
          <span className="truncate font-semibold">{client.name}</span>
        </div>
        {showLogout && <PortalLogoutButton variant="header" />}
      </header>

      {/* Barra lateral fina (tablet) */}
      <aside className="sticky top-0 hidden h-screen w-[76px] shrink-0 flex-col items-center gap-2 border-r border-p-line bg-p-bg/40 py-5 backdrop-blur-xl md:flex lg:hidden">
        <div className="mb-4 h-9 w-9 brand-mark" title={client.name} />
        {navItems.map((item) => (
          <Link
            key={item.key}
            href={item.href}
            title={item.badge ? `${item.label} (${item.badge})` : item.label}
            aria-label={item.label}
            aria-current={item.active ? "page" : undefined}
            className={`relative flex h-11 w-11 items-center justify-center rounded-xl transition ${
              item.active ? "bg-white/10 text-p-fg shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]" : "text-p-muted hover:bg-white/5"
            }`}
          >
            <NavIcon name={item.key} />
            {item.badge && <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-p-line-strong" />}
          </Link>
        ))}
        {showLogout && <PortalLogoutButton variant="rail" />}
      </aside>

      {/* Barra lateral completa (desktop) */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col gap-1 border-r border-p-line bg-p-bg/40 px-4 py-6 backdrop-blur-xl lg:flex">
        <div className="flex items-center gap-2 px-2 pb-6">
          <div className="h-8 w-8 shrink-0 brand-mark" />
          <span className="truncate font-semibold">{client.name}</span>
        </div>
        {navItems.map((item) => (
          <Link
            key={item.key}
            href={item.href}
            aria-current={item.active ? "page" : undefined}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
              item.active ? "bg-white/10 font-medium text-p-fg shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]" : "text-p-fg2 hover:bg-white/5"
            }`}
          >
            <NavIcon name={item.key} className="h-[18px] w-[18px]" />
            <span className="flex-1">{item.label}</span>
            {item.badge && (
              <span className="text-[10px] uppercase tracking-wide text-p-subtle">{item.badge}</span>
            )}
          </Link>
        ))}
        {showLogout && <PortalLogoutButton />}
      </aside>

      <main className="min-w-0 flex-1 px-4 pb-[calc(env(safe-area-inset-bottom)+104px)] pt-5 md:px-8 md:py-10 lg:px-10">
        <div className="mx-auto max-w-6xl">
          <p className="mb-1 text-xs uppercase tracking-wide text-p-subtle">{dateLabel}</p>
          <h1 className="mb-5 text-3xl font-semibold tracking-tight md:mb-8 md:text-4xl animate-[fade-up_.6s_ease-out_both]">
            {greeting}
            {firstName ? `, ${firstName}` : ""}.
          </h1>
          {children}
        </div>
      </main>

      {/* Barra de navegação de baixo — só no celular: pílula de vidro flutuante */}
      <nav
        aria-label="Navegação principal"
        className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+10px)] z-30 md:hidden"
      >
        <div
          className="glass mx-auto grid max-w-md gap-1 rounded-full p-1.5"
          style={{ gridTemplateColumns: `repeat(${navItems.length}, 1fr)` }}
        >
          {navItems.map((item) => (
            <Link
              key={item.key}
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              className={`flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-full text-[11px] transition ${
                item.active
                  ? "bg-white/10 font-medium text-p-fg shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]"
                  : "text-p-subtle"
              }`}
            >
              <NavIcon name={item.key} className="h-[22px] w-[22px]" />
              <span className="flex items-center gap-1">
                {SHORT_LABEL[item.key] || item.label}
                {item.badge && <span className="h-1 w-1 rounded-full bg-p-line-strong" />}
              </span>
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
