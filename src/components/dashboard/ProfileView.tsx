"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useClerk, useUser } from "@clerk/nextjs";
import { ChevronRight, KeyRound, LoaderCircle, LogOut, Mail, PlugZap } from "lucide-react";
import { updateProfile } from "@/lib/workspaceActions";
import { formatPhone } from "@/lib/documents";
import { fieldCls } from "./LeadDrawer";
import { initials } from "./LeadsBoard";
import { cn } from "@/lib/utils";

export type ProfileData = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: string;
  companyName: string;
};

const ROLES = [
  { value: "dono", label: "Dono(a) / sócio(a)" },
  { value: "diretor", label: "Diretor(a)" },
  { value: "marketing", label: "Marketing" },
  { value: "vendas", label: "Gestor(a) de vendas" },
  { value: "corretor", label: "Corretor(a) / vendedor(a)" },
  { value: "outro", label: "Outro" },
];

/** Perfil de quem está logado: dados pessoais, senha, integrações e sair. */
export function ProfileView({ profile, integrationsHref }: { profile: ProfileData | null; integrationsHref: string }) {
  if (!profile) {
    return (
      <div className="glass max-w-xl rounded-[20px] p-6">
        <h2 className="text-[17px] font-semibold">Perfil</h2>
        <p className="mt-2 text-[15px] text-p-muted">Você está vendo este painel por um link de acesso. Pra editar seu perfil, entre com sua conta.</p>
        <Link href="/portal/login" className="mt-5 inline-flex h-11 items-center rounded-full bg-white px-5 text-[15px] font-semibold text-black">
          Entrar no TrueLead®
        </Link>
      </div>
    );
  }
  return <ProfileForm profile={profile} integrationsHref={integrationsHref} />;
}

function ProfileForm({ profile, integrationsHref }: { profile: ProfileData; integrationsHref: string }) {
  const router = useRouter();
  const { signOut } = useClerk();
  const [form, setForm] = useState({ ...profile, phone: formatPhone(profile.phone || "") });
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);

  const save = () =>
    start(async () => {
      setMsg(null);
      try {
        await updateProfile({ firstName: form.firstName, lastName: form.lastName, phone: form.phone, role: form.role });
        setMsg({ tone: "ok", text: "Perfil atualizado." });
        router.refresh();
      } catch (e: any) {
        setMsg({ tone: "err", text: e.message || "Não foi possível salvar." });
      }
    });

  return (
    <div className="grid max-w-5xl gap-4 lg:grid-cols-[1fr_340px]">
      <div className="space-y-4">
        <section className="glass rounded-[20px] p-5">
          <div className="flex items-center gap-4">
            <span className="grid size-16 shrink-0 place-items-center rounded-full bg-white text-[20px] font-semibold text-black">
              {initials(`${form.firstName} ${form.lastName}`)}
            </span>
            <div className="min-w-0">
              <div className="truncate text-[20px] font-semibold tracking-[-0.02em]">{`${form.firstName} ${form.lastName}`.trim() || "Seu nome"}</div>
              <div className="truncate text-[14px] text-p-muted">{profile.companyName}</div>
            </div>
          </div>
        </section>

        <section className="glass space-y-4 rounded-[20px] p-5">
          <h2 className="text-[15px] font-semibold">Dados pessoais</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-[13px] text-p-muted">Nome</span>
              <input className={fieldCls} value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} autoComplete="given-name" />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[13px] text-p-muted">Sobrenome</span>
              <input className={fieldCls} value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} autoComplete="family-name" />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[13px] text-p-muted">WhatsApp</span>
              <input className={fieldCls} inputMode="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: formatPhone(e.target.value) })} />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[13px] text-p-muted">E-mail</span>
              <div className={cn(fieldCls, "flex items-center gap-2 text-p-muted")}>
                <Mail className="size-4 shrink-0" />
                <span className="truncate">{profile.email}</span>
              </div>
            </label>
          </div>
          <div>
            <span className="mb-2 block text-[13px] text-p-muted">Cargo</span>
            <div className="flex flex-wrap gap-1.5">
              {ROLES.map((r) => (
                <button key={r.value} type="button" onClick={() => setForm({ ...form, role: r.value })} className={cn("h-9 rounded-full px-3.5 text-[13px]", form.role === r.value ? "bg-white text-black" : "bg-white/[0.05] text-p-fg2")}>
                  {r.label}
                </button>
              ))}
            </div>
          </div>
          {msg && <p className={cn("rounded-xl px-4 py-3 text-[14px]", msg.tone === "ok" ? "bg-emerald-500/10 text-emerald-300" : "bg-red-500/10 text-red-300")}>{msg.text}</p>}
          <button onClick={save} disabled={pending} className="inline-flex h-11 min-w-[140px] items-center justify-center rounded-full bg-white px-6 text-[15px] font-semibold text-black disabled:opacity-60">
            {pending ? <LoaderCircle className="size-5 animate-spin" /> : "Salvar alterações"}
          </button>
        </section>

        <PasswordCard />
      </div>

      <aside className="space-y-4">
        <Link href={integrationsHref} className="glass flex items-center gap-3 rounded-[20px] p-5 transition hover:border-white/15">
          <span className="grid size-10 place-items-center rounded-full bg-white/[0.06]">
            <PlugZap className="size-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-semibold">Integrações</span>
            <span className="block text-[13px] text-p-muted">Conta de anúncios, WhatsApp e mais</span>
          </span>
          <ChevronRight className="size-4 text-p-subtle" />
        </Link>
        <button
          onClick={async () => {
            await signOut();
            router.push("/portal/login");
          }}
          className="glass flex w-full items-center gap-3 rounded-[20px] p-5 text-left text-red-300 transition hover:border-red-400/30"
        >
          <span className="grid size-10 place-items-center rounded-full bg-red-500/10">
            <LogOut className="size-5" />
          </span>
          <span className="text-[15px] font-semibold">Sair da conta</span>
        </button>
      </aside>
    </div>
  );
}

