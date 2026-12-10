"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Pencil, Trophy, X } from "lucide-react";
import { saveGoals } from "@/lib/workspaceActions";
import { fieldCls } from "./LeadDrawer";
import { initials } from "./LeadsBoard";

export type Goals = { leads: number | null; visits: number | null; sales: number | null; revenue: number | null };
export type GoalsActual = { leads: number; visits: number; sales: number; revenue: number; spend: number };
export type RankRow = { name: string; leads: number; sales: number; revenue: number };

const money = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

/** Metas do mês com progresso real (Meta + CRM) e ranking por responsável. */
export function GoalsView({
  clientId,
  token,
  month,
  goals,
  actual,
  ranking,
}: {
  clientId: string;
  token?: string;
  month: string;
  goals: Goals | null;
  actual: GoalsActual;
  ranking: RankRow[];
}) {
  const ctx = useMemo(() => ({ clientId, token }), [clientId, token]);
  const [editing, setEditing] = useState(false);
  const monthDate = new Date(`${month}T12:00:00`);
  const now = new Date();
  const daysInMonth = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0).getDate();
  const elapsed = Math.min(daysInMonth, now.getDate());
  const expectedPct = Math.round((elapsed / daysInMonth) * 100);

  const rows = [
    { key: "leads", label: "Leads", value: actual.leads, goal: goals?.leads, fmt: (v: number) => v.toLocaleString("pt-BR") },
    { key: "visits", label: "Visitas agendadas", value: actual.visits, goal: goals?.visits, fmt: (v: number) => v.toLocaleString("pt-BR") },
    { key: "sales", label: "Vendas", value: actual.sales, goal: goals?.sales, fmt: (v: number) => v.toLocaleString("pt-BR") },
    { key: "revenue", label: "Faturamento", value: actual.revenue, goal: goals?.revenue, fmt: money },
  ];
  const roas = actual.spend > 0 ? actual.revenue / actual.spend : null;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-[20px] font-semibold first-letter:uppercase tracking-[-0.02em]">{monthDate.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}</h2>
          <p className="text-[13px] text-p-muted">
            Dia {elapsed} de {daysInMonth} · o ideal é estar em {expectedPct}% de cada meta
          </p>
        </div>
        <button onClick={() => setEditing(true)} className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.05] px-4 text-[14px] font-medium">
          <Pencil className="size-4" /> {goals ? "Editar metas" : "Definir metas"}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {rows.map((r) => {
          const pct = r.goal ? Math.min(100, Math.round((r.value / r.goal) * 100)) : null;
          const behind = pct != null && pct < expectedPct - 10;
          return (
            <div key={r.key} className="glass rounded-[20px] p-4 md:p-5">
              <div className="text-[13px] text-p-muted">{r.label}</div>
              <div className="mt-2 text-[26px] font-semibold tabular-nums tracking-[-0.02em]">{r.fmt(r.value)}</div>
              {r.goal ? (
                <>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[0.08]">
                    <div className="h-full rounded-full bg-white transition-[width] duration-700" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="mt-2 flex text-[12px]">
                    <span className="flex-1 text-p-subtle">Meta {r.fmt(r.goal)}</span>
                    <span className={behind ? "text-amber-400" : pct! >= 100 ? "text-emerald-400" : "text-p-fg2"}>{pct}%</span>
                  </div>
                </>
              ) : (
                <div className="mt-3 text-[12px] text-p-subtle">Sem meta definida</div>
              )}
            </div>
          );
        })}
      </div>

      <div className="grid gap-3 lg:grid-cols-[1fr_320px]">
        <div className="glass rounded-[20px] p-4 md:p-5">
          <div className="mb-4 flex items-center gap-2 text-[15px] font-semibold">
            <Trophy className="size-4" /> Ranking do mês
          </div>
          {ranking.length === 0 ? (
            <p className="py-6 text-center text-[14px] text-p-subtle">Preencha o “Responsável” nos leads pra ver o ranking da equipe.</p>
          ) : (
            <ol className="space-y-1">
              {ranking.map((r, i) => (
                <li key={r.name} className="flex items-center gap-3 rounded-2xl px-2 py-2">
                  <span className="w-5 text-center text-[13px] tabular-nums text-p-subtle">{i + 1}</span>
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white/[0.08] text-[12px] font-semibold">{initials(r.name)}</span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[15px]">{r.name}</div>
                    <div className="text-[12px] text-p-muted">{r.leads} lead(s)</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[15px] font-semibold tabular-nums">{r.sales} venda(s)</div>
                    <div className="text-[12px] tabular-nums text-p-muted">{money(r.revenue)}</div>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>
        <div className="glass rounded-[20px] p-4 md:p-5">
          <div className="text-[15px] font-semibold">Retorno do mês</div>
          <dl className="mt-4 space-y-3 text-[14px]">
            <div className="flex"><dt className="flex-1 text-p-muted">Investido</dt><dd className="tabular-nums">{money(actual.spend)}</dd></div>
            <div className="flex"><dt className="flex-1 text-p-muted">Faturado</dt><dd className="tabular-nums">{money(actual.revenue)}</dd></div>
            <div className="flex border-t border-white/[0.06] pt-3"><dt className="flex-1 text-p-muted">ROAS</dt><dd className="font-semibold tabular-nums">{roas != null ? `${roas.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}x` : "—"}</dd></div>
            <div className="flex"><dt className="flex-1 text-p-muted">ROI</dt><dd className={roas != null && roas >= 1 ? "font-semibold tabular-nums text-emerald-400" : "font-semibold tabular-nums"}>{roas != null ? `${((roas - 1) * 100).toLocaleString("pt-BR", { maximumFractionDigits: 0 })}%` : "—"}</dd></div>
          </dl>
          <p className="mt-4 text-[12px] leading-relaxed text-p-subtle">ROAS = faturado ÷ investido. ROI = (faturado − investido) ÷ investido.</p>
        </div>
      </div>

      {editing && <GoalsSheet ctx={ctx} month={month} goals={goals} onClose={() => setEditing(false)} />}
    </div>
  );
}

function GoalsSheet({ ctx, month, goals, onClose }: { ctx: { clientId: string; token?: string }; month: string; goals: Goals | null; onClose: () => void }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    leads: goals?.leads?.toString() || "",
    visits: goals?.visits?.toString() || "",
    sales: goals?.sales?.toString() || "",
    revenue: goals?.revenue?.toString() || "",
  });
  const num = (v: string) => (v.trim() ? Number(v.replace(/\./g, "").replace(",", ".")) : null);
  const save = () =>
    start(async () => {
      try {
        await saveGoals(ctx, { month, leads: num(form.leads), visits: num(form.visits), sales: num(form.sales), revenue: num(form.revenue) });
        router.refresh();
        onClose();
      } catch (e: any) {
        setError(e.message || "Não foi possível salvar.");
      }
    });
  const field = (key: keyof typeof form, label: string, ph: string) => (
    <label className="block">
      <span className="mb-1.5 block text-[13px] text-p-muted">{label}</span>
      <input inputMode="decimal" className={fieldCls} placeholder={ph} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
    </label>
  );
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center" role="dialog" aria-modal="true" aria-label="Metas do mês">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-[440px] animate-[sheet-up_.22s_ease-out] rounded-t-[28px] border border-white/[0.08] bg-[#0E0E0E] p-5 pb-[max(env(safe-area-inset-bottom),20px)] md:rounded-[28px]">
        <div className="mb-4 flex items-center">
          <h2 className="flex-1 text-[17px] font-semibold">Metas do mês</h2>
          <button onClick={onClose} aria-label="Fechar" className="grid size-9 place-items-center rounded-full text-p-muted hover:bg-white/[0.06]">
            <X className="size-5" />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {field("leads", "Leads", "Ex.: 60")}
          {field("visits", "Visitas", "Ex.: 15")}
          {field("sales", "Vendas", "Ex.: 4")}
          {field("revenue", "Faturamento (R$)", "Ex.: 500000")}
        </div>
        {error && <p className="mt-3 rounded-xl bg-red-500/10 px-4 py-3 text-[14px] text-red-300">{error}</p>}
        <button onClick={save} disabled={pending} className="mt-5 inline-flex h-12 w-full items-center justify-center rounded-full bg-white text-[15px] font-semibold text-black disabled:opacity-60">
          {pending ? <LoaderCircle className="size-5 animate-spin" /> : "Salvar metas"}
        </button>
      </div>
    </div>
  );
}
