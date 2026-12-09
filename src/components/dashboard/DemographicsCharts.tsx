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

const CATEGORY_COLORS = ["#7f77dd", "#1d9e75", "#d85a30", "#378add", "#ef9f27"];

function aggregate(rows: MetricsBreakdown[], dimension: string) {
  const map = new Map<string, number>();
  for (const r of rows.filter((r) => r.dimension === dimension)) {
    map.set(r.dimension_value, (map.get(r.dimension_value) || 0) + r.impressions);
  }
  return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
}

export function DemographicsCharts({ breakdown }: { breakdown: MetricsBreakdown[] }) {
  const age = aggregate(breakdown, "age").sort((a, b) => a.name.localeCompare(b.name));
  const gender = aggregate(breakdown, "gender");
  const platform = aggregate(breakdown, "platform");

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div className="rounded-2xl border border-[#e4e4e7] bg-white p-5">
        <div className="text-sm text-[#71717a] mb-3">Impressões por idade</div>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={age} layout="vertical" margin={{ left: 10 }}>
            <XAxis type="number" hide />
            <YAxis
              dataKey="name"
              type="category"
              width={50}
              tick={{ fontSize: 12, fill: "#71717a" }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip contentStyle={{ background: "#ffffff", border: "1px solid #e4e4e7" }} />
            <Bar dataKey="value" fill={CATEGORY_COLORS[0]} radius={[0, 4, 4, 0]} barSize={14} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <DonutCard title="Impressões por gênero" data={gender} />
      <DonutCard title="Impressões por plataforma" data={platform} />
    </div>
  );
}

function DonutCard({ title, data }: { title: string; data: { name: string; value: number }[] }) {
  return (
    <div className="rounded-2xl border border-[#e4e4e7] bg-white p-5">
      <div className="text-sm text-[#71717a] mb-3">{title}</div>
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
                stroke="#ffffff"
                strokeWidth={2}
              />
            ))}
          </Pie>
          <Tooltip contentStyle={{ background: "#ffffff", border: "1px solid #e4e4e7" }} />
          <Legend wrapperStyle={{ fontSize: 12, color: "#71717a" }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
