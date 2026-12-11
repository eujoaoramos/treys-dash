"use client";

import { useEffect, useMemo, useState } from "react";
import { ExternalLink, LayoutGrid, Search, X } from "lucide-react";
import type { AdCreative, Lead } from "@/types";
import { FUNNEL_SALE, FUNNEL_SCHEDULED } from "@/lib/leadSources";
import { objectiveLabel } from "@/lib/objectives";
import { Sheet, btn } from "./ui";
import { cn } from "@/lib/utils";

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: v < 100 ? 2 : 0 });
const int = (v: number) => v.toLocaleString("pt-BR");
const pct = (v: number) => `${(v * 100).toFixed(1).replace(".", ",")}%`;

type Row = AdCreative & {
  metaLeads: number;
  crmLeads: number;
  scheduled: number;
  sales: number;
  revenue: number;
  cpl: number | null;
  ctr: number | null;
  roas: number | null;
};

const SORTS = [
  { id: "spend", label: "Investido" },
  { id: "metaLeads", label: "Leads" },
  { id: "cpl", label: "Menor CPL" },
  { id: "sales", label: "Vendas" },
  { id: "revenue", label: "Faturado" },
] as const;
type SortId = (typeof SORTS)[number]["id"];

function sortRows(rows: Row[], by: SortId) {
  const r = [...rows];
  if (by === "cpl") return r.sort((a, b) => (a.cpl ?? Infinity) - (b.cpl ?? Infinity));
  return r.sort((a, b) => (b[by] as number) - (a[by] as number) || b.spend - a.spend);
}

const statusLabel = (s?: string | null) =>
  !s ? null : s === "ACTIVE" ? "Ativo" : /PAUSED/.test(s) ? "Pausado" : s === "ARCHIVED" || s === "DELETED" ? "Encerrado" : "Inativo";

/**
 * Anúncios em grade, cruzados com o CRM pelo id do anúncio (meta_ad_id):
 * leads da Meta × leads que chegaram, agendamentos, vendas e faturamento.
 */
export function AdsGrid({ creatives, leads }: { creatives: AdCreative[]; leads: Lead[] }) {
  const [sort, setSort] = useState<SortId>("spend");
  const [open, setOpen] = useState<Row | null>(null);
  const [all, setAll] = useState(false);

  const rows = useMemo<Row[]>(() => {
    const byAd = new Map<string, Lead[]>();
    leads.forEach((l) => {
      if (!l.meta_ad_id) return;
      byAd.set(l.meta_ad_id, [...(byAd.get(l.meta_ad_id) || []), l]);
    });
    return creatives.map((c) => {
      const list = byAd.get(c.meta_ad_id) || [];
      const metaLeads = c.leads ?? (c.cost_per_lead && c.cost_per_lead > 0 ? Math.round(c.spend / c.cost_per_lead) : 0);
      const sold = list.filter((l) => FUNNEL_SALE.includes(l.stage));
      const revenue = sold.reduce((s, l) => s + (Number(l.value) || 0), 0);
      return {
        ...c,
        metaLeads,
        crmLeads: list.length,
        scheduled: list.filter((l) => FUNNEL_SCHEDULED.includes(l.stage)).length,
        sales: sold.length,
        revenue,
        cpl: metaLeads > 0 ? c.spend / metaLeads : null,
        ctr: c.impressions ? (c.clicks || 0) / c.impressions : null,
        roas: c.spend > 0 && revenue > 0 ? revenue / c.spend : null,
      };
    });
  }, [creatives, leads]);

  const sorted = useMemo(() => sortRows(rows, sort), [rows, sort]);
  const preview = sorted.slice(0, 8);

  return (
    <section className="glass min-w-0 rounded-[24px] p-4 md:p-5">
      <div className="mb-4 flex min-w-0 flex-col gap-3 md:flex-row md:items-center">
        <div className="min-w-0 md:flex-1">
          <h2 className="text-[15px] font-semibold">Anúncios</h2>
          <p className="text-[12px] text-p-subtle">Últimos 30 dias · cruzado com o CRM</p>
        </div>
        <SortPills value={sort} onChange={setSort} />
      </div>

      {rows.length === 0 ? (
        <p className="rounded-2xl bg-white/[0.03] px-4 py-6 text-center text-[14px] text-p-subtle">Nenhum anúncio sincronizado ainda.</p>
      ) : (
        <>
          <div className="grid min-w-0 grid-cols-2 gap-3 lg:grid-cols-4">
            {preview.map((r) => (
              <AdCard key={r.id} r={r} onOpen={() => setOpen(r)} />
            ))}
          </div>
          {rows.length > preview.length && (
            <button onClick={() => setAll(true)} className={cn(btn.secondary, "mt-4 w-full")}>
              <LayoutGrid className="size-4" /> Ver todos os {rows.length} anúncios
            </button>
          )}
        </>
      )}

      {all && <AllAds rows={rows} initialSort={sort} onOpen={setOpen} onClose={() => setAll(false)} />}
      {open && <AdDetail r={open} onClose={() => setOpen(null)} />}
    </section>
  );
}

