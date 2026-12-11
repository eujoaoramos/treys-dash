import Link from "next/link";
import { ChevronRight, Target } from "lucide-react";
import type { Goals, GoalsActual } from "./GoalsView";

const money = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const num = (v: number) => v.toLocaleString("pt-BR");

/** Cor da barra: vermelho (0%) → amarelo (50%) → verde (100%), sem saturação exagerada. */
function barColor(pct: number) {
  const hue = Math.round(Math.max(0, Math.min(1, pct)) * 130); // 0 vermelho · 50 amarelo · 130 verde
  return `hsl(${hue} 62% 50%)`;
}

type Bar = { key: string; label: string; actual: number; goal: number; fmt: (v: number) => string; hint?: string };

/**
 * Metas do mês no painel principal: cruza o que foi definido em Metas com o
 * resultado real (leads da Meta e do CRM, vendas e faturamento do CRM).
 */
export function GoalBars({
  goals,
  actual,
  crmLeadsMonth,
  metasHref,
}: {
  goals: Goals | null;
  actual: GoalsActual;
  crmLeadsMonth: number;
  metasHref: string;
}) {
  const now = new Date();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const pace = now.getDate() / daysInMonth; // quanto do mês já passou
  const month = now.toLocaleDateString("pt-BR", { month: "long" });

  const bars: Bar[] = [
    goals?.leads ? { key: "leads", label: "Leads", actual: Math.max(actual.leads, crmLeadsMonth), goal: goals.leads, fmt: num, hint: `Meta Ads ${num(actual.leads)} · CRM ${num(crmLeadsMonth)}` } : null,
    goals?.revenue ? { key: "revenue", label: "Faturamento", actual: actual.revenue, goal: goals.revenue, fmt: money, hint: actual.spend > 0 ? `ROAS ${(actual.revenue / actual.spend).toFixed(2).replace(".", ",")}x sobre ${money(actual.spend)} investidos` : undefined } : null,
    goals?.sales ? { key: "sales", label: "Vendas", actual: actual.sales, goal: goals.sales, fmt: num } : null,
    goals?.visits ? { key: "visits", label: "Visitas", actual: actual.visits, goal: goals.visits, fmt: num } : null,
  ].filter(Boolean) as Bar[];

  if (!bars.length) {
    return (
      <Link href={metasHref} className="glass flex min-w-0 items-center gap-3 rounded-[20px] px-5 py-4 transition hover:bg-white/[0.04]">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white/[0.06]">
          <Target className="size-[18px]" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-[15px] font-medium">Defina as metas de {month}</div>
          <div className="truncate text-[13px] text-p-muted">Leads e faturamento aparecem aqui com o progresso do mês.</div>
        </div>
        <ChevronRight className="size-4 shrink-0 text-p-subtle" />
      </Link>
    );
  }

  return (
    <section className="min-w-0">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-[15px] font-semibold">
          Metas de <span className="capitalize">{month}</span>
        </h2>
        <Link href={metasHref} className="inline-flex items-center gap-1 text-[13px] text-p-muted hover:text-p-fg">
          Editar <ChevronRight className="size-3.5" />
        </Link>
      </div>
      <div className="grid min-w-0 gap-3 md:grid-cols-2">
        {bars.map((b) => {
          const pct = b.goal > 0 ? b.actual / b.goal : 0;
          const ahead = pct >= pace;
          const status = pct >= 1 ? "Meta batida" : ahead ? "No ritmo" : "Abaixo do ritmo";
          return (
            <div key={b.key} className="glass min-w-0 rounded-[20px] p-5">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-[13px] text-p-muted">{b.label}</span>
                <span className="text-[13px] font-medium tabular-nums" style={{ color: barColor(pct) }}>
                  {Math.round(pct * 100)}%
                </span>
              </div>
              <div className="mt-1 flex min-w-0 items-baseline gap-1.5">
                <span className="truncate text-[24px] font-semibold tabular-nums tracking-[-0.02em]">{b.fmt(b.actual)}</span>
                <span className="shrink-0 text-[14px] tabular-nums text-p-subtle">/ {b.fmt(b.goal)}</span>
              </div>
              <div
                className="relative mt-3 h-2.5 overflow-hidden rounded-full bg-white/[0.07]"
                role="progressbar"
                aria-label={`${b.label}: ${Math.round(pct * 100)}% da meta`}
                aria-valuenow={Math.round(pct * 100)}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${Math.min(100, pct * 100)}%`, background: barColor(pct) }} />
                {/* onde deveria estar hoje, pelo ritmo do mês */}
                <span className="absolute inset-y-0 w-0.5 bg-white/50" style={{ left: `calc(${pace * 100}% - 1px)` }} title="Ritmo esperado para hoje" />
              </div>
              <div className="mt-2 flex min-w-0 items-center justify-between gap-2 text-[12px]">
                <span className={ahead ? "text-p-fg2" : "text-amber-300/90"}>{status}</span>
                {b.hint && <span className="truncate text-p-subtle">{b.hint}</span>}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
