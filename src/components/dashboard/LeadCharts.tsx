"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
} from "recharts";
import { useEffect, useState } from "react";
import type { CampaignOption, CampaignRow, Lead } from "@/types";
import { channelLabel } from "@/lib/leadSources";

const CATEGORY_COLORS = ["#a78bfa", "#5eead4", "#f0abfc", "#7dd3fc", "#fcd5b5", "#fca5a5", "#71717a"];
const tooltipStyle = { background: "rgba(17,17,20,0.92)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, fontSize: 12, color: "#f4f4f5" };

const shortDate = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

/** true em telas estreitas (celular), pra encolher os rótulos dos gráficos. */
function useNarrow() {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 640px)");
    const update = () => setNarrow(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return narrow;
}

function Card({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="glass rounded-3xl p-4 md:p-5">
      <div className="text-sm text-p-muted">{title}</div>
      {subtitle && <div className="text-xs text-p-subtle">{subtitle}</div>}
      <div className="mt-3">{children}</div>
    </div>
  );
}

/** Rótulo do eixo em uma linha só, cortado com "…" (o recharts quebra em várias linhas). */
function SingleLineTick({ x, y, payload, max }: any) {
  const text: string = payload?.value || "";
  const label = text.length > max ? `${text.slice(0, max)}…` : text;
  return (
    <text x={x} y={y} dy={4} textAnchor="end" fontSize={11} fill="#a1a1aa">
      <title>{text}</title>
      {label}
    </text>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <div className="flex h-[220px] items-center justify-center text-center text-sm text-p-subtle">
      {text}
    </div>
  );
}

function countBy(leads: Lead[], key: (l: Lead) => string) {
  const map = new Map<string, number>();
  for (const l of leads) map.set(key(l), (map.get(key(l)) || 0) + 1);
  return Array.from(map.entries())
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);
}

export function LeadCharts({
  dailySeries,
  campaignRows,
  panelLeads,
  campaigns,
}: {
  dailySeries: { date: string; leads: number; spend: number }[];
  campaignRows: CampaignRow[];
  panelLeads: Lead[];
  campaigns: CampaignOption[];
}) {
  const narrow = useNarrow();
  const perDay = dailySeries.map((d) => ({ name: shortDate(d.date), Leads: d.leads }));
  const hasDaily = perDay.some((d) => d.Leads > 0);

  const perCampaign = campaignRows
    .filter((c) => c.leads > 0)
    .sort((a, b) => b.leads - a.leads)
    .slice(0, 8)
    .map((c) => ({
      name: c.name,
      fullName: c.name,
      Leads: c.leads,
      cpl: c.costPerLead,
    }));

  const byChannel = countBy(panelLeads, (l) => channelLabel(l.channel) || "Não informado");
  const campaignName = (id: string | null) =>
    (id && campaigns.find((c) => c.id === id)?.name) || "Sem campanha / orgânico";
  const byCrmCampaign = countBy(panelLeads, (l) => campaignName(l.campaign_id)).slice(0, 8);

  return (
    <div className="space-y-4">
      <Card title="Leads por dia" subtitle="Cadastros + conversas iniciadas (Meta)">
        {hasDaily ? (
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={perDay} margin={{ left: -20, right: 8 }}>
              <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.06)" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#a1a1aa" }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#a1a1aa" }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
              <Bar dataKey="Leads" fill={CATEGORY_COLORS[0]} radius={[4, 4, 0, 0]} maxBarSize={28} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <Empty text="Nenhum lead da Meta no período. Clique em “Atualizar dados” se acabou de mudar algo." />
        )}
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card title="Leads por campanha" subtitle="Meta · as 8 que mais geraram leads">
          {perCampaign.length ? (
            <ResponsiveContainer width="100%" height={Math.max(160, perCampaign.length * 34)}>
              <BarChart data={perCampaign} layout="vertical" margin={{ left: 0, right: 16 }}>
                <XAxis type="number" hide allowDecimals={false} />
                <YAxis
                  dataKey="name"
                  type="category"
                  width={narrow ? 118 : 210}
                  tick={<SingleLineTick max={narrow ? 15 : 26} />}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  cursor={{ fill: "rgba(255,255,255,0.04)" }}
                  formatter={(value: number, _n, item: any) => [
                    `${value} · C/Lead R$ ${item.payload.cpl.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
                    "Leads",
                  ]}
                  labelFormatter={(_l, payload: any) => payload?.[0]?.payload?.fullName || ""}
                />
                <Bar dataKey="Leads" fill={CATEGORY_COLORS[1]} radius={[0, 4, 4, 0]} barSize={16} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <Empty text="Nenhuma campanha gerou leads no período." />
          )}
        </Card>

        <Card title="Leads cadastrados por origem" subtitle={`CRM · ${panelLeads.length} lead(s) no período`}>
          {byChannel.length ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={byChannel} dataKey="value" nameKey="name" innerRadius={55} outerRadius={80} paddingAngle={2}>
                  {byChannel.map((_, i) => (
                    <Cell key={i} fill={CATEGORY_COLORS[i % CATEGORY_COLORS.length]} stroke="#0b0b0f" strokeWidth={2} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 12, color: "#a1a1aa" }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <Empty text="Nenhum lead cadastrado no CRM nesse período. Cadastre na aba Leads, escolhendo canal e campanha." />
          )}
        </Card>
      </div>

      {byCrmCampaign.length > 0 && (
        <Card title="Leads cadastrados por campanha" subtitle="CRM · de qual campanha veio cada lead registrado">
          <ResponsiveContainer width="100%" height={Math.max(120, byCrmCampaign.length * 34)}>
            <BarChart data={byCrmCampaign} layout="vertical" margin={{ left: 0, right: 16 }}>
              <XAxis type="number" hide allowDecimals={false} />
              <YAxis
                dataKey="name"
                type="category"
                width={narrow ? 130 : 300}
                tick={<SingleLineTick max={narrow ? 17 : 40} />}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
              <Bar dataKey="value" name="Leads" fill={CATEGORY_COLORS[3]} radius={[0, 4, 4, 0]} barSize={16} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      )}
    </div>
  );
}
