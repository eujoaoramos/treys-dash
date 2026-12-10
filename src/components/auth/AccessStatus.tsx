"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { useClerk } from "@clerk/nextjs";
import { Clock3, LogOut, ShieldX } from "lucide-react";
import { PrimaryButton, SmokeAuthShell, useRise } from "@/components/ui/smoke-login";
import { CompanyFields, emptyCompany, type CompanyData } from "./CompanyFields";
import { submitAccessRequest } from "@/lib/accessRequests";
import { isValidCNPJ, isValidCPF, onlyDigits } from "@/lib/documents";

type Status = "pending" | "rejected" | "missing";

/**
 * O que aparece pra quem entrou mas ainda não tem acesso liberado:
 * - pending: cadastro em análise
 * - rejected: cadastro não aprovado
 * - missing: conta sem pedido (ex.: o pedido não foi gravado) → completa os dados
 */
export function AccessStatus({
  status,
  email,
  companyName,
  note,
}: {
  status: Status;
  email?: string;
  companyName?: string;
  note?: string | null;
}) {
  return (
    <SmokeAuthShell>
      {status === "missing" ? (
        <CompleteSignup email={email} />
      ) : (
        <StatusMessage status={status} email={email} companyName={companyName} note={note} />
      )}
    </SmokeAuthShell>
  );
}

function LogoutLink() {
  const { signOut } = useClerk();
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={async () => {
        await signOut();
        router.push("/portal/login");
        router.refresh();
      }}
      className="inline-flex items-center gap-1.5 text-[13px] text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
    >
      <LogOut className="size-[14px]" /> Sair e usar outra conta
    </button>
  );
}

function StatusMessage({
  status,
  email,
  companyName,
  note,
}: {
  status: "pending" | "rejected";
  email?: string;
  companyName?: string;
  note?: string | null;
}) {
  const rise = useRise();
  const router = useRouter();
  const pending = status === "pending";
  const Icon = pending ? Clock3 : ShieldX;

  return (
    <>
      <motion.div
        {...rise(2)}
        className="mb-6 grid size-12 place-items-center rounded-[14px] border border-[var(--line)] bg-[var(--field)]"
      >
        <Icon className={pending ? "size-[22px] text-[var(--accent)]" : "size-[22px] text-red-300"} />
      </motion.div>
      <motion.h1 {...rise(3)} className="text-[34px] font-semibold leading-none tracking-[-0.045em]">
        {pending ? "Cadastro em análise" : "Cadastro não aprovado"}
      </motion.h1>
      <motion.p {...rise(4)} className="mt-3 text-[15px] text-[var(--muted)]">
        {pending
          ? `Recebemos o pedido${companyName ? ` de ${companyName}` : ""}. Assim que nossa equipe aprovar, seu painel é liberado nesse mesmo login.`
          : "Seu pedido de acesso não foi aprovado. Se achar que é um engano, fale com a gente."}
      </motion.p>
      {!pending && note && (
        <motion.p {...rise(5)} className="mt-4 rounded-[14px] border border-[var(--line)] bg-[var(--field)] px-4 py-3 text-[14px]">
          {note}
        </motion.p>
      )}
      {email && (
        <motion.p {...rise(5)} className="mt-6 text-[13px] text-[var(--muted)]">
          Conta: <span className="text-[var(--ink)]">{email}</span>
        </motion.p>
      )}
      {pending && (
        <motion.div {...rise(6)} className="mt-8">
          <PrimaryButton type="button" onClick={() => router.refresh()}>
            Verificar de novo
          </PrimaryButton>
        </motion.div>
      )}
      <motion.div {...rise(7)} className="mt-8 text-center">
        <LogoutLink />
      </motion.div>
    </>
  );
}

function CompleteSignup({ email }: { email?: string }) {
  const rise = useRise();
  const router = useRouter();
  const [company, setCompany] = useState<CompanyData>(emptyCompany);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const doc = onlyDigits(company.document);
    if (company.personType === "pj" ? !isValidCNPJ(doc) : !isValidCPF(doc)) {
      return setError(company.personType === "pj" ? "CNPJ inválido. Confira os números." : "CPF inválido. Confira os números.");
    }
    setBusy(true);
    setError(null);
    try {
      await submitAccessRequest(company);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível enviar. Tente de novo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <motion.h1 {...rise(2)} className="text-[34px] font-semibold leading-none tracking-[-0.045em]">
        Complete seu cadastro
      </motion.h1>
      <motion.p {...rise(3)} className="mt-3 text-[15px] text-[var(--muted)]">
        {email ? `Você entrou como ${email}. ` : ""}Falta contar sobre sua empresa pra pedirmos seu acesso.
      </motion.p>
      <form onSubmit={handleSubmit} className="mt-9 space-y-4">
        <CompanyFields value={company} onChange={setCompany} startIndex={4} />
        {error && (
          <p role="alert" className="rounded-[12px] border border-red-400/30 bg-red-400/10 px-3 py-2 text-[13px] text-red-300">
            {error}
          </p>
        )}
        <motion.div {...rise(10)} className="pt-2">
          <PrimaryButton busy={busy} disabled={busy}>
            Enviar pedido de acesso
          </PrimaryButton>
        </motion.div>
      </form>
      <motion.div {...rise(11)} className="mt-8 text-center">
        <LogoutLink />
      </motion.div>
    </>
  );
}
