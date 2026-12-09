"use client";

import { useRouter } from "next/navigation";
import { useClerk } from "@clerk/nextjs";
import { NavIcon } from "./NavIcon";

export function PortalLogoutButton({
  variant = "sidebar",
}: {
  /** sidebar = menu lateral completo · rail = só ícone · header = cabeçalho do celular */
  variant?: "sidebar" | "rail" | "header";
}) {
  const router = useRouter();
  const { signOut } = useClerk();

  async function handleLogout() {
    await signOut();
    router.push("/portal/login");
    router.refresh();
  }

  if (variant === "header") {
    return (
      <button
        onClick={handleLogout}
        aria-label="Sair"
        className="flex h-11 w-11 items-center justify-center rounded-xl text-p-muted active:bg-white/10"
      >
        <NavIcon name="sair" />
      </button>
    );
  }

  if (variant === "rail") {
    return (
      <button
        onClick={handleLogout}
        aria-label="Sair"
        title="Sair"
        className="mt-auto flex h-11 w-11 items-center justify-center rounded-xl text-p-subtle hover:bg-white/5 hover:text-p-fg2"
      >
        <NavIcon name="sair" />
      </button>
    );
  }

  return (
    <button
      onClick={handleLogout}
      className="mt-auto flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-p-subtle hover:bg-white/5 hover:text-p-fg2"
    >
      <NavIcon name="sair" className="h-[18px] w-[18px]" />
      Sair
    </button>
  );
}
