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
      <div className="glass rounded-3xl p-5">
        <div className="text-sm font-medium text-p-fg mb-2">
          Parâmetros de rastreamento usados em cada lead
        </div>
        <p className="text-sm text-p-muted mb-3">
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
            <div key={label} className="rounded-xl bg-p-surface2 p-3">
              <div className="font-medium text-p-fg">{label}</div>
              <div className="text-p-muted">{desc}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="glass rounded-3xl overflow-hidden">
        <div className="p-4 border-b border-p-line">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Pesquisar por nome, campanha ou produto…"
            className="w-full max-w-sm rounded-xl border border-p-line px-3 py-2 text-sm text-p-fg"
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-p-muted border-b border-p-line">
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
                  <tr key={lead.id} className="border-b border-p-accent-soft last:border-0 align-top">
                    <td className="px-4 py-3">
                      <div className="font-medium text-p-fg">{lead.name}</div>
                      <div className="text-xs text-p-muted">{lead.phone}</div>
                      {lead.email && <div className="text-xs text-p-muted">{lead.email}</div>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-p-fg">{lead.campaignName}</div>
                      <div className="text-xs text-p-accent-fg">{lead.campaignObjective}</div>
                      <div className="text-xs text-p-muted">{lead.adName}</div>
                      <div className="text-[11px] text-p-subtle">
                        {lead.platform === "instagram" ? "Instagram" : "Facebook"} · {lead.formName}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-p-fg">{lead.productName}</td>
                    <td className="px-4 py-3">
                      <StageBadge stage={stage} />
                    </td>
                    <td className="px-4 py-3 text-p-fg">{lead.responsavel}</td>
                    <td className="px-4 py-3 text-right text-p-muted">{dateFmt(lead.createdAt)}</td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-p-subtle">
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
