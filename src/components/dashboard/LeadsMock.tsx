"use client";

import { useMemo, useState } from "react";
import { MOCK_LEADS, STAGES } from "@/lib/leadsMock";

const dateFmt = (iso: string) =>
  new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

function StageBadge({ stage }: { stage: (typeof STAGES)[number] }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium"
      style={{ backgroundColor: `${stage.color}1a`, color: stage.color }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: stage.color }} />
      {stage.label}
    </span>
  );
}

export function LeadsMock() {
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return MOCK_LEADS;
    return MOCK_LEADS.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        l.campaignName.toLowerCase().includes(q) ||
        l.productName.toLowerCase().includes(q)
    );
  }, [search]);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#e4e4e7] bg-white p-5">
        <div className="text-sm font-medium text-[#18181b] mb-2">
          Parâmetros de rastreamento usados em cada lead
        </div>
        <p className="text-sm text-[#71717a] mb-3">
          Quando o recebimento de leads da Meta estiver conectado, cada lead chega com esses
          dados — é isso que deixa claro de qual anúncio e campanha ele veio:
        </p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
          {[
            ["Plataforma", "Instagram ou Facebook"],
            ["Campanha", "nome + objetivo da campanha"],
            ["Anúncio / Criativo", "qual peça gerou o clique"],
            ["Formulário", "qual formulário/form da Meta"],
            ["Produto / Empreendimento", "imóvel associado ao anúncio"],
            ["Data e hora do lead", "momento exato da conversão"],
            ["ID do clique (fbclid)", "rastreio ponta a ponta"],
            ["Responsável", "quem está atendendo"],
          ].map(([label, desc]) => (
            <div key={label} className="rounded-xl bg-[#f6f6f8] p-3">
              <div className="font-medium text-[#18181b]">{label}</div>
              <div className="text-[#71717a]">{desc}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-[#e4e4e7] bg-white overflow-hidden">
        <div className="p-4 border-b border-[#e4e4e7]">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Pesquisar por nome, campanha ou produto…"
            className="w-full max-w-sm rounded-xl border border-[#e4e4e7] px-3 py-2 text-sm text-[#18181b]"
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[#71717a] border-b border-[#e4e4e7]">
                <th className="px-4 py-3 font-medium">Lead</th>
                <th className="px-4 py-3 font-medium">Origem (campanha / anúncio)</th>
                <th className="px-4 py-3 font-medium">Produto</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Responsável</th>
                <th className="px-4 py-3 font-medium text-right">Recebido em</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((lead) => {
                const stage = STAGES.find((s) => s.id === lead.stage)!;
                return (
                  <tr key={lead.id} className="border-b border-[#f1f0fb] last:border-0 align-top">
                    <td className="px-4 py-3">
                      <div className="font-medium text-[#18181b]">{lead.name}</div>
                      <div className="text-xs text-[#71717a]">{lead.phone}</div>
                      {lead.email && <div className="text-xs text-[#71717a]">{lead.email}</div>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-[#18181b]">{lead.campaignName}</div>
                      <div className="text-xs text-[#7f77dd]">{lead.campaignObjective}</div>
                      <div className="text-xs text-[#71717a]">{lead.adName}</div>
                      <div className="text-[11px] text-[#a1a1aa]">
                        {lead.platform === "instagram" ? "Instagram" : "Facebook"} · {lead.formName}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[#18181b]">{lead.productName}</td>
                    <td className="px-4 py-3">
                      <StageBadge stage={stage} />
                    </td>
                    <td className="px-4 py-3 text-[#18181b]">{lead.responsavel}</td>
                    <td className="px-4 py-3 text-right text-[#71717a]">{dateFmt(lead.createdAt)}</td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[#a1a1aa]">
                    Nenhum lead encontrado pra essa busca.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
