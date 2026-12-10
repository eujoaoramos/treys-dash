"use server";

import { auth, currentUser } from "@clerk/nextjs/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { isValidCNPJ, isValidCPF, onlyDigits } from "@/lib/documents";

export type AccessRequestInput = {
  personType: "pf" | "pj";
  name: string;
  phone: string;
  document: string;
  companyName: string;
  tradeName?: string;
  segment?: string;
};

/**
 * Registra a solicitação de acesso de quem acabou de criar conta. O usuário
 * vem da sessão do Clerk (nunca do formulário), então ninguém consegue abrir
 * pedido em nome de outra pessoa. Fica "pending" até a agência aprovar.
 */
export async function submitAccessRequest(input: AccessRequestInput) {
  const { userId } = await auth();
  if (!userId) throw new Error("Sua sessão expirou. Entre de novo pra concluir o cadastro.");
  const user = await currentUser();
  const email = user?.primaryEmailAddress?.emailAddress || user?.emailAddresses?.[0]?.emailAddress;
  if (!email) throw new Error("Não encontrei o e-mail da sua conta.");

  const personType = input.personType === "pj" ? "pj" : "pf";
  const document = onlyDigits(input.document);
  const name = input.name.trim();
  const companyName = input.companyName.trim();
  const phone = onlyDigits(input.phone);

  if (!name) throw new Error("Informe seu nome.");
  if (!companyName) throw new Error(personType === "pj" ? "Informe a razão social." : "Informe o nome do seu negócio.");
  if (phone.length < 10) throw new Error("Informe um WhatsApp com DDD.");
  if (personType === "pj" ? !isValidCNPJ(document) : !isValidCPF(document)) {
    throw new Error(personType === "pj" ? "CNPJ inválido." : "CPF inválido.");
  }

  const db = supabaseAdmin();
  const { error } = await db.from("access_requests").upsert(
    {
      user_id: userId,
      email,
      name,
      phone,
      person_type: personType,
      document,
      company_name: companyName,
      trade_name: input.tradeName?.trim() || null,
      segment: input.segment?.trim() || null,
      status: "pending",
    },
    // se já existe pedido (ex.: já aprovado/recusado), não mexe nele
    { onConflict: "user_id", ignoreDuplicates: true },
  );
  if (error) throw new Error(error.message);
}
