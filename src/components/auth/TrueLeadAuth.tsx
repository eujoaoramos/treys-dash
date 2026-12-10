"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useSignIn, useSignUp } from "@clerk/nextjs";
import {
  Field,
  PasswordField,
  PrimaryButton,
  SmokeAuthShell,
  useRise,
} from "@/components/ui/smoke-login";
import { CompanyFields, emptyCompany, type CompanyData } from "./CompanyFields";
import { clerkErrorCode, clerkErrorMessage } from "./clerkErrors";
import { submitAccessRequest } from "@/lib/accessRequests";
import { isValidCNPJ, isValidCPF, onlyDigits } from "@/lib/documents";

type Mode = "login" | "login-code" | "signup" | "signup-code";

/**
 * Entrar / criar conta do portal TrueLead®.
 * - Entrar: e-mail + senha (Clerk). Aparelho novo pede código por e-mail.
 * - Criar conta: dados PF/PJ + e-mail e senha → código no e-mail → a conta é
 *   criada e o pedido de acesso fica "em análise" até a agência aprovar.
 */
export function TrueLeadAuth({ initialMode = "login" }: { initialMode?: "login" | "signup" }) {
  const [mode, setMode] = useState<Mode>(initialMode);

  return (
    <SmokeAuthShell>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={mode.startsWith("login") ? "login" : "signup"}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.25 }}
        >
          {mode.startsWith("login") ? (
            <LoginForm
              codeStep={mode === "login-code"}
              onCodeStep={() => setMode("login-code")}
              onSwitch={() => setMode("signup")}
            />
          ) : (
            <SignupForm
              codeStep={mode === "signup-code"}
              onCodeStep={() => setMode("signup-code")}
              onBack={() => setMode("signup")}
              onSwitch={() => setMode("login")}
            />
          )}
        </motion.div>
      </AnimatePresence>
    </SmokeAuthShell>
  );
}

function Heading({ title, subtitle }: { title: string; subtitle: string }) {
  const rise = useRise();
  return (
    <>
      <motion.h1 {...rise(2)} className="text-[34px] font-semibold leading-none tracking-[-0.045em]">
        {title}
      </motion.h1>
      <motion.p {...rise(3)} className="mt-3 text-[15px] text-[var(--muted)]">
        {subtitle}
      </motion.p>
    </>
  );
}

function ErrorText({ children }: { children: string | null }) {
  if (!children) return null;
  return (
    <p role="alert" className="rounded-[12px] border border-red-400/30 bg-red-400/10 px-3 py-2 text-[13px] text-red-300 [--tw-text-opacity:1]">
      {children}
    </p>
  );
}

function SwitchLine({ text, action, onClick }: { text: string; action: string; onClick: () => void }) {
  const rise = useRise();
  return (
    <motion.p {...rise(12)} className="mt-9 text-center text-[13px] text-[var(--muted)]">
      {text}{" "}
      <button type="button" onClick={onClick} className="font-medium text-[var(--ink)] underline-offset-4 hover:underline">
        {action}
      </button>
    </motion.p>
  );
}

/* ---------------------------------------------------------------------------
 * Entrar
 * ------------------------------------------------------------------------- */

