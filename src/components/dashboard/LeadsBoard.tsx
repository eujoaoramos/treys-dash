"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Lead, LeadStage, CampaignOption } from "@/types";
import { STAGES } from "@/lib/leadsMock";
import { createLead, updateLead, deleteLead } from "@/lib/leadsActions";
import { LEAD_CHANNELS, channelLabel } from "@/lib/leadSources";

const currency = (v: number) =>
  `R$ ${v.toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;

const dateFmt = (iso: string) =>
  new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

function initials(name: string | null) {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  return (parts[0]?.[0] || "") + (parts[1]?.[0] || "");
}

// paleta de fundo do avatar, escolhida pelo hash do nome — assim cada lead
// sempre fica com a mesma cor, sem precisar guardar isso no banco
const AVATAR_COLORS = ["#7f77dd", "#1d9e75", "#d85a30", "#378add", "#ef9f27", "#e5484d"];
function avatarColor(name: string | null) {
  if (!name) return AVATAR_COLORS[0];
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

function stageOf(id: string) {
  return STAGES.find((s) => s.id === id) || STAGES[0];
}

function whatsappLink(phone: string | null) {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, "");
  if (!digits) return null;
  return `https://wa.me/${digits}`;
}

type FormState = {
  name: string;
  phone: string;
  email: string;
  product: string;
  origin: string;
  channel: string;
  campaign_id: string;
  responsavel: string;
  stage: string;
  value: string;
};

const emptyForm: FormState = {
  name: "",
  phone: "",
  email: "",
  product: "",
  origin: "",
  channel: "",
  campaign_id: "",
  responsavel: "",
  stage: "sem_atendimento",
  value: "",
};

function leadToForm(lead: Lead): FormState {
  return {
    name: lead.name || "",
    phone: lead.phone || "",
    email: lead.email || "",
    product: lead.product || "",
    origin: lead.origin || "",
    channel: lead.channel || "",
    campaign_id: lead.campaign_id || "",
    responsavel: lead.responsavel || "",
    stage: lead.stage || "sem_atendimento",
    value: lead.value != null ? String(lead.value) : "",
  };
}

function formToFormData(form: FormState) {
  const fd = new FormData();
  Object.entries(form).forEach(([k, v]) => fd.set(k, v));
  return fd;
}

