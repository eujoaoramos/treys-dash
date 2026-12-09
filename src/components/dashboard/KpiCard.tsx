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
    <div className="glass rounded-3xl px-4 py-3.5 md:px-5 md:py-4 min-w-0">
      <div className="text-sm text-p-muted">{label}</div>
      <div className="mt-2 flex items-baseline justify-between gap-2">
        <span className="truncate text-xl font-semibold text-p-fg md:text-2xl">{value}</span>
        {delta && <span className="text-xs font-medium text-emerald-300">{delta}</span>}
      </div>
    </div>
  );
}
