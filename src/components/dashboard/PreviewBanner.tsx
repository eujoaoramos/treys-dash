export function PreviewBanner({ text }: { text: string }) {
  return (
    <div className="mb-6 flex items-center gap-2 rounded-xl border border-amber-400/20 bg-amber-400/10 px-4 py-3 text-sm text-amber-200">
      <span className="text-base">👁️</span>
      <span>{text}</span>
    </div>
  );
}
