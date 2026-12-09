export function KpiCard({
  label,
  value,
  delta,
}: {
  label: string;
  value: string;
  delta?: string;
}) {
  return (
    <div className="rounded-2xl border border-[#e4e4e7] bg-white px-4 py-3.5 md:px-5 md:py-4 min-w-0">
      <div className="text-sm text-[#71717a]">{label}</div>
      <div className="mt-2 flex items-baseline justify-between gap-2">
        <span className="truncate text-xl font-semibold text-[#18181b] md:text-2xl">{value}</span>
        {delta && <span className="text-xs font-medium text-[#16a34a]">{delta}</span>}
      </div>
    </div>
  );
}
