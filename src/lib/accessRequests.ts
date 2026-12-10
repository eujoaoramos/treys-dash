"use server";

import { auth, currentUser } from "@clerk/nextjs/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { onlyDigits } from "@/lib/documents";

export type OnboardingInput = {
  name: string;
  role: string;
  phone: string;
  companyName: string;
  companySize: string;
  segment: string;
  goals: string[];
  currentCrm: string;
  acceptedTerms: boolean;
  marketingOptIn: boolean;
};

/**
 * Registra o pedido de acesso no fim do onboarding. O usuário vem da sessão do
 * Clerk (nunca do formulário). Fica "pending" até a agência aprovar.
 */
export async function submitOnboarding(input: OnboardingInput) {
  const { userId } = await auth();
  if (!userId) throw new Error("Sua sessão expirou. Entre de novo pra concluir.");
  const user = await currentUser();
  const email = user?.primaryEmailAddress?.emailAddress || user?.emailAddresses?.[0]?.emailAddress;
  if (!email) throw new Error("Não encontrei o e-mail da sua conta.");

  const name = input.name.trim();
  const companyName = input.companyName.trim();
  const phone = onlyDigits(input.phone);
  if (!name) throw new Error("Informe seu nome.");
  if (!companyName) throw new Error("Informe o nome da empresa.");
  if (phone.length < 10) throw new Error("Informe um WhatsApp com DDD.");
  if (!input.acceptedTerms) throw new Error("Pra continuar, aceite os Termos de Uso e a Política de Privacidade.");

  const usedGoogle = !!user?.externalAccounts?.some((a) => String(a.provider).includes("google"));

  const db = supabaseAdmin();
  const { error } = await db.from("access_requests").upsert(
    {
      user_id: userId,
      email,
      name,
      phone,
      company_name: companyName,
      segment: input.segment || null,
      role: input.role || null,
      company_size: input.companySize || null,
      goals: input.goals?.length ? input.goals : null,
      current_crm: input.currentCrm || null,
      auth_method: usedGoogle ? "google" : "email",
      accepted_terms_at: new Date().toISOString(),
      marketing_opt_in: !!input.marketingOptIn,
      status: "pending",
    },
    // se já existe pedido (aprovado/recusado), não mexe nele
    { onConflict: "user_id", ignoreDuplicates: true },
  );
  if (error) throw new Error(error.message);
}
