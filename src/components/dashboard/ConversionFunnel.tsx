import type { DashboardSummary } from "@/types";

const RAMP = ["#ede9fe", "#ddd6fe", "#c4b5fd", "#a78bfa", "#8b5cf6", "#6d28d9"];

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
    <div className="rounded-2xl border border-[#e4e4e7] bg-white p-4 md:p-5">
      <div className="mb-4">
        <div className="text-sm text-[#71717a]">Funil de conversão</div>
        <div className="text-xs text-[#a1a1aa]">
          Leads = cadastros + conversas iniciadas (Meta) · Agendaram, Compareceram e Vendas vêm do CRM
        </div>
      </div>
      <div className="space-y-2">
        {stages.map((stage, i) => {
          const widthPct = Math.max((stage.value / max) * 100, stage.value > 0 ? 4 : 1.5);
          const prev = i > 0 ? stages[i - 1].value : null;
          const convRate = prev && prev > 0 ? (stage.value / prev) * 100 : null;
          const dark = i >= 4;
          return (
            <div key={stage.label} className="flex items-center gap-3">
              <div className="w-20 shrink-0 text-xs text-[#71717a] text-right md:w-24">{stage.label}</div>
              <div className="flex-1">
                <div
                  className="h-9 rounded-lg flex items-center px-3 transition-all"
                  style={{
                    width: `${widthPct}%`,
                    minWidth: "90px",
                    backgroundColor: RAMP[i],
                  }}
                >
                  <span className={`text-xs font-semibold ${dark ? "text-white" : "text-[#3b0764]"}`}>
                    {stage.value.toLocaleString("pt-BR")}
                  </span>
                </div>
              </div>
              <div className="w-11 shrink-0 text-xs text-[#a1a1aa] md:w-16">
                {convRate != null ? `${convRate.toFixed(1)}%` : ""}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
