"use client";

import { useEffect, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { CalendarPlus, LoaderCircle, MessageCircle, Phone, StickyNote, Trash2, X } from "lucide-react";
import type { CampaignOption, Lead } from "@/types";
import { STAGES } from "@/lib/leadsMock";
import { LEAD_CHANNELS } from "@/lib/leadSources";
import { addLeadNote, createLead, deleteLead, deleteLeadNote, listLeadNotes, updateLead, type LeadNote } from "@/lib/leadsActions";
import { saveTask } from "@/lib/workspaceActions";
import { cn } from "@/lib/utils";
import { btn } from "./ui";

type Ctx = { clientId: string; token?: string };

export const fieldCls =
  "h-11 w-full rounded-xl border border-white/[0.08] bg-white/[0.04] px-3.5 text-[15px] text-p-fg outline-none transition placeholder:text-p-subtle focus:border-white/25 focus:bg-white/[0.06]";

export function whatsappLink(phone: string | null, text?: string) {
  const digits = (phone || "").replace(/\D/g, "");
  if (!digits) return null;
  const full = digits.length <= 11 ? `55${digits}` : digits;
  return `https://wa.me/${full}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export function stageOf(id: string | null | undefined) {
  return STAGES.find((s) => s.id === id) || STAGES[0];
}

const relTime = (iso: string) => {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return "agora";
  if (diff < 3600) return `${Math.floor(diff / 60)} min`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} h`;
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
};

/**
 * Gaveta do lead (direita no desktop, tela cheia no celular): editar dados,
 * mudar etapa, abrir o WhatsApp, anotações e agendar retorno.
 */
export function LeadDrawer({
  ctx,
  lead,
  defaultStage,
  campaigns,
  onClose,
}: {
  ctx: Ctx;
  lead: Lead | null;
  defaultStage?: string;
  campaigns: CampaignOption[];
  onClose: () => void;
}) {
  const router = useRouter();
  const creating = !lead;
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: lead?.name || "",
    phone: lead?.phone || "",
    email: lead?.email || "",
    product: lead?.product || "",
    channel: lead?.channel || "",
    campaign_id: lead?.campaign_id || "",
    origin: lead?.origin || "",
    responsavel: lead?.responsavel || "",
    value: lead?.value != null ? String(lead.value) : "",
    stage: lead?.stage || defaultStage || "sem_atendimento",
  });
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  // fecha com Esc
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const save = () =>
    start(async () => {
      setError(null);
      try {
        if (creating) await createLead(ctx, form);
        else await updateLead(ctx, lead!.id, form);
        router.refresh();
        onClose();
      } catch (e: any) {
        setError(e.message || "Não foi possível salvar.");
      }
    });

  const remove = () => {
    if (!lead || !confirm(`Excluir o lead "${lead.name}"? Isso não pode ser desfeito.`)) return;
    start(async () => {
      try {
        await deleteLead(ctx, lead.id);
        router.refresh();
        onClose();
      } catch (e: any) {
        setError(e.message || "Não foi possível excluir.");
      }
    });
  };

  const wa = whatsappLink(form.phone, form.name ? `Olá, ${form.name.split(" ")[0]}! Tudo bem?` : undefined);

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={creating ? "Novo lead" : "Lead"}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative flex h-full w-full max-w-[480px] flex-col border-l border-white/[0.08] bg-[#0E0E0E] animate-[fade-up_.25s_ease-out_both] md:animate-none">
        {/* topo */}
        <div className="flex items-center gap-3 border-b border-white/[0.06] px-5 pb-4 pt-[max(env(safe-area-inset-top),16px)]">
          <div className="min-w-0 flex-1">
            <div className="truncate text-[17px] font-semibold">{creating ? "Novo lead" : form.name || "Lead"}</div>
            {!creating && lead && (
              <div className="text-[12px] text-p-subtle">
                Criado em {new Date(lead.created_at).toLocaleDateString("pt-BR")}
              </div>
            )}
          </div>
          <button onClick={onClose} aria-label="Fechar" className={btn.icon}>
            <X className="size-5" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
          {/* ações rápidas */}
          {!creating && (
            <div className="flex gap-2">
              {wa ? (
                <a href={wa} target="_blank" rel="noreferrer" className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-[#25D366] text-[14px] font-semibold text-black">
                  <MessageCircle className="size-4" /> WhatsApp
                </a>
              ) : (
                <span className="inline-flex h-11 flex-1 items-center justify-center rounded-full bg-white/[0.04] text-[13px] text-p-subtle">Sem telefone</span>
              )}
              {form.phone && (
                <a href={`tel:${form.phone.replace(/\D/g, "")}`} aria-label="Ligar" className="grid size-11 place-items-center rounded-full border border-white/[0.08] bg-white/[0.04] text-p-fg2">
                  <Phone className="size-4" />
                </a>
              )}
            </div>
          )}

          {/* etapa */}
          <Group label="Etapa">
            <div className="flex flex-wrap gap-1.5">
              {STAGES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => set({ stage: s.id })}
                  className={cn(
                    "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] transition",
                    form.stage === s.id ? "bg-white text-black" : "bg-white/[0.04] text-p-fg2 hover:bg-white/[0.08]",
                  )}
                >
                  <span className="size-1.5 rounded-full" style={{ background: s.color }} />
                  {s.label}
                </button>
              ))}
            </div>
          </Group>

          <Group label="Contato">
            <input className={fieldCls} placeholder="Nome do lead" value={form.name} onChange={(e) => set({ name: e.target.value })} autoFocus={creating} />
            <div className="grid grid-cols-2 gap-2">
              <input className={fieldCls} placeholder="WhatsApp" inputMode="tel" value={form.phone} onChange={(e) => set({ phone: e.target.value })} />
              <input className={fieldCls} placeholder="E-mail" inputMode="email" value={form.email} onChange={(e) => set({ email: e.target.value })} />
            </div>
          </Group>

          <Group label="Negócio">
            <input className={fieldCls} placeholder="Produto / empreendimento" value={form.product} onChange={(e) => set({ product: e.target.value })} />
            <div className="grid grid-cols-2 gap-2">
              <input className={fieldCls} placeholder="Valor (R$)" inputMode="decimal" value={form.value} onChange={(e) => set({ value: e.target.value })} />
              <input className={fieldCls} placeholder="Responsável" value={form.responsavel} onChange={(e) => set({ responsavel: e.target.value })} />
            </div>
          </Group>

          <Group label="Origem">
            <div className="flex flex-wrap gap-1.5">
              {LEAD_CHANNELS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => set({ channel: form.channel === c.id ? "" : c.id })}
                  className={cn("h-8 rounded-full px-3 text-[13px] transition", form.channel === c.id ? "bg-white text-black" : "bg-white/[0.04] text-p-fg2 hover:bg-white/[0.08]")}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <select className={fieldCls} value={form.campaign_id} onChange={(e) => set({ campaign_id: e.target.value })}>
              <option value="">Campanha: nenhuma / orgânico</option>
              {campaigns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name || "(sem nome)"}
                </option>
              ))}
            </select>
            <input className={fieldCls} placeholder="Detalhe (opcional) — ex.: formulário instantâneo" value={form.origin} onChange={(e) => set({ origin: e.target.value })} />
          </Group>

          {!creating && lead && <Tracking lead={lead} />}
          {!creating && lead && <FollowUp ctx={ctx} lead={lead} />}
          {!creating && lead && <Notes ctx={ctx} leadId={lead.id} />}

          {error && <p className="rounded-xl bg-red-500/10 px-4 py-3 text-[14px] text-red-300">{error}</p>}
        </div>

        {/* rodapé */}
        <div className="flex items-center gap-3 border-t border-white/[0.06] px-5 pb-[max(env(safe-area-inset-bottom),16px)] pt-4">
          {!creating && (
            <button onClick={remove} disabled={pending} aria-label="Excluir lead" className={cn(btn.icon, "text-red-400 hover:bg-red-500/10 hover:text-red-400")}>
              <Trash2 className="size-[18px]" />
            </button>
          )}
          <button onClick={onClose} className="h-11 rounded-full px-2 text-[14px] text-p-muted hover:text-p-fg">
            Cancelar
          </button>
          <button onClick={save} disabled={pending} className={cn(btn.primary, "ml-auto min-w-[120px]")}>
            {pending ? <LoaderCircle className="size-5 animate-spin" /> : creating ? "Criar lead" : "Salvar"}
          </button>
        </div>
      </div>
    </div>
  );
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <div className="text-[12px] font-medium uppercase tracking-[0.06em] text-p-subtle">{label}</div>
      {children}
    </section>
  );
}

