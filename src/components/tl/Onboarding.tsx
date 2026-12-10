"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useClerk } from "@clerk/nextjs";
import { Check, ChevronLeft, Clock3, LogOut, ShieldX, Sparkles } from "lucide-react";
import { AuthShell, ScreenTitle } from "./AuthShell";
import { Alert, Button, ChoiceChips, Stepper, TextField } from "./ui";
import { submitOnboarding } from "@/lib/accessRequests";
import { formatPhone, onlyDigits } from "@/lib/documents";
import { cn } from "@/lib/utils";

const ROLES = [
  { value: "dono", label: "Dono(a) / sócio(a)" },
  { value: "diretor", label: "Diretor(a)" },
  { value: "marketing", label: "Marketing" },
  { value: "vendas", label: "Gestor(a) de vendas" },
  { value: "corretor", label: "Corretor(a) / vendedor(a)" },
  { value: "outro", label: "Outro" },
] as const;

const SIZES = [
  { value: "1", label: "Só eu" },
  { value: "2-5", label: "2–5" },
  { value: "6-20", label: "6–20" },
  { value: "21-50", label: "21–50" },
  { value: "51-200", label: "51–200" },
  { value: "200+", label: "200+" },
] as const;

const SEGMENTS = [
  { value: "Imobiliária", label: "Imobiliária", emoji: "🏢" },
  { value: "Construtora", label: "Construtora", emoji: "🏗️" },
  { value: "Saúde e estética", label: "Saúde e estética", emoji: "🩺" },
  { value: "Educação", label: "Educação", emoji: "🎓" },
  { value: "Varejo / e-commerce", label: "Varejo / e-commerce", emoji: "🛍️" },
  { value: "Serviços", label: "Serviços", emoji: "🧰" },
  { value: "Agência", label: "Agência", emoji: "📣" },
  { value: "Outro", label: "Outro", emoji: "✨" },
] as const;

const GOALS = [
  { value: "campanhas", label: "Acompanhar campanhas" },
  { value: "leads", label: "Organizar leads" },
  { value: "whatsapp", label: "Atender pelo WhatsApp" },
  { value: "funil", label: "Controlar o funil de vendas" },
  { value: "relatorios", label: "Relatórios para a equipe" },
  { value: "automacoes", label: "Automatizar follow-ups" },
] as const;

const CRMS = [
  { value: "nenhum", label: "Não uso" },
  { value: "planilha", label: "Planilha" },
  { value: "outro-crm", label: "Outro CRM" },
] as const;

const STEPS = ["Sobre você", "Sua empresa", "Seus objetivos"];

/**
 * Onboarding depois de criar a conta (e-mail ou Google): 3 etapas curtas,
 * uma ideia por tela, como no Pipedrive/Bitrix. No fim, o pedido de acesso
 * vai pra aprovação da agência.
 */
