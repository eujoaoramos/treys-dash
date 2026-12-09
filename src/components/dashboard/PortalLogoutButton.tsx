"use client";

import { useRouter } from "next/navigation";
import { useClerk } from "@clerk/nextjs";

export function PortalLogoutButton() {
  const router = useRouter();
  const { signOut } = useClerk();

  async function handleLogout() {
    await signOut();
    router.push("/portal/login");
    router.refresh();
  }

  return (
    <button
      onClick={handleLogout}
      className="mt-auto flex items-center rounded-lg px-3 py-2 text-sm text-[#a1a1aa] hover:text-[#52525b]"
    >
      Sair
    </button>
  );
}
