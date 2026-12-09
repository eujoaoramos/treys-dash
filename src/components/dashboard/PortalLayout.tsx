import Link from "next/link";
import type { Client } from "@/types";
import { PortalLogoutButton } from "./PortalLogoutButton";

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
    <div className="min-h-screen bg-[#f6f6f8] text-[#18181b] flex">
      <aside className="w-60 shrink-0 border-r border-[#e4e4e7] bg-white px-4 py-6 hidden md:flex md:flex-col gap-1">
        <div className="flex items-center gap-2 px-2 pb-6">
          <div className="h-8 w-8 rounded-lg bg-[#7f77dd]" />
          <span className="font-semibold truncate">{client.name}</span>
        </div>
        {navItems.map((item) => (
          <Link
            key={item.key}
            href={item.href}
            className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm ${
              item.active ? "bg-[#f1f0fb] text-[#564fc2] font-medium" : "text-[#52525b] hover:bg-[#f6f6f8]"
            }`}
          >
            {item.label}
            {item.badge && (
              <span className="text-[10px] uppercase tracking-wide text-[#a1a1aa]">{item.badge}</span>
            )}
          </Link>
        ))}
        {showLogout && <PortalLogoutButton />}
      </aside>
      <main className="flex-1 px-6 py-8 md:px-10 md:py-10">
        <div className="max-w-6xl mx-auto">
          <p className="text-xs uppercase tracking-wide text-[#a1a1aa] mb-1">{dateLabel}</p>
          <h1 className="text-3xl font-semibold mb-8">
            {greeting}
            {firstName ? `, ${firstName}` : ""}.
          </h1>
          {children}
        </div>
      </main>
    </div>
  );
}