export function Onboarding({ defaultName, email }: { defaultName?: string; email?: string }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [data, setData] = useState({
    name: defaultName || "",
    role: "",
    phone: "",
    companyName: "",
    companySize: "",
    segment: "",
    goals: [] as string[],
    currentCrm: "",
    acceptedTerms: false,
    marketingOptIn: false,
  });
  const set = (patch: Partial<typeof data>) => setData((d) => ({ ...d, ...patch }));

  function validate(s: number) {
    if (s === 0) {
      if (!data.name.trim()) return "Como podemos te chamar?";
      if (onlyDigits(data.phone).length < 10) return "Informe seu WhatsApp com DDD.";
    }
    if (s === 1) {
      if (!data.companyName.trim()) return "Informe o nome da empresa.";
      if (!data.companySize) return "Escolha o tamanho da equipe.";
    }
    if (s === 2 && !data.acceptedTerms) return "Pra continuar, aceite os Termos de Uso e a Política de Privacidade.";
    return null;
  }

  async function next(e: FormEvent) {
    e.preventDefault();
    const invalid = validate(step);
    if (invalid) return setError(invalid);
    setError(null);
    if (step < STEPS.length - 1) return setStep(step + 1);
    setBusy(true);
    try {
      await submitOnboarding(data);
      setDone(true);
      setTimeout(() => router.refresh(), 1600);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível enviar. Tente de novo.");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <AuthShell>
        <div className="animate-[fade-up_.4s_ease-out_both]">
          <div className="mb-6 grid size-14 place-items-center rounded-full bg-white/[0.08]">
            <Sparkles className="size-6 text-white" />
          </div>
          <ScreenTitle title="Tudo pronto!" subtitle="Estamos criando seu acesso…" />
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      <form onSubmit={next} className="space-y-7">
        <Stepper steps={STEPS} current={step} />

        <div key={step} className="animate-[fade-up_.35s_ease-out_both] space-y-6">
          {step === 0 && (
            <>
              <ScreenTitle
                title="Sobre você"
                subtitle={email ? <>Você está criando sua conta como <span className="text-white">{email}</span>.</> : undefined}
              />
              <TextField
                id="name"
                label="Seu nome"
                autoComplete="name"
                autoFocus
                placeholder="Nome e sobrenome"
                value={data.name}
                onChange={(e) => set({ name: e.target.value })}
              />
              <div>
                <p className="mb-3 text-[13px] font-medium text-white/70">Qual é o seu cargo?</p>
                <ChoiceChips label="Cargo" options={ROLES} value={data.role} onChange={(v) => set({ role: v })} />
              </div>
              <TextField
                id="phone"
                label="WhatsApp"
                type="tel"
                inputMode="tel"
                autoComplete="tel-national"
                prefix="+55"
                placeholder="(47) 99999-0000"
                value={data.phone}
                onChange={(e) => set({ phone: formatPhone(e.target.value) })}
                hint="Usamos só pra falar com você sobre a sua conta."
              />
            </>
          )}

          {step === 1 && (
            <>
              <ScreenTitle title="Sua empresa" subtitle="Isso ajuda a preparar o painel do seu jeito." />
              <TextField
                id="company"
                label="Nome da empresa"
                autoComplete="organization"
                autoFocus
                placeholder="Ex.: Imobiliária Horizonte"
                value={data.companyName}
                onChange={(e) => set({ companyName: e.target.value })}
              />
              <div>
                <p className="mb-3 text-[13px] font-medium text-white/70">Quantas pessoas vão usar?</p>
                <ChoiceChips label="Tamanho da equipe" options={SIZES} value={data.companySize} onChange={(v) => set({ companySize: v })} />
              </div>
              <div>
                <p className="mb-3 text-[13px] font-medium text-white/70">Segmento</p>
                <ChoiceChips label="Segmento" options={SEGMENTS} value={data.segment} onChange={(v) => set({ segment: v })} />
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <ScreenTitle title="O que você quer resolver?" subtitle="Escolha quantos quiser." />
              <ChoiceChips label="Objetivos" multiple options={GOALS} value={data.goals as any} onChange={(v) => set({ goals: v })} />
              <div>
                <p className="mb-3 text-[13px] font-medium text-white/70">Você já usa algum CRM?</p>
                <ChoiceChips label="CRM atual" options={CRMS} value={data.currentCrm} onChange={(v) => set({ currentCrm: v })} />
              </div>
              <div className="space-y-3 rounded-[18px] bg-white/[0.04] p-4 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]">
                <Checkbox checked={data.acceptedTerms} onChange={(v) => set({ acceptedTerms: v })}>
                  Li e aceito os{" "}
                  <a href="/termos" target="_blank" className="underline underline-offset-2">
                    Termos de Uso
                  </a>{" "}
                  e a{" "}
                  <a href="/privacidade" target="_blank" className="underline underline-offset-2">
                    Política de Privacidade
                  </a>
                  .
                </Checkbox>
                <Checkbox checked={data.marketingOptIn} onChange={(v) => set({ marketingOptIn: v })}>
                  Quero receber novidades e dicas do TrueLead® (opcional).
                </Checkbox>
              </div>
            </>
          )}
        </div>

        {error && <Alert>{error}</Alert>}

        <div className="flex items-center gap-3">
          {step > 0 && (
            <Button
              type="button"
              variant="secondary"
              className="w-[52px] shrink-0 px-0"
              aria-label="Voltar"
              onClick={() => {
                setError(null);
                setStep(step - 1);
              }}
            >
              <ChevronLeft className="size-5" />
            </Button>
          )}
          <Button type="submit" variant={step === STEPS.length - 1 ? "iris" : "primary"} busy={busy}>
            {step === STEPS.length - 1 ? "Enviar pedido de acesso" : "Continuar"}
          </Button>
        </div>
        <SignOutLink />
      </form>
    </AuthShell>
  );
}

function Checkbox({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: React.ReactNode }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 text-[14px] leading-snug text-white/75">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span
        aria-hidden
        className={cn(
          "mt-0.5 grid size-5 shrink-0 place-items-center rounded-md transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-white/40",
          checked ? "bg-white text-black" : "bg-white/[0.06] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.2)]",
        )}
      >
        {checked && <Check className="size-3.5" strokeWidth={3} />}
      </span>
      <span>{children}</span>
    </label>
  );
}

