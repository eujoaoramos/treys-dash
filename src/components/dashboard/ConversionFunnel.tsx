import type { DashboardSummary } from "@/types";

// degraus do funil: do azul-gelo ao lilás/rosa, como os reflexos da opala
// degraus em cinza: do mais claro (topo) ao branco (venda) — sem cor decorativa
const RAMP = [
  "rgba(255,255,255,0.10)",
  "rgba(255,255,255,0.14)",
  "rgba(255,255,255,0.20)",
  "rgba(255,255,255,0.28)",
  "rgba(255,255,255,0.40)",
  "rgba(255,255,255,0.92)",
];

export function ConversionFunnel({ summary }: { summary: DashboardSummary }) {
  const stages = [
    { label: "Impressões", value: summary.impressions },
    { label: "Cliques", value: summary.clicks },
    { label: "Leads", value: summary.leads },
    { label: "Agendaram", value: summary.scheduled },
    { label: "Compareceram", value: summary.attended },
    { label: "Vendas", value: summary.sales },
  ];

  const max = stages[0].value || 1;

  return (
    <div className="glass rounded-3xl p-4 md:p-5">
      <div className="mb-4">
        <div className="text-sm text-p-muted">Funil de conversão</div>
        <div className="text-xs text-p-subtle">
          Leads = cadastros + conversas iniciadas (Meta) · Agendaram, Compareceram e Vendas vêm do CRM
        </div>
      </div>
      <div className="space-y-2">
        {stages.map((stage, i) => {
          const widthPct = Math.max((stage.value / max) * 100, stage.value > 0 ? 4 : 1.5);
          const prev = i > 0 ? stages[i - 1].value : null;
          const convRate = prev && prev > 0 ? (stage.value / prev) * 100 : null;
          return (
            <div key={stage.label} className="flex items-center gap-3">
              <div className="w-20 shrink-0 text-xs text-p-muted text-right md:w-24">{stage.label}</div>
              <div className="flex-1">
                <div
                  className="h-9 rounded-lg flex items-center px-3 transition-all"
                  style={{
                    width: `${widthPct}%`,
                    minWidth: "90px",
                    background: RAMP[i],
                    boxShadow: "inset 0 1px 0 rgba(255,255,255,0.12)",
                  }}
                >
                  <span className={`text-xs font-semibold tabular-nums ${i === 5 ? "text-black" : "text-p-fg"}`}>
                    {stage.value.toLocaleString("pt-BR")}
                  </span>
                </div>
              </div>
              <div className="w-11 shrink-0 text-xs text-p-subtle md:w-16">
                {convRate != null ? `${convRate.toFixed(1)}%` : ""}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