/** De onde o lead veio: anúncio (campanha → conjunto → anúncio), UTMs e respostas do formulário. */
function Tracking({ lead }: { lead: Lead }) {
  const fromMeta = lead.imobilead_lead_id?.startsWith("meta_");
  const rows: [string, string | null | undefined][] = [
    ["Campanha", lead.utm_campaign],
    ["Conjunto", lead.meta_adset_name || (fromMeta ? lead.utm_term : null)],
    ["Anúncio", lead.utm_content],
    ["Plataforma", lead.utm_source ? lead.utm_source[0].toUpperCase() + lead.utm_source.slice(1) : null],
    ["Mídia", lead.utm_medium === "paid" ? "Paga" : lead.utm_medium === "organic" ? "Orgânica" : lead.utm_medium],
    ...(!fromMeta ? ([["Termo", lead.utm_term]] as [string, string | null | undefined][]) : []),
    ["Clique de anúncio", lead.fbclid ? "Meta (fbclid)" : lead.gclid ? "Google (gclid)" : null],
    ["Formulário", lead.meta_form_id ? `ID ${lead.meta_form_id}` : null],
  ];
  const shown = rows.filter(([, v]) => v);
  // nome, telefone e e-mail já estão no contato; aqui ficam as outras respostas
  const BASIC = new Set(["full_name", "first_name", "last_name", "phone_number", "email", "whatsapp_number"]);
  const answers = (lead.form_answers || []).filter((x) => x?.a && !BASIC.has(x.q.toLowerCase()));
  if (!shown.length && !answers.length && !lead.landing_url) return null;
  return (
    <Group label="Rastreamento">
      {shown.length > 0 && (
        <dl className="divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.06]">
          {shown.map(([k, v]) => (
            <div key={k} className="flex min-w-0 items-baseline gap-3 px-4 py-2.5">
              <dt className="w-28 shrink-0 text-[12px] text-p-subtle">{k}</dt>
              <dd className="min-w-0 flex-1 break-words text-[14px] text-p-fg2">{v}</dd>
            </div>
          ))}
        </dl>
      )}
      {lead.landing_url && /^https?:\/\//.test(lead.landing_url) && (
        <a href={lead.landing_url} target="_blank" rel="noreferrer" className="block truncate text-[13px] text-p-muted underline decoration-white/20 underline-offset-2 hover:text-p-fg">
          Página de entrada: {lead.landing_url.replace(/^https?:\/\//, "")}
        </a>
      )}
      {answers.length > 0 && (
        <div className="space-y-2 rounded-2xl bg-white/[0.03] p-4">
          <div className="text-[12px] text-p-subtle">Respostas do formulário</div>
          {answers.map((x, i) => (
            <div key={i} className="min-w-0">
              <div className="text-[12px] text-p-muted first-letter:uppercase">{x.q.replace(/_/g, " ")}</div>
              <div className="break-words text-[14px]">{x.a}</div>
            </div>
          ))}
        </div>
      )}
    </Group>
  );
}

function FollowUp({ ctx, lead }: { ctx: Ctx; lead: Lead }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [done, setDone] = useState(false);
  const tomorrow9 = () => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    d.setHours(9, 0, 0, 0);
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T09:00`;
  };
  const [when, setWhen] = useState(tomorrow9);
  const [kind, setKind] = useState("ligacao");
  const KINDS = [
    { id: "ligacao", label: "Ligar" },
    { id: "whatsapp", label: "WhatsApp" },
    { id: "visita", label: "Visita" },
    { id: "reuniao", label: "Reunião" },
  ];
  const submit = () =>
    start(async () => {
      const label = KINDS.find((k) => k.id === kind)?.label || "Retorno";
      await saveTask(ctx, { title: `${label} — ${lead.name || "lead"}`, kind, due_at: new Date(when).toISOString(), lead_id: lead.id });
      setDone(true);
      setOpen(false);
      router.refresh();
    });
  return (
    <Group label="Próximo passo">
      {!open ? (
        <button onClick={() => setOpen(true)} className="inline-flex h-10 items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.04] px-4 text-[14px] text-p-fg2 hover:bg-white/[0.08]">
          <CalendarPlus className="size-4" /> {done ? "Agendado ✓ — agendar outro" : "Agendar retorno"}
        </button>
      ) : (
        <div className="space-y-2 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-3">
          <div className="flex flex-wrap gap-1.5">
            {KINDS.map((k) => (
              <button key={k.id} type="button" onClick={() => setKind(k.id)} className={cn("h-8 rounded-full px-3 text-[13px]", kind === k.id ? "bg-white text-black" : "bg-white/[0.04] text-p-fg2")}>
                {k.label}
              </button>
            ))}
          </div>
          <input type="datetime-local" className={fieldCls} value={when} onChange={(e) => setWhen(e.target.value)} />
          <div className="flex gap-2">
            <button onClick={() => setOpen(false)} className="h-10 flex-1 rounded-full text-[14px] text-p-muted">Cancelar</button>
            <button onClick={submit} disabled={pending} className="h-10 flex-1 rounded-full bg-white text-[14px] font-semibold text-black">
              {pending ? "Salvando…" : "Agendar"}
            </button>
          </div>
        </div>
      )}
    </Group>
  );
}

function Notes({ ctx, leadId }: { ctx: Ctx; leadId: string }) {
  const [notes, setNotes] = useState<LeadNote[] | null>(null);
  const [text, setText] = useState("");
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    listLeadNotes(ctx, leadId)
      .then((n) => alive && setNotes(n))
      .catch(() => alive && setNotes([]));
    return () => {
      alive = false;
    };
  }, [ctx, leadId]);

  const add = () =>
    start(async () => {
      setError(null);
      try {
        const note = await addLeadNote(ctx, leadId, text);
        setNotes((n) => [note, ...(n || [])]);
        setText("");
      } catch (e: any) {
        setError(e.message || "Não foi possível salvar a anotação.");
      }
    });

  return (
    <Group label="Anotações">
      <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-2 focus-within:border-white/20">
        <textarea
          rows={2}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && text.trim()) add();
          }}
          placeholder="Escreva uma anotação… (⌘ + Enter pra salvar)"
          className="w-full resize-none bg-transparent px-2 py-1.5 text-[14px] text-p-fg outline-none placeholder:text-p-subtle"
        />
        <div className="flex justify-end">
          <button onClick={add} disabled={!text.trim() || pending} className="h-8 rounded-full bg-white px-4 text-[13px] font-semibold text-black disabled:opacity-40">
            {pending ? "Salvando…" : "Adicionar"}
          </button>
        </div>
      </div>
      {error && <p className="text-[13px] text-red-300">{error}</p>}
      <ul className="space-y-2">
        {notes === null && <li className="text-[13px] text-p-subtle">Carregando…</li>}
        {notes?.length === 0 && (
          <li className="flex items-center gap-2 text-[13px] text-p-subtle">
            <StickyNote className="size-4" /> Nenhuma anotação ainda.
          </li>
        )}
        {notes?.map((n) => (
          <li key={n.id} className="group rounded-2xl bg-white/[0.03] px-4 py-3">
            <p className="whitespace-pre-wrap text-[14px] leading-relaxed text-p-fg2">{n.body}</p>
            <div className="mt-1.5 flex items-center gap-2 text-[12px] text-p-subtle">
              {n.author && <span>{n.author} ·</span>}
              <span>{relTime(n.created_at)}</span>
              <button
                onClick={() =>
                  start(async () => {
                    await deleteLeadNote(ctx, n.id);
                    setNotes((all) => (all || []).filter((x) => x.id !== n.id));
                  })
                }
                className="ml-auto opacity-0 transition hover:text-red-300 group-hover:opacity-100"
              >
                Excluir
              </button>
            </div>
          </li>
        ))}
      </ul>
    </Group>
  );
}