export function SignOutLink() {
  const { signOut } = useClerk();
  const router = useRouter();
  return (
    <p>
      <button
        type="button"
        onClick={async () => {
          await signOut();
          router.push("/portal/login");
          router.refresh();
        }}
        className="inline-flex items-center gap-1.5 text-[13px] text-white/40 transition-colors hover:text-white/80"
      >
        <LogOut className="size-3.5" /> Sair e usar outra conta
      </button>
    </p>
  );
}

/** Pedido enviado: em análise ou recusado. */
export function AccessPending({
  status,
  email,
  companyName,
  note,
}: {
  status: "pending" | "rejected";
  email?: string;
  companyName?: string | null;
  note?: string | null;
}) {
  const router = useRouter();
  const pending = status === "pending";
  const Icon = pending ? Clock3 : ShieldX;
  return (
    <AuthShell>
      <div className="animate-[fade-up_.4s_ease-out_both] space-y-6">
        <div className="grid size-14 place-items-center rounded-full bg-white/[0.08]">
          <Icon className={cn("size-6", pending ? "text-white" : "text-red-300")} />
        </div>
        <ScreenTitle
          title={pending ? "Pedido em análise" : "Pedido não aprovado"}
          subtitle={
            pending
              ? `Recebemos o pedido${companyName ? ` de ${companyName}` : ""}. Assim que nossa equipe aprovar, seu painel é liberado neste mesmo login — normalmente em até 1 dia útil.`
              : "Seu pedido de acesso não foi aprovado. Se achar que é um engano, fale com a gente."
          }
        />
        {!pending && note && <Alert tone="info">{note}</Alert>}
        {pending && (
          <ol className="space-y-3 rounded-[18px] bg-white/[0.04] p-5 text-[15px] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]">
            {[
              { label: "Conta criada", done: true },
              { label: "Dados da empresa enviados", done: true },
              { label: "Aprovação da equipe TrueLead®", done: false },
              { label: "Painel liberado", done: false },
            ].map((s) => (
              <li key={s.label} className="flex items-center gap-3">
                <span
                  className={cn(
                    "grid size-6 place-items-center rounded-full",
                    s.done ? "bg-white text-black" : "bg-white/[0.06] text-white/30 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)]",
                  )}
                >
                  {s.done ? <Check className="size-3.5" strokeWidth={3} /> : <span className="size-1.5 rounded-full bg-current" />}
                </span>
                <span className={s.done ? "text-white" : "text-white/50"}>{s.label}</span>
              </li>
            ))}
          </ol>
        )}
        {email && <p className="text-[13px] text-white/40">Conta: {email}</p>}
        {pending && (
          <Button variant="secondary" onClick={() => router.refresh()}>
            Verificar de novo
          </Button>
        )}
        <SignOutLink />
      </div>
    </AuthShell>
  );
}
