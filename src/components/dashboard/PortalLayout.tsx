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
    <div className="min-h-screen bg-[#f6f6f8] text-[#18181b] md:flex">
      {/* Cabeçalho — só no celular */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#e4e4e7] bg-white/85 px-4 backdrop-blur-md md:hidden">
        <div className="flex min-w-0 items-center gap-2">
          <div className="h-7 w-7 shrink-0 rounded-lg bg-[#7f77dd]" />
          <span className="truncate font-semibold">{client.name}</span>
        </div>
        {showLogout && <PortalLogoutButton variant="header" />}
      </header>

      {/* Barra lateral fina (tablet) */}
      <aside className="sticky top-0 hidden h-screen w-[76px] shrink-0 flex-col items-center gap-2 border-r border-[#e4e4e7] bg-white py-5 md:flex lg:hidden">
        <div className="mb-4 h-9 w-9 rounded-xl bg-[#7f77dd]" title={client.name} />
        {navItems.map((item) => (
          <Link
            key={item.key}
            href={item.href}
            title={item.badge ? `${item.label} (${item.badge})` : item.label}
            aria-label={item.label}
            aria-current={item.active ? "page" : undefined}
            className={`relative flex h-11 w-11 items-center justify-center rounded-xl transition ${
              item.active ? "bg-[#f1f0fb] text-[#564fc2]" : "text-[#71717a] hover:bg-[#f6f6f8]"
            }`}
          >
            <NavIcon name={item.key} />
            {item.badge && <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#d4d4d8]" />}
          </Link>
        ))}
        {showLogout && <PortalLogoutButton variant="rail" />}
      </aside>

      {/* Barra lateral completa (desktop) */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col gap-1 border-r border-[#e4e4e7] bg-white px-4 py-6 lg:flex">
        <div className="flex items-center gap-2 px-2 pb-6">
          <div className="h-8 w-8 shrink-0 rounded-lg bg-[#7f77dd]" />
          <span className="truncate font-semibold">{client.name}</span>
        </div>
        {navItems.map((item) => (
          <Link
            key={item.key}
            href={item.href}
            aria-current={item.active ? "page" : undefined}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
              item.active ? "bg-[#f1f0fb] font-medium text-[#564fc2]" : "text-[#52525b] hover:bg-[#f6f6f8]"
            }`}
          >
            <NavIcon name={item.key} className="h-[18px] w-[18px]" />
            <span className="flex-1">{item.label}</span>
            {item.badge && (
              <span className="text-[10px] uppercase tracking-wide text-[#a1a1aa]">{item.badge}</span>
            )}
          </Link>
        ))}
        {showLogout && <PortalLogoutButton />}
      </aside>

      <main className="min-w-0 flex-1 px-4 pb-[calc(env(safe-area-inset-bottom)+96px)] pt-5 md:px-8 md:py-10 lg:px-10">
        <div className="mx-auto max-w-6xl">
          <p className="mb-1 text-xs uppercase tracking-wide text-[#a1a1aa]">{dateLabel}</p>
          <h1 className="mb-5 text-2xl font-semibold md:mb-8 md:text-3xl">
            {greeting}
            {firstName ? `, ${firstName}` : ""}.
          </h1>
          {children}
        </div>
      </main>

      {/* Barra de navegação de baixo — só no celular */}
      <nav
        aria-label="Navegação principal"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[#e4e4e7] bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
      >
        <div className="mx-auto grid max-w-md" style={{ gridTemplateColumns: `repeat(${navItems.length}, 1fr)` }}>
          {navItems.map((item) => (
            <Link
              key={item.key}
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              className={`relative flex min-h-[60px] flex-col items-center justify-center gap-1 text-[11px] transition ${
                item.active ? "font-medium text-[#564fc2]" : "text-[#71717a]"
              }`}
            >
              {item.active && <span className="absolute top-0 h-0.5 w-8 rounded-full bg-[#7f77dd]" />}
              <NavIcon name={item.key} className="h-[22px] w-[22px]" />
              <span className="flex items-center gap-1">
                {SHORT_LABEL[item.key] || item.label}
                {item.badge && <span className="h-1 w-1 rounded-full bg-[#d4d4d8]" />}
              </span>
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
