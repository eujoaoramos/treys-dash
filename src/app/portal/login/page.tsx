import type { Metadata } from "next";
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
  const [{ modo }, settings] = await Promise.all([searchParams, getAuthSettings()]);
  return <AuthFlow initialMode={modo === "criar" ? "signup" : "login"} settings={settings} />;
}