function PasswordCard() {
  const { user } = useUser();
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  if (!user) return null;
  const hasPassword = user.passwordEnabled;
  const submit = () =>
    start(async () => {
      setMsg(null);
      try {
        await user.updatePassword({ currentPassword: hasPassword ? current : undefined, newPassword: next, signOutOfOtherSessions: true });
        setMsg({ tone: "ok", text: "Senha atualizada. Os outros aparelhos foram desconectados." });
        setCurrent("");
        setNext("");
        setOpen(false);
      } catch (e: any) {
        setMsg({ tone: "err", text: e?.errors?.[0]?.longMessage || e?.message || "Não foi possível trocar a senha." });
      }
    });
  return (
    <section className="glass space-y-3 rounded-[20px] p-5">
      <div className="flex items-center gap-3">
        <KeyRound className="size-5 text-p-muted" />
        <div className="flex-1">
          <h2 className="text-[15px] font-semibold">Senha</h2>
          <p className="text-[13px] text-p-muted">{hasPassword ? "Troque sua senha de acesso." : "Sua conta entra pelo Google. Você pode criar uma senha também."}</p>
        </div>
        {!open && (
          <button onClick={() => setOpen(true)} className="h-9 rounded-full border border-white/[0.08] bg-white/[0.04] px-4 text-[13px]">
            {hasPassword ? "Trocar" : "Criar senha"}
          </button>
        )}
      </div>
      {open && (
        <div className="grid gap-2 sm:grid-cols-2">
          {hasPassword && <input type="password" className={fieldCls} placeholder="Senha atual" value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" />}
          <input type="password" className={fieldCls} placeholder="Nova senha" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" />
          <div className="flex gap-2 sm:col-span-2">
            <button onClick={() => setOpen(false)} className="h-10 rounded-full px-4 text-[14px] text-p-muted">Cancelar</button>
            <button onClick={submit} disabled={pending || !next} className="h-10 rounded-full bg-white px-5 text-[14px] font-semibold text-black disabled:opacity-50">
              {pending ? "Salvando…" : "Salvar senha"}
            </button>
          </div>
        </div>
      )}
      {msg && <p className={cn("rounded-xl px-4 py-3 text-[14px]", msg.tone === "ok" ? "bg-emerald-500/10 text-emerald-300" : "bg-red-500/10 text-red-300")}>{msg.text}</p>}
    </section>
  );
}
