export function VideoFunnel({
  p25,
  p50,
  p75,
  p95,
}: {
  p25: number;
  p50: number;
  p75: number;
  p95: number;
}) {
  const steps = [
    { label: "Views 25%", value: p25 },
    { label: "Views 50%", value: p50 },
    { label: "Views 75%", value: p75 },
    { label: "Views 95%", value: p95 },
  ];
  const max = Math.max(1, p25);

  return (
    <div className="rounded-2xl border border-[#e4e4e7] bg-white p-4 md:p-5">
      <div className="text-sm text-[#71717a] mb-4">Funil de vídeo</div>
      <div className="space-y-3">
        {steps.map((s) => (
          <div key={s.label}>
            <div className="flex justify-between text-sm mb-1">
              <span className="text-[#71717a]">{s.label}</span>
              <span className="font-medium text-[#18181b]">{s.value.toLocaleString("pt-BR")}</span>
            </div>
            <div className="h-2 rounded-full bg-[#f1f0fb] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#7f77dd]"
                style={{ width: `${(s.value / max) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
