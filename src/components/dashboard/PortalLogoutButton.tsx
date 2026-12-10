"use client";

import { useRouter } from "next/navigation";
import { useClerk } from "@clerk/nextjs";
import { LogOut } from "lucide-react";

/** Sair (portal com login). Usado no menu hambúrguer do celular. */
export function PortalLogoutButton() {
  const router = useRouter();
  const { signOut } = useClerk();
  return (
    <button
      onClick={async () => {
        await signOut();
        router.push("/portal/login");
        router.refresh();
      }}
      className="flex h-11 w-full items-center gap-3 rounded-full px-4 text-[15px] text-red-300 active:bg-red-500/10"
    >
      <LogOut className="size-[18px]" /> Sair
    </button>
  );
}