function LoginForm({
  codeStep,
  onCodeStep,
  onSwitch,
}: {
  codeStep: boolean;
  onCodeStep: () => void;
  onSwitch: () => void;
}) {
  const router = useRouter();
  const rise = useRise();
  // API atual do Clerk (não a legada): os métodos devolvem { error } em vez de lançar.
  const { signIn, fetchStatus } = useSignIn();
  const isLoaded = !!signIn;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const goToPortal = () => {
    router.push("/portal");
    router.refresh();
  };

  async function finish() {
    const { error: finalizeError } = await signIn.finalize();
    if (finalizeError) return setError(clerkErrorMessage(finalizeError));
    goToPortal();
  }

  async function handlePassword(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!isLoaded || busy) return;
    const data = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    try {
      const { error: pwError } = await signIn.password({
        emailAddress: String(data.get("email")).trim(),
        password: String(data.get("password")),
      });
      if (pwError) {
        if (clerkErrorCode(pwError) === "session_exists") return goToPortal();
        return setError(clerkErrorMessage(pwError));
      }
      if (signIn.status === "complete") return await finish();
      if (signIn.status === "needs_client_trust" || signIn.status === "needs_second_factor") {
        // Aparelho novo: o Clerk pede um código enviado por e-mail.
        const hasEmail = signIn.supportedSecondFactors.some((f) => f.strategy === "email_code");
        if (!hasEmail) return setError("Esse login precisa de verificação extra que não está disponível aqui.");
        const { error: sendError } = await signIn.mfa.sendEmailCode();
        if (sendError) return setError(clerkErrorMessage(sendError));
        onCodeStep();
        return;
      }
      setError(`Não foi possível entrar (status: ${signIn.status}).`);
    } finally {
      setBusy(false);
    }
  }

  async function handleCode(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!isLoaded || busy) return;
    const code = onlyDigits(String(new FormData(e.currentTarget).get("code")));
    setBusy(true);
    setError(null);
    try {
      const { error: codeError } = await signIn.mfa.verifyEmailCode({ code });
      if (codeError) return setError(clerkErrorMessage(codeError));
      if (signIn.status === "complete") return await finish();
      setError(`Não foi possível entrar (status: ${signIn.status}).`);
    } finally {
      setBusy(false);
    }
  }

  if (codeStep) {
    return (
      <>
        <Heading title="Confirme que é você" subtitle="Esse aparelho é novo. Enviamos um código de 6 dígitos pro seu e-mail." />
        <form onSubmit={handleCode} className="mt-9 space-y-4">
          <motion.div {...rise(4)}>
            <Field
              label="Código de verificação"
              id="code"
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              maxLength={6}
              placeholder="000000"
              className="tracking-[0.4em]"
              autoFocus
            />
          </motion.div>
          <ErrorText>{error}</ErrorText>
          <motion.div {...rise(5)} className="pt-2">
            <PrimaryButton busy={busy} disabled={busy || !isLoaded || fetchStatus === "fetching"}>
              Confirmar
            </PrimaryButton>
          </motion.div>
        </form>
      </>
    );
  }

  return (
    <>
      <Heading title="Bem-vindo de volta" subtitle="Entre pra acompanhar campanhas, leads e vendas." />
      <form onSubmit={handlePassword} className="mt-9 space-y-4">
        <motion.div {...rise(4)}>
          <Field label="E-mail" id="email" name="email" type="email" required autoComplete="email" placeholder="voce@empresa.com" />
        </motion.div>
        <motion.div {...rise(5)}>
          <PasswordField id="password" name="password" autoComplete="current-password" />
        </motion.div>
        <ErrorText>{error}</ErrorText>
        <motion.div {...rise(6)} className="pt-2">
          <PrimaryButton busy={busy} disabled={busy || !isLoaded || fetchStatus === "fetching"}>
            Entrar
          </PrimaryButton>
        </motion.div>
      </form>
      <SwitchLine text="Ainda não tem acesso?" action="Criar conta" onClick={onSwitch} />
    </>
  );
}

/* ---------------------------------------------------------------------------
 * Criar conta
 * ------------------------------------------------------------------------- */