export function LeadsBoard({
  clientId,
  basePath,
  leads,
  campaigns,
}: {
  clientId: string;
  basePath: string;
  leads: Lead[];
  campaigns: CampaignOption[];
}) {
  const campaignName = (id: string | null) =>
    (id && campaigns.find((c) => c.id === id)?.name) || null;

  // texto curto de origem pro card: "Instagram · Campanha X · detalhe"
  const originText = (lead: Lead) =>
    [channelLabel(lead.channel), campaignName(lead.campaign_id), lead.origin].filter(Boolean).join(" · ");

  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState("");
  const [channelFilter, setChannelFilter] = useState("");
  const [campaignFilter, setCampaignFilter] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const byOrigin = leads.filter((l) => {
      if (channelFilter === "__none__" ? !!l.channel : channelFilter && l.channel !== channelFilter) return false;
      if (campaignFilter === "__none__" ? !!l.campaign_id : campaignFilter && l.campaign_id !== campaignFilter)
        return false;
      return true;
    });
    if (!q) return byOrigin;
    return byOrigin.filter((l) =>
      [l.name, l.phone, l.email, l.product, l.responsavel, originText(l)].some((f) =>
        (f || "").toLowerCase().includes(q)
      )
    );
  }, [search, channelFilter, campaignFilter, leads, campaigns]);

  const selected = leads.find((l) => l.id === selectedId) || null;

  function openCreate() {
    setForm(emptyForm);
    setError(null);
    setCreating(true);
    setSelectedId(null);
  }

  function openLead(lead: Lead) {
    setForm(leadToForm(lead));
    setError(null);
    setSelectedId(lead.id);
    setCreating(false);
  }

  function closePanel() {
    setSelectedId(null);
    setCreating(false);
    setError(null);
  }

  function handleSave() {
    setError(null);
    startTransition(async () => {
      try {
        if (creating) {
          await createLead(clientId, basePath, formToFormData(form));
        } else if (selected) {
          await updateLead(selected.id, clientId, basePath, formToFormData(form));
        }
        closePanel();
        router.refresh();
      } catch (e: any) {
        setError(e.message || "Erro ao salvar.");
      }
    });
  }

  function handleDelete() {
    if (!selected) return;
    if (!confirm(`Excluir o lead "${selected.name}"? Essa ação não pode ser desfeita.`)) return;
    setError(null);
    startTransition(async () => {
      try {
        await deleteLead(selected.id, clientId, basePath);
        closePanel();
        router.refresh();
      } catch (e: any) {
        setError(e.message || "Erro ao excluir.");
      }
    });
  }

  const wa = selected ? whatsappLink(selected.phone) : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Pesquisar por nome, telefone, e-mail ou produto…"
          className="h-11 w-full rounded-xl border border-p-line bg-p-surface px-3 text-sm text-p-fg md:h-auto md:max-w-sm md:flex-1 md:py-2"
        />
        <select
          value={channelFilter}
          onChange={(e) => setChannelFilter(e.target.value)}
          aria-label="Filtrar por origem"
          className="h-11 min-w-0 flex-1 rounded-xl border border-p-line bg-p-surface px-3 text-sm text-p-fg md:h-auto md:flex-none md:py-2"
        >
          <option value="">Todas as origens</option>
          {LEAD_CHANNELS.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
          <option value="__none__">Origem não informada</option>
        </select>
        <select
          value={campaignFilter}
          onChange={(e) => setCampaignFilter(e.target.value)}
          aria-label="Filtrar por campanha"
          className="h-11 min-w-0 flex-1 truncate rounded-xl border border-p-line bg-p-surface px-3 text-sm text-p-fg md:h-auto md:max-w-[240px] md:flex-none md:py-2"
        >
          <option value="">Todas as campanhas</option>
          {campaigns.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name || "(sem nome)"}
            </option>
          ))}
          <option value="__none__">Sem campanha / orgânico</option>
        </select>
        {(channelFilter || campaignFilter) && (
          <span className="text-xs text-p-muted">
            {filtered.length} de {leads.length} lead(s)
          </span>
        )}
        <button
          onClick={openCreate}
          className="h-11 w-full shrink-0 rounded-xl bg-p-fg px-4 text-sm font-medium text-p-bg md:ml-auto md:h-auto md:w-auto md:py-2"
        >
          + Novo lead
        </button>
      </div>

      <div className="space-y-2">
        {filtered.map((lead) => {
          const stage = stageOf(lead.stage);
          return (
            <button
              key={lead.id}
              onClick={() => openLead(lead)}
              className="w-full flex items-center gap-4 glass rounded-3xl px-4 py-3 text-left transition hover:border-p-line-strong hover:shadow-sm"
            >
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white uppercase"
                style={{ backgroundColor: avatarColor(lead.name) }}
              >
                {initials(lead.name)}
              </div>

              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium text-p-fg">
                  {lead.name || "(sem nome)"}
                </div>
                <div className="truncate text-xs text-p-muted">
                  {lead.phone || "sem telefone"}
                  {lead.email ? ` · ${lead.email}` : ""}
                </div>
              </div>

              <div className="hidden min-w-0 flex-1 md:block">
                <div className="truncate text-sm text-p-fg">{lead.product || "—"}</div>
                <div className="truncate text-xs text-p-subtle">{originText(lead)}</div>
              </div>

              <div className="hidden shrink-0 text-xs text-p-subtle sm:block w-20">
                {dateFmt(lead.created_at)}
              </div>

              <span
                className="hidden shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium sm:inline-flex"
                style={{ backgroundColor: `${stage.color}1a`, color: stage.color }}
              >
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: stage.color }} />
                {stage.label}
              </span>

              <div className="w-24 shrink-0 text-right text-sm font-semibold text-p-fg">
                {lead.value != null ? currency(lead.value) : "—"}
              </div>
            </button>
          );
        })}

        {filtered.length === 0 && (
          <div className="rounded-2xl border border-dashed border-p-line bg-p-surface px-4 py-10 text-center text-sm text-p-subtle">
            {leads.length === 0
              ? "Nenhum lead cadastrado ainda. Clique em “+ Novo lead” pra começar."
              : "Nenhum lead encontrado pra essa busca."}
          </div>
        )}
      </div>

      {(creating || selected) && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm" onClick={closePanel}>
          <div
            className="h-full w-full max-w-md overflow-y-auto border-l border-p-line bg-[#0e0e12] p-6 shadow-2xl animate-[fade-up_.25s_ease-out_both]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-p-fg">
                {creating ? "Novo lead" : "Editar lead"}
              </h2>
              <button onClick={closePanel} className="text-p-subtle hover:text-p-fg2">
                ✕
              </button>
            </div>

            {wa && (
              <a
                href={wa}
                target="_blank"
                className="mb-4 flex items-center justify-center gap-2 rounded-xl bg-[#25d366] py-2 text-sm font-medium text-white"
              >
                Abrir no WhatsApp
              </a>
            )}

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs text-p-muted">Nome</label>
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-xl border border-p-line bg-white/[0.04] px-3 py-2 text-sm text-p-fg outline-none focus:border-p-line-strong"
                  placeholder="Nome do lead"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-p-muted">Telefone</label>
                  <input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full rounded-xl border border-p-line bg-white/[0.04] px-3 py-2 text-sm text-p-fg outline-none focus:border-p-line-strong"
                    placeholder="+55 47 99999-0000"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-p-muted">E-mail</label>
                  <input
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full rounded-xl border border-p-line bg-white/[0.04] px-3 py-2 text-sm text-p-fg outline-none focus:border-p-line-strong"
                    placeholder="lead@email.com"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs text-p-muted">Produto / Empreendimento</label>
                <input
                  value={form.product}
                  onChange={(e) => setForm({ ...form, product: e.target.value })}
                  className="w-full rounded-xl border border-p-line bg-white/[0.04] px-3 py-2 text-sm text-p-fg outline-none focus:border-p-line-strong"
                  placeholder="Qual produto esse lead quer"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-p-muted">Canal de origem</label>
                  <select
                    value={form.channel}
                    onChange={(e) => setForm({ ...form, channel: e.target.value })}
                    className="w-full rounded-xl border border-p-line bg-p-surface px-3 py-2 text-sm text-p-fg"
                  >
                    <option value="">Não informado</option>
                    {LEAD_CHANNELS.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs text-p-muted">Campanha (Meta)</label>
                  <select
                    value={form.campaign_id}
                    onChange={(e) => setForm({ ...form, campaign_id: e.target.value })}
                    className="w-full rounded-xl border border-p-line bg-p-surface px-3 py-2 text-sm text-p-fg"
                  >
                    <option value="">Nenhuma / orgânico</option>
                    {campaigns.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name || "(sem nome)"}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs text-p-muted">Detalhe da origem (opcional)</label>
                <input
                  value={form.origin}
                  onChange={(e) => setForm({ ...form, origin: e.target.value })}
                  className="w-full rounded-xl border border-p-line bg-white/[0.04] px-3 py-2 text-sm text-p-fg outline-none focus:border-p-line-strong"
                  placeholder="Ex: Formulário instantâneo, anúncio do vídeo da fachada"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-p-muted">Responsável</label>
                  <input
                    value={form.responsavel}
                    onChange={(e) => setForm({ ...form, responsavel: e.target.value })}
                    className="w-full rounded-xl border border-p-line bg-white/[0.04] px-3 py-2 text-sm text-p-fg outline-none focus:border-p-line-strong"
                    placeholder="Quem está atendendo"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-p-muted">Valor do negócio (R$)</label>
                  <input
                    value={form.value}
                    onChange={(e) => setForm({ ...form, value: e.target.value })}
                    className="w-full rounded-xl border border-p-line bg-white/[0.04] px-3 py-2 text-sm text-p-fg outline-none focus:border-p-line-strong"
                    placeholder="0"
                    inputMode="decimal"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs text-p-muted">Etapa</label>
                <select
                  value={form.stage}
                  onChange={(e) => setForm({ ...form, stage: e.target.value })}
                  className="w-full rounded-xl border border-p-line bg-p-surface px-3 py-2 text-sm text-p-fg"
                >
                  {STAGES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {error && <p className="mt-3 text-sm text-red-500">{error}</p>}

            <div className="mt-5 flex items-center justify-between gap-2">
              {!creating && (
                <button
                  onClick={handleDelete}
                  disabled={isPending}
                  className="text-sm text-red-500 underline disabled:opacity-50"
                >
                  Excluir lead
                </button>
              )}
              <button
                onClick={handleSave}
                disabled={isPending}
                className="ml-auto rounded-xl bg-p-fg px-5 py-2 text-sm font-medium text-p-bg disabled:opacity-50"
              >
                {isPending ? "Salvando…" : "Salvar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
