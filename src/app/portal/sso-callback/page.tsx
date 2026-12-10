"use client";

import { useRouter } from "next/navigation";
import { HandleSSOCallback } from "@clerk/nextjs";
import { LoaderCircle } from "lucide-react";

/** Volta do login com Google: o Clerk conclui a sessão e manda pro portal. */
export default function SSOCallbackPage() {
  const router = useRouter();
  const goTo = (url: string) => (url.startsWith("http") ? window.location.assign(url) : router.push(url));
  return (
    <main className="portal-theme flex min-h-[100dvh] flex-col items-center justify-center gap-4 text-white/60">
      <LoaderCircle className="size-6 animate-spin" />
      <p className="text-[15px]">Entrando…</p>
      <HandleSSOCallback
        navigateToApp={({ decorateUrl }) => goTo(decorateUrl("/portal"))}
        navigateToSignIn={() => goTo("/portal/login")}
        navigateToSignUp={() => goTo("/portal/login?modo=criar")}
      />
    </main>
  );
}
