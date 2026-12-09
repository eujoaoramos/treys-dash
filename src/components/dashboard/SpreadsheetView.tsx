import type { CampaignRow } from "@/types";
import { objectiveLabel } from "@/lib/objectives";

const currency = (v: number) => `R$ ${v.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`;

export function SpreadsheetView({ rows }: { rows: CampaignRow[] }) {
  return (
    <div className="glass rounded-3xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-p-muted border-b border-p-line">
              <th className="px-4 py-3 font-medium">Campanha</th>
              <th className="px-4 py-3 font-medium">Objetivo</th>
              <th className="px-4 py-3 font-medium text-right">Impressões</th>
              <th className="px-4 py-3 font-medium text-right">Cliques</th>
              <th className="px-4 py-3 font-medium text-right">CTR</th>
              <th className="px-4 py-3 font-medium text-right">Investido</th>
              <th className="px-4 py-3 font-medium text-right">Leads</th>
              <th className="px-4 py-3 font-medium text-right">C/Lead</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-p-accent-soft last:border-0">
                <td className="px-4 py-3 text-p-fg font-medium">{r.name}</td>
                <td className="px-4 py-3 text-p-muted">{objectiveLabel(r.objective)}</td>
                <td className="px-4 py-3 text-right text-p-fg">
                  {r.impressions.toLocaleString("pt-BR")}
                </td>
                <td className="px-4 py-3 text-right text-p-fg">
                  {r.clicks.toLocaleString("pt-BR")}
                </td>
                <td className="px-4 py-3 text-right text-p-fg">{r.ctr.toFixed(2)}%</td>
                <td className="px-4 py-3 text-right text-p-fg">{currency(r.spend)}</td>
                <td className="px-4 py-3 text-right text-p-fg">
                  {r.leads.toLocaleString("pt-BR")}
                </td>
                <td className="px-4 py-3 text-right text-p-fg">
                  {r.leads > 0 ? currency(r.costPerLead) : "—"}
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-p-subtle">
                  Nenhuma campanha com dados nesse período/filtro.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
