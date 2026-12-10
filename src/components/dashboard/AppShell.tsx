"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { ChevronRight, Menu, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { NavIcon } from "./NavIcon";
import { cn } from "@/lib/utils";

export type NavItem = {
  key: string;
  label: string;
  short?: string;
  href: string;
  active: boolean;
  soon?: boolean;
  primary?: boolean;
  hidden?: boolean;
  group?: string;
};

export type ShellUser = { name: string; email?: string; profileHref: string } | null;

const initials = (n: string) =>
  n
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase() || "?";

/**
 * Moldura do portal (Clean Dark):
 * - celular: cabeçalho com menu hambúrguer + avatar, barra de baixo com 5 atalhos
 * - tablet: barra de ícones
 * - desktop: barra lateral com grupos, recolhível pelo botão de menu
 */
export function AppShell({
  clientName,
  navItems,
  user,
  greeting,
  dateLabel,
  pendingToday,
  agendaHref,
  signOut,
  children,
}: {
  clientName: string;
  navItems: NavItem[];
  user: ShellUser;
  greeting: string;
  dateLabel: string;
  pendingToday?: number;
  agendaHref: string;
  /** botão de sair (só no portal com login; precisa do ClerkProvider) */
  signOut?: ReactNode;
  children: ReactNode;
}) {
  const [drawer, setDrawer] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem("tl-sidebar") === "collapsed");
    } catch {}
  }, []);
  const toggleCollapsed = () => {
    setCollapsed((c) => {
      try {
        localStorage.setItem("tl-sidebar", c ? "open" : "collapsed");
      } catch {}
      return !c;
    });
  };

  const visible = navItems.filter((i) => !i.hidden);
  const groups = Array.from(new Set(visible.map((i) => i.group || "Principal")));
  const primary = visible.filter((i) => i.primary).slice(0, 5);

  return (
    <div className="portal-theme min-h-[100dvh] md:flex">
      {/* ---------- cabeçalho (celular) ---------- */}
      <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-white/[0.06] bg-[#0A0A0A]/85 px-2 backdrop-blur-xl md:hidden">
        <button onClick={() => setDrawer(true)} aria-label="Abrir menu" className="grid size-11 place-items-center rounded-full text-p-fg active:bg-white/[0.08]">
          <Menu className="size-[22px]" />
        </button>
        <span className="min-w-0 flex-1 truncate text-center text-[16px] font-semibold">{clientName}</span>
        {user ? (
          <Link href={user.profileHref} aria-label="Perfil" className="grid size-11 place-items-center">
            <span className="grid size-8 place-items-center rounded-full bg-white text-[12px] font-semibold text-black">{initials(user.name)}</span>
          </Link>
        ) : (
          <span className="size-11" />
        )}
      </header>

      {/* ---------- barra lateral (tablet: ícones; desktop: completa ou recolhida) ---------- */}
      <aside
        className={cn(
          "sticky top-0 hidden h-[100dvh] shrink-0 flex-col border-r border-white/[0.06] bg-[#0A0A0A] md:flex",
          collapsed ? "w-[76px]" : "w-[76px] lg:w-[248px]",
        )}
      >
        <div className={cn("flex h-16 items-center gap-2 px-4", collapsed ? "justify-center" : "justify-center lg:justify-between")}>
          <div className={cn("min-w-0 items-center gap-2.5", collapsed ? "hidden" : "hidden lg:flex")}>
            <span className="brand-mark size-7 shrink-0" />
            <div className="min-w-0">
              <div className="text-[11px] text-p-subtle">TrueLead®</div>
              <div className="truncate text-[14px] font-semibold leading-tight">{clientName}</div>
            </div>
          </div>
          <button
            onClick={toggleCollapsed}
            aria-label={collapsed ? "Expandir menu" : "Recolher menu"}
            title={collapsed ? "Expandir menu" : "Recolher menu"}
            className="hidden size-9 place-items-center rounded-full text-p-muted hover:bg-white/[0.06] hover:text-p-fg lg:grid"
          >
            {collapsed ? <PanelLeftOpen className="size-[18px]" /> : <PanelLeftClose className="size-[18px]" />}
          </button>
          <span className={cn("brand-mark size-7", collapsed ? "hidden" : "lg:hidden")} />
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-2" aria-label="Seções">
          {groups.map((g) => (
            <div key={g} className="space-y-0.5">
              <p className={cn("px-3 pb-1 text-[11px] font-medium uppercase tracking-[0.06em] text-p-subtle", collapsed ? "hidden" : "hidden lg:block")}>{g}</p>
              {visible
                .filter((i) => (i.group || "Principal") === g)
                .map((item) => (
                  <Link
                    key={item.key}
                    href={item.href}
                    title={item.soon ? `${item.label} (em breve)` : item.label}
                    aria-current={item.active ? "page" : undefined}
                    className={cn(
                      "relative flex h-10 items-center gap-3 rounded-full px-3 text-[14px] transition",
                      collapsed ? "justify-center" : "justify-center lg:justify-start",
                      item.active ? "bg-white text-black" : item.soon ? "text-p-subtle hover:bg-white/[0.05] hover:text-p-fg2" : "text-p-fg2 hover:bg-white/[0.06]",
                    )}
                  >
                    <NavIcon name={item.key} className="h-[18px] w-[18px] shrink-0" />
                    <span className={cn("flex-1 truncate", collapsed ? "hidden" : "hidden lg:block")}>{item.label}</span>
                  </Link>
                ))}
            </div>
          ))}
        </nav>

        {user && (
          <div className="border-t border-white/[0.06] p-3">
            <Link href={user.profileHref} className={cn("flex items-center gap-3 rounded-2xl p-2 transition hover:bg-white/[0.05]", collapsed ? "justify-center" : "justify-center lg:justify-start")}>
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white text-[12px] font-semibold text-black">{initials(user.name)}</span>
              <span className={cn("min-w-0 flex-1", collapsed ? "hidden" : "hidden lg:block")}>
                <span className="block truncate text-[14px] font-medium">{user.name}</span>
                <span className="block truncate text-[12px] text-p-subtle">{user.email}</span>
              </span>
            </Link>
          </div>
        )}
      </aside>

      {/* ---------- conteúdo ---------- */}
      <main className="min-w-0 flex-1 px-4 pb-[calc(env(safe-area-inset-bottom)+96px)] pt-6 md:px-8 md:pb-12 md:pt-10 lg:px-10">
        <div className="mx-auto min-w-0 max-w-6xl">
          <div className="mb-6 flex flex-wrap items-end gap-3 md:mb-8">
            <div className="min-w-0 flex-1">
              <p className="text-[13px] text-p-subtle first-letter:uppercase">{dateLabel}</p>
              <h1 className="mt-1 animate-[fade-up_.5s_ease-out_both] text-[28px] font-semibold tracking-[-0.03em] md:text-[34px]">{greeting}</h1>
            </div>
            {!!pendingToday && (
              <Link href={agendaHref} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.04] px-3.5 text-[13px] text-p-fg2 hover:bg-white/[0.08]">
                <span className="size-1.5 rounded-full bg-amber-400" />
                {pendingToday} tarefa(s) pra hoje
                <ChevronRight className="size-3.5" />
              </Link>
            )}
          </div>
          {children}
        </div>
      </main>

      {/* ---------- barra de baixo (celular) ---------- */}
      <nav aria-label="Atalhos" className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+10px)] z-30 md:hidden">
        <div className="mx-auto grid max-w-md gap-1 rounded-full border border-white/[0.08] bg-[#141414]/95 p-1.5 backdrop-blur-xl" style={{ gridTemplateColumns: `repeat(${primary.length}, 1fr)` }}>
          {primary.map((item) => (
            <Link
              key={item.key}
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              className={cn("flex min-h-[50px] flex-col items-center justify-center gap-0.5 rounded-full text-[11px] transition", item.active ? "bg-white font-medium text-black" : "text-p-muted")}
            >
              <NavIcon name={item.key} className="h-[20px] w-[20px]" />
              {item.short || item.label}
            </Link>
          ))}
        </div>
      </nav>

      {/* ---------- gaveta do menu hambúrguer ---------- */}
      {drawer && <Drawer clientName={clientName} items={visible} groups={groups} user={user} onClose={() => setDrawer(false)} signOut={signOut} />}
    </div>
  );
}