function SortPills({ value, onChange }: { value: SortId; onChange: (v: SortId) => void }) {
  return (
    <div className="-mx-1 flex max-w-full gap-1 overflow-x-auto px-1 [scrollbar-width:none]">
      {SORTS.map((s) => (
        <button
          key={s.id}
          onClick={() => onChange(s.id)}
          className={cn("h-8 shrink-0 rounded-full px-3 text-[12px] font-medium transition", value === s.id ? "bg-white text-black" : "bg-white/[0.05] text-p-muted hover:text-p-fg")}
        >
          {s.label}
        </button>
      ))}
    </div>
  );
}

function AdCard({ r, onOpen }: { r: Row; onOpen: () => void }) {
  const st = statusLabel(r.status);
  return (
    <button onClick={onOpen} className="group min-w-0 overflow-hidden rounded-2xl border border-white/[0.06] bg-white/[0.02] text-left transition hover:border-white/[0.14]">
      <div className="relative aspect-[4/3] bg-white/[0.04]">
        {r.thumbnail_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={r.thumbnail_url} alt="" loading="lazy" className="size-full object-cover transition group-hover:scale-[1.02]" />
        )}
        {st && (
          <span className={cn("absolute left-2 top-2 rounded-full px-2 py-0.5 text-[10px] font-medium backdrop-blur", st === "Ativo" ? "bg-emerald-500/25 text-emerald-200" : "bg-black/50 text-white/70")}>{st}</span>
        )}
      </div>
      <div className="space-y-2 p-3">
        <div className="truncate text-[13px] font-medium">{r.name || "Sem nome"}</div>
        <dl className="grid grid-cols-2 gap-x-2 gap-y-1 text-[11px]">
          <Mini k="Investido" v={brl(r.spend)} />
          <Mini k="Leads" v={int(r.metaLeads)} />
          <Mini k="CPL" v={r.cpl != null ? brl(r.cpl) : "—"} />
          <Mini k="Vendas" v={r.sales ? int(r.sales) : "—"} strong={r.sales > 0} />
        </dl>
      </div>
    </button>
  );
}

function Mini({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="text-p-subtle">{k}</dt>
      <dd className={cn("truncate tabular-nums", strong ? "font-semibold text-emerald-300" : "text-p-fg2")}>{v}</dd>
    </div>
  );
}

/** Todos os anúncios numa grade em tela cheia, com busca e ordenação. */
function AllAds({ rows, initialSort, onOpen, onClose }: { rows: Row[]; initialSort: SortId; onOpen: (r: Row) => void; onClose: () => void }) {
  const [sort, setSort] = useState<SortId>(initialSort);
  const [q, setQ] = useState("");
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    const f = t ? rows.filter((r) => [r.name, r.campaign_name, r.adset_name].some((x) => x?.toLowerCase().includes(t))) : rows;
    return sortRows(f, sort);
  }, [rows, q, sort]);

  return (
    <div className="portal-theme fixed inset-0 z-40 flex flex-col bg-[#0A0A0A]" role="dialog" aria-modal="true" aria-label="Todos os anúncios">
      <div className="border-b border-white/[0.06] px-4 pb-3 pt-[max(env(safe-area-inset-top),12px)] md:px-8">
        <div className="mx-auto flex max-w-6xl items-center gap-2">
          <h2 className="flex-1 text-[17px] font-semibold">
            Anúncios <span className="font-normal text-p-subtle">{list.length}</span>
          </h2>
          <button onClick={onClose} aria-label="Fechar" className={btn.icon}>
            <X className="size-5" />
          </button>
        </div>
        <div className="mx-auto mt-3 flex max-w-6xl flex-col gap-2 md:flex-row md:items-center">
          <label className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-p-subtle" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar anúncio, campanha ou conjunto"
              className="h-10 w-full rounded-full border border-white/[0.08] bg-white/[0.04] pl-10 pr-4 text-[14px] outline-none placeholder:text-p-subtle focus:border-white/20"
            />
          </label>
          <SortPills value={sort} onChange={setSort} />
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 md:px-8">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {list.map((r) => (
            <AdCard key={r.id} r={r} onOpen={() => onOpen(r)} />
          ))}
        </div>
        {list.length === 0 && <p className="py-10 text-center text-[14px] text-p-subtle">Nenhum anúncio encontrado.</p>}
      </div>
    </div>
  );
}

