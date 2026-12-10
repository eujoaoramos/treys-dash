"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
} from "recharts";
import type { MetricsBreakdown } from "@/types";

const CATEGORY_COLORS = ["#FAFAFA", "#A3A3A3", "#737373", "#D4D4D4", "#525252", "#E5E5E5", "#404040"];

function aggregate(rows: MetricsBreakdown[], dimension: string, metric: "leads" | "impressions") {
  const map = new Map<string, number>();
  for (const r of rows.filter((r) => r.dimension === dimension)) {
    map.set(r.dimension_value, (map.get(r.dimension_value) || 0) + Number(r[metric] || 0));
  }
  return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
}

export function DemographicsCharts({ breakdown }: { breakdown: MetricsBreakdown[] }) {
  // Mostra por leads; se o período não tem nenhum lead, cai pra impressões
  // pra não deixar os gráficos vazios.
  const hasLeads = breakdown.some((r) => Number(r.leads) > 0);
  const metric = hasLeads ? "leads" : "impressions";
  const word = hasLeads ? "Leads" : "Impressões";
  const age = aggregate(breakdown, "age", metric).sort((a, b) => a.name.localeCompare(b.name));
  const gender = aggregate(breakdown, "gender", metric).filter((d) => d.value > 0);
  const platform = aggregate(breakdown, "platform", metric).filter((d) => d.value > 0);

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div className="glass rounded-3xl p-4 md:p-5">
        <div className="text-sm text-p-muted mb-3">{word} por idade</div>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={age} layout="vertical" margin={{ left: 10 }}>
            <XAxis type="number" hide />
            <YAxis
              dataKey="name"
              type="category"
              width={50}
              tick={{ fontSize: 12, fill: "#a1a1aa" }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip contentStyle={{ background: "rgba(17,17,20,0.92)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, fontSize: 12, color: "#f4f4f5" }} itemStyle={{ color: "#f4f4f5" }} labelStyle={{ color: "#a1a1aa" }} />
            <Bar dataKey="value" fill={CATEGORY_COLORS[0]} radius={[0, 4, 4, 0]} barSize={14} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <DonutCard title={`${word} por gênero`} data={gender} />
      <DonutCard title={`${word} por plataforma`} data={platform} />
    </div>
  );
}

function DonutCard({ title, data }: { title: string; data: { name: string; value: number }[] }) {
  return (
    <div className="glass rounded-3xl p-4 md:p-5">
      <div className="text-sm text-p-muted mb-3">{title}</div>
      <ResponsiveContainer width="100%" height={200}>
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius={50}
            outerRadius={75}
            paddingAngle={2}
          >
            {data.map((_, i) => (
              <Cell
                key={i}
                fill={CATEGORY_COLORS[i % CATEGORY_COLORS.length]}
                stroke="#0b0b0f"
                strokeWidth={2}
              />
            ))}
          </Pie>
          <Tooltip contentStyle={{ background: "rgba(17,17,20,0.92)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, fontSize: 12, color: "#f4f4f5" }} itemStyle={{ color: "#f4f4f5" }} labelStyle={{ color: "#a1a1aa" }} />
          <Legend wrapperStyle={{ fontSize: 12, color: "#a1a1aa" }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
