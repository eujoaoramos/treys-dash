import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { AuthFlow } from "@/components/tl/AuthFlow";
import { getAuthSettings } from "@/lib/clerkSettings";

export const metadata: Metadata = {
  title: "Entrar · TrueLead®",
  description: "Acesse o TrueLead® ou crie sua conta.",
};

export default async function PortalLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ modo?: string }>;
}) {
  // Quem já tem sessão aberta neste navegador vai direto pro portal
  // (lá ele vê o painel, o onboarding ou o "pedido em análise").
  const { userId } = await auth();
  if (userId) redirect("/portal");

  const [{ modo }, settings] = await Promise.all([searchParams, getAuthSettings()]);
  return <AuthFlow initialMode={modo === "criar" ? "signup" : "login"} settings={settings} />;
}