/** Todas as métricas de um anúncio, da Meta e do CRM, mais o funil do vídeo. */
function AdDetail({ r, onClose }: { r: Row; onClose: () => void }) {
  const video = [
    { k: "Reproduções", v: r.video_plays || 0 },
    { k: "25%", v: r.video_p25 || 0 },
    { k: "50%", v: r.video_p50 || 0 },
    { k: "75%", v: r.video_p75 || 0 },
    { k: "95%", v: r.video_p95 || 0 },
  ];
  const vmax = Math.max(...video.map((x) => x.v), 1);
  const hasVideo = video.some((x) => x.v > 0);
  const cpc = r.clicks ? r.spend / r.clicks : null;

  return (
    <Sheet title={r.name || "Anúncio"} onClose={onClose}>
      <div className="space-y-5">
        {r.thumbnail_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={r.thumbnail_url} alt="" className="aspect-video w-full rounded-2xl object-cover" />
        )}
        <div className="space-y-1 text-[13px] text-p-muted">
          {r.campaign_name && (
            <div className="truncate">
              <span className="text-p-subtle">Campanha · </span>
              {r.campaign_name}
            </div>
          )}
          {r.adset_name && (
            <div className="truncate">
              <span className="text-p-subtle">Conjunto · </span>
              {r.adset_name}
            </div>
          )}
          {r.campaign_objective && <div className="text-p-subtle">{objectiveLabel(r.campaign_objective)}</div>}
        </div>

        <Group title="Meta Ads">
          <Stat k="Investido" v={brl(r.spend)} />
          <Stat k="Leads" v={int(r.metaLeads)} />
          <Stat k="Custo por lead" v={r.cpl != null ? brl(r.cpl) : "—"} />
          <Stat k="Impressões" v={r.impressions ? int(r.impressions) : "—"} />
          <Stat k="Alcance" v={r.reach ? int(r.reach) : "—"} />
          <Stat k="Cliques" v={r.clicks ? int(r.clicks) : "—"} />
          <Stat k="CTR" v={r.ctr != null ? pct(r.ctr) : "—"} />
          <Stat k="CPC" v={cpc != null ? brl(cpc) : "—"} />
        </Group>

        <Group title="No CRM">
          <Stat k="Leads recebidos" v={int(r.crmLeads)} />
          <Stat k="Agendaram" v={int(r.scheduled)} />
          <Stat k="Vendas" v={int(r.sales)} />
          <Stat k="Faturado" v={r.revenue ? brl(r.revenue) : "—"} />
          <Stat k="ROAS" v={r.roas != null ? `${r.roas.toFixed(2).replace(".", ",")}x` : "—"} />
          <Stat k="Lead → venda" v={r.crmLeads ? pct(r.sales / r.crmLeads) : "—"} />
        </Group>

        {hasVideo && (
          <section>
            <h3 className="mb-2 text-[13px] font-medium text-p-muted">Retenção do vídeo</h3>
            <div className="space-y-2">
              {video.map((x) => (
                <div key={x.k} className="flex items-center gap-3 text-[12px]">
                  <span className="w-20 shrink-0 text-p-subtle">{x.k}</span>
                  <div className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                    <div className="h-full rounded-full bg-white/70" style={{ width: `${(x.v / vmax) * 100}%` }} />
                  </div>
                  <span className="w-14 shrink-0 text-right tabular-nums text-p-fg2">{int(x.v)}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {r.permalink_url && (
          <a href={r.permalink_url} target="_blank" rel="noreferrer" className={cn(btn.secondary, "w-full")}>
            Ver anúncio no Facebook <ExternalLink className="size-4" />
          </a>
        )}
      </div>
    </Sheet>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 text-[13px] font-medium text-p-muted">{title}</h3>
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">{children}</dl>
    </section>
  );
}

function Stat({ k, v }: { k: string; v: string }) {
  return (
    <div className="min-w-0 rounded-xl bg-white/[0.03] px-3 py-2.5">
      <dt className="truncate text-[11px] text-p-subtle">{k}</dt>
      <dd className="truncate text-[15px] font-medium tabular-nums">{v}</dd>
    </div>
  );
}