function SignupForm({
  codeStep,
  onCodeStep,
  onBack,
  onSwitch,
}: {
  codeStep: boolean;
  onCodeStep: () => void;
  onBack: () => void;
  onSwitch: () => void;
}) {
  const router = useRouter();
  const rise = useRise();
  // API atual do Clerk: é a que suporta a proteção anti-robô no cadastro
  // ("protect_check"); a API legada deixa o cadastro travado nesse passo.
  const { signUp, fetchStatus } = useSignUp();
  const isLoaded = !!signUp;
  const [company, setCompany] = useState<CompanyData>(emptyCompany);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  function validateCompany() {
    const doc = onlyDigits(company.document);
    if (company.personType === "pj" && !isValidCNPJ(doc)) return "CNPJ inválido. Confira os números.";
    if (company.personType === "pf" && !isValidCPF(doc)) return "CPF inválido. Confira os números.";
    if (onlyDigits(company.phone).length < 10) return "Informe um WhatsApp com DDD.";
    return null;
  }

  async function handleDetails(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!isLoaded || busy) return;
    const data = new FormData(e.currentTarget);
    const password = String(data.get("password"));
    const invalid = validateCompany();
    if (invalid) return setError(invalid);
    if (password !== String(data.get("confirm"))) return setError("As senhas não conferem.");

    setBusy(true);
    setError(null);
    try {
      const { error: pwError } = await signUp.password({
        emailAddress: email.trim(),
        password,
        unsafeMetadata: { personType: company.personType, source: "portal-signup" },
      });
      if (pwError) return setError(clerkErrorMessage(pwError));
      if (signUp.missingFields.includes("protect_check")) {
        return setError("Não foi possível concluir a verificação anti-robô. Recarregue a página e tente de novo.");
      }
      const { error: sendError } = await signUp.verifications.sendEmailCode();
      if (sendError) return setError(clerkErrorMessage(sendError));
      onCodeStep();
    } finally {
      setBusy(false);
    }
  }

  async function handleCode(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!isLoaded || busy) return;
    const code = onlyDigits(String(new FormData(e.currentTarget).get("code")));
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      const { error: codeError } = await signUp.verifications.verifyEmailCode({ code });
      if (codeError) return setError(clerkErrorMessage(codeError));
      if (signUp.status !== "complete") {
        const missing = signUp.missingFields.join(", ");
        return setError(
          missing
            ? `A conta ainda pede: ${missing}. Fale com a agência.`
            : `Não foi possível concluir (status: ${signUp.status}).`,
        );
      }
      const { error: finalizeError } = await signUp.finalize();
      if (finalizeError) return setError(clerkErrorMessage(finalizeError));
      try {
        await submitAccessRequest(company);
      } catch {
        // Se o pedido não for gravado agora, o portal pede os dados de novo
        // na primeira entrada — a conta já existe, então seguimos.
      }
      router.push("/portal");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function resendCode() {
    if (!isLoaded || busy) return;
    setError(null);
    const { error: sendError } = await signUp.verifications.sendEmailCode();
    if (sendError) setError(clerkErrorMessage(sendError));
    else setInfo("Código reenviado.");
  }

  if (codeStep) {
    return (
      <>
        <Heading title="Confirme seu e-mail" subtitle={`Enviamos um código de 6 dígitos pra ${email}.`} />
        <form onSubmit={handleCode} className="mt-9 space-y-4">
          <motion.div {...rise(4)}>
            <Field
              label="Código de verificação"
              id="code"
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              maxLength={6}
              placeholder="000000"
              className="tracking-[0.4em]"
              autoFocus
            />
          </motion.div>
          <ErrorText>{error}</ErrorText>
          {info && <p className="text-[13px] text-[var(--accent)]">{info}</p>}
          <motion.div {...rise(5)} className="pt-2">
            <PrimaryButton busy={busy} disabled={busy || !isLoaded || fetchStatus === "fetching"}>
              Criar minha conta
            </PrimaryButton>
          </motion.div>
          <motion.div {...rise(6)} className="flex items-center justify-between text-[13px] text-[var(--muted)]">
            <button type="button" onClick={onBack} className="hover:text-[var(--ink)]">
              ← Corrigir dados
            </button>
            <button type="button" onClick={resendCode} className="hover:text-[var(--ink)]">
              Reenviar código
            </button>
          </motion.div>
        </form>
      </>
    );
  }

  return (
    <>
      <Heading
        title="Criar conta"
        subtitle="Conte um pouco sobre sua empresa. Seu acesso é liberado depois que a nossa equipe aprovar."
      />
      <form onSubmit={handleDetails} className="mt-9 space-y-4" noValidate={false}>
        <CompanyFields value={company} onChange={setCompany} startIndex={4} />
        <motion.div {...rise(10)}>
          <Field
            label="E-mail"
            id="signup-email"
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="voce@empresa.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </motion.div>
        <motion.div {...rise(11)} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <PasswordField id="signup-password" name="password" autoComplete="new-password" minLength={8} hint="Use uma senha longa — uma frase funciona bem." />
          <PasswordField id="signup-confirm" name="confirm" label="Repita a senha" autoComplete="new-password" minLength={8} />
        </motion.div>
        <ErrorText>{error}</ErrorText>
        <motion.div {...rise(12)} className="pt-2">
          <PrimaryButton busy={busy} disabled={busy || !isLoaded || fetchStatus === "fetching"}>
            Continuar
          </PrimaryButton>
        </motion.div>
      </form>
      <SwitchLine text="Já tem acesso?" action="Entrar" onClick={onSwitch} />
    </>
  );
}
