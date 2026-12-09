export function PreviewBanner({ text }: { text: string }) {
  return (
    <div className="mb-6 flex items-center gap-2 rounded-xl border border-[#f5d0a9] bg-[#fef6ea] px-4 py-3 text-sm text-[#92620c]">
      <span className="text-base">👁️</span>
      <span>{text}</span>
    </div>
  );
}
