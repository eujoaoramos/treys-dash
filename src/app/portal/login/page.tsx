import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { TrueLeadAuth } from "@/components/auth/TrueLeadAuth";

const inter = Inter({ subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: "Entrar · TrueLead®",
  description: "Acesse o portal TrueLead® ou peça seu acesso.",
};

export default async function PortalLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ modo?: string }>;
}) {
  const { modo } = await searchParams;
  return (
    <div className={inter.className}>
      <TrueLeadAuth initialMode={modo === "criar" ? "signup" : "login"} />
    </div>
  );
}
