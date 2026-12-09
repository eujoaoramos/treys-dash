import type { AdCreative } from "@/types";
import { objectiveLabel } from "@/lib/objectives";

export function CreativesTable({ creatives }: { creatives: AdCreative[] }) {
  return (
    <div className="rounded-2xl border border-[#e4e4e7] bg-white p-4 md:p-5">
      <div className="text-sm text-[#71717a] mb-3">Anúncios</div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        {creatives.map((ad) => (
          <div key={ad.id} className="rounded-xl border border-[#e4e4e7] overflow-hidden">
            {ad.thumbnail_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={ad.thumbnail_url}
                alt={ad.name || "criativo"}
                className="w-full h-28 object-cover"
              />
            ) : (
              <div className="w-full h-28 bg-[#f1f0fb]" />
            )}
            <div className="p-3 space-y-1">
              <div className="text-sm font-medium text-[#18181b] truncate">{ad.name || "—"}</div>
              {ad.campaign_objective && (
                <div className="text-[11px] text-[#7f77dd]">
                  {objectiveLabel(ad.campaign_objective)}
                </div>
              )}
              <div className="text-xs text-[#71717a]">R$ {ad.spend.toFixed(2)}</div>
              {ad.cost_per_lead != null && (
                <div className="text-xs text-[#71717a]">C/Lead: R$ {ad.cost_per_lead.toFixed(2)}</div>
              )}
              {ad.permalink_url && (
                <a
                  href={ad.permalink_url}
                  target="_blank"
                  className="text-[#7f77dd] text-xs underline"
                >
                  Ver anúncio ↗
                </a>
              )}
            </div>
          </div>
        ))}
        {creatives.length === 0 && (
          <div className="text-sm text-[#71717a]">Nenhum anúncio sincronizado ainda.</div>
        )}
      </div>
    </div>
  );
}
