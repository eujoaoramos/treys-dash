"use client";

import { useState } from "react";
import { MOCK_LEADS, STAGES, type MockLead, type MockLeadStageId } from "@/lib/leadsMock";

type Column = { id: MockLeadStageId; label: string; color: string };

const dateFmt = (iso: string) =>
  new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

export function CrmKanbanMock() {
  const [columns, setColumns] = useState<Column[]>(STAGES.map((s) => ({ ...s })));
  const [leads, setLeads] = useState<MockLead[]>(MOCK_LEADS);
  const [editingColumn, setEditingColumn] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [addingCardTo, setAddingCardTo] = useState<string | null>(null);
  const [newCardName, setNewCardName] = useState("");

  function moveLead(leadId: string, toStage: MockLeadStageId) {
    setLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, stage: toStage } : l)));
  }

  function renameColumn(id: string, label: string) {
    setColumns((prev) => prev.map((c) => (c.id === id ? { ...c, label } : c)));
  }

  function addColumn() {
    const id = `coluna_${Date.now()}` as MockLeadStageId;
    setColumns((prev) => [...prev, { id, label: "Nova coluna", color: "#7f77dd" }]);
  }

  function removeColumn(id: string) {
    setColumns((prev) => prev.filter((c) => c.id !== id));
    setLeads((prev) => prev.filter((l) => l.stage !== id));
  }

  function addCard(columnId: MockLeadStageId) {
    if (!newCardName.trim()) return;
    const id = `novo_${Date.now()}`;
    setLeads((prev) => [
      ...prev,
      {
        id,
        name: newCardName.trim(),
        phone: "—",
        email: null,
        platform: "instagram",
        campaignName: "—",
        campaignObjective: "—",
        adName: "—",
        formName: "—",
        productName: "—",
        responsavel: "Você",
        stage: columnId,
        createdAt: new Date().toISOString(),
      },
    ]);
    setNewCardName("");
    setAddingCardTo(null);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-[#71717a]">
          Arraste os cards entre as colunas. Renomeie, adicione ou remova colunas pra deixar do
          seu jeito — isso é só uma prévia, ainda não está ligado a leads reais.
        </p>
        <button
          onClick={addColumn}
          className="shrink-0 rounded-lg border border-[#e4e4e7] bg-white px-3 py-1.5 text-sm text-[#18181b] hover:bg-[#f6f6f8]"
        >
          + Nova coluna
        </button>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-4">
        {columns.map((col) => {
          const cards = leads.filter((l) => l.stage === col.id);
          return (
            <div
              key={col.id}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (draggingId) moveLead(draggingId, col.id);
                setDraggingId(null);
              }}
              className="w-72 shrink-0 rounded-2xl border-t-4 bg-[#f6f6f8] p-3"
              style={{ borderTopColor: col.color }}
            >
              <div className="flex items-center justify-between mb-3 px-1">
                {editingColumn === col.id ? (
                  <input
                    autoFocus
                    defaultValue={col.label}
                    onBlur={(e) => {
                      renameColumn(col.id, e.target.value || col.label);
                      setEditingColumn(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                    }}
                    className="w-full rounded-md border border-[#e4e4e7] px-2 py-1 text-sm"
                  />
                ) : (
                  <button
                    onClick={() => setEditingColumn(col.id)}
                    className="text-sm font-semibold text-[#18181b] text-left hover:underline"
                    title="Clique para renomear"
                  >
                    {col.label} <span className="text-[#a1a1aa] font-normal">({cards.length})</span>
                  </button>
                )}
                <button
                  onClick={() => removeColumn(col.id)}
                  className="text-[#a1a1aa] hover:text-red-500 text-xs px-1"
                  title="Remover coluna"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-2">
                {cards.map((lead) => (
                  <div
                    key={lead.id}
                    draggable
                    onDragStart={() => setDraggingId(lead.id)}
                    className="cursor-grab rounded-xl border border-[#e4e4e7] bg-white p-3 shadow-sm active:cursor-grabbing"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-[#18181b]">{lead.name}</span>
                      <span className="text-[10px] text-[#a1a1aa]">{dateFmt(lead.createdAt)}</span>
                    </div>
                    <div className="text-xs text-[#71717a] mt-1">{lead.productName}</div>
                    <div className="text-[11px] text-[#7f77dd] mt-1 truncate">{lead.campaignName}</div>
                    <div className="flex items-center justify-between mt-2 text-[11px] text-[#a1a1aa]">
                      <span>{lead.phone}</span>
                      <span>{lead.responsavel}</span>
                    </div>
                  </div>
                ))}
              </div>

              {addingCardTo === col.id ? (
                <div className="mt-2 space-y-1">
                  <input
                    autoFocus
                    value={newCardName}
                    onChange={(e) => setNewCardName(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && addCard(col.id)}
                    placeholder="Nome do lead"
                    className="w-full rounded-md border border-[#e4e4e7] px-2 py-1 text-sm"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => addCard(col.id)}
                      className="text-xs rounded-md bg-[#18181b] text-white px-2 py-1"
                    >
                      Adicionar
                    </button>
                    <button
                      onClick={() => setAddingCardTo(null)}
                      className="text-xs text-[#71717a] px-2 py-1"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => setAddingCardTo(col.id)}
                  className="mt-2 w-full rounded-lg px-2 py-1.5 text-left text-xs text-[#71717a] hover:bg-white"
                >
                  + Novo lead
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