function Drawer({
  clientName,
  items,
  groups,
  user,
  onClose,
  signOut,
}: {
  clientName: string;
  items: NavItem[];
  groups: string[];
  user: ShellUser;
  onClose: () => void;
  signOut?: ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Menu">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="absolute inset-y-0 left-0 flex w-[86%] max-w-[340px] animate-[drawer-in_.22s_ease-out] flex-col border-r border-white/[0.08] bg-[#0E0E0E] pt-[env(safe-area-inset-top)]">
        <div className="flex h-14 items-center gap-2.5 px-4">
          <span className="brand-mark size-7" />
          <span className="min-w-0 flex-1">
            <span className="block text-[11px] text-p-subtle">TrueLead®</span>
            <span className="block truncate text-[15px] font-semibold leading-tight">{clientName}</span>
          </span>
          <button onClick={onClose} aria-label="Fechar menu" className="grid size-10 place-items-center rounded-full text-p-muted active:bg-white/[0.08]">
            <X className="size-5" />
          </button>
        </div>
        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-3">
          {groups.map((g) => (
            <div key={g} className="space-y-0.5">
              <p className="px-3 pb-1 text-[11px] font-medium uppercase tracking-[0.06em] text-p-subtle">{g}</p>
              {items
                .filter((i) => (i.group || "Principal") === g)
                .map((item) => (
                  <Link
                    key={item.key}
                    href={item.href}
                    onClick={onClose}
                    className={cn("flex h-12 items-center gap-3 rounded-full px-4 text-[16px] transition", item.active ? "bg-white text-black" : item.soon ? "text-p-subtle" : "text-p-fg2 active:bg-white/[0.06]")}
                  >
                    <NavIcon name={item.key} className="h-5 w-5" />
                    <span className="flex-1">{item.label}</span>
                  </Link>
                ))}
            </div>
          ))}
        </nav>
        {user && (
          <div className="space-y-1 border-t border-white/[0.06] p-3 pb-[max(env(safe-area-inset-bottom),12px)]">
            <Link href={user.profileHref} onClick={onClose} className="flex items-center gap-3 rounded-2xl p-2 active:bg-white/[0.06]">
              <span className="grid size-10 place-items-center rounded-full bg-white text-[13px] font-semibold text-black">{initials(user.name)}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-medium">{user.name}</span>
                <span className="block truncate text-[12px] text-p-subtle">Editar perfil</span>
              </span>
              <ChevronRight className="size-4 text-p-subtle" />
            </Link>
            {signOut}
          </div>
        )}
      </div>
    </div>
  );
}
