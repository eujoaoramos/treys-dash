"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarCheck, Check, ChevronLeft, ChevronRight, LoaderCircle, MapPin, MessageCircle, Phone, Plus, Trash2, Users, X } from "lucide-react";
import type { Lead } from "@/types";
import { deleteTask, saveTask, toggleTask } from "@/lib/workspaceActions";
import { fieldCls, whatsappLink } from "./LeadDrawer";
import { cn } from "@/lib/utils";

export type Task = {
  id: string;
  title: string;
  kind: string;
  due_at: string;
  done: boolean;
  lead_id: string | null;
  notes: string | null;
};

const KINDS = [
  { id: "tarefa", label: "Tarefa", Icon: CalendarCheck },
  { id: "ligacao", label: "Ligação", Icon: Phone },
  { id: "whatsapp", label: "WhatsApp", Icon: MessageCircle },
  { id: "visita", label: "Visita", Icon: MapPin },
  { id: "reuniao", label: "Reunião", Icon: Users },
] as const;
const kindOf = (id: string) => KINDS.find((k) => k.id === id) || KINDS[0];

const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const time = (iso: string) => new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
const toLocalInput = (d: Date) => {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

/** Agenda: tarefas, ligações e visitas por dia, ligadas (ou não) a um lead. */
export function AgendaView({ clientId, token, tasks, leads }: { clientId: string; token?: string; tasks: Task[]; leads: Lead[] }) {
  const router = useRouter();
  const ctx = useMemo(() => ({ clientId, token }), [clientId, token]);
  const [selected, setSelected] = useState(() => startOfDay(new Date()));
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [editing, setEditing] = useState<Task | "new" | null>(null);
  const [, start] = useTransition();
  const [local, setLocal] = useState<Record<string, boolean>>({});

  const leadById = useMemo(() => new Map(leads.map((l) => [l.id, l])), [leads]);
  const today = startOfDay(new Date());
  const isDone = (t: Task) => local[t.id] ?? t.done;

  const byDay = useMemo(() => {
    const m = new Map<string, Task[]>();
    tasks.forEach((t) => {
      const k = dayKey(new Date(t.due_at));
      m.set(k, [...(m.get(k) || []), t]);
    });
    return m;
  }, [tasks]);

  const overdue = tasks.filter((t) => !isDone(t) && new Date(t.due_at) < today);
  const dayTasks = (byDay.get(dayKey(selected)) || []).sort((a, b) => a.due_at.localeCompare(b.due_at));
  const pendingToday = (byDay.get(dayKey(today)) || []).filter((t) => !isDone(t)).length;

  const toggle = (t: Task) => {
    const v = !isDone(t);
    setLocal((s) => ({ ...s, [t.id]: v }));
    start(async () => {
      try {
        await toggleTask(ctx, t.id, v);
        router.refresh();
      } catch {
        setLocal((s) => ({ ...s, [t.id]: !v }));
      }
    });
  };

  // faixa de 14 dias a partir de ontem (celular)
  const strip = Array.from({ length: 14 }, (_, i) => new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1 + i));

  const label = selected.getTime() === today.getTime()
    ? "Hoje"
    : selected.toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long" });

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="text-[20px] font-semibold first-letter:uppercase tracking-[-0.02em]">{label}</h2>
            <p className="text-[13px] text-p-muted">
              {pendingToday} pendente(s) hoje{overdue.length ? ` · ${overdue.length} atrasada(s)` : ""}
            </p>
          </div>
          <button onClick={() => setEditing("new")} className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-white px-4 text-[14px] font-semibold text-black">
            <Plus className="size-4" /> <span className="hidden sm:inline">Nova tarefa</span>
          </button>
        </div>

        {/* faixa de dias (celular) */}
        <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 lg:hidden [scrollbar-width:none]">
          {strip.map((d) => {
            const on = d.getTime() === selected.getTime();
            const has = (byDay.get(dayKey(d)) || []).some((t) => !isDone(t));
            return (
              <button key={d.toISOString()} onClick={() => setSelected(d)} className={cn("flex w-12 shrink-0 flex-col items-center gap-0.5 rounded-2xl py-2 transition", on ? "bg-white text-black" : "bg-white/[0.04] text-p-fg2")}>
                <span className="text-[11px] uppercase opacity-70">{d.toLocaleDateString("pt-BR", { weekday: "short" }).slice(0, 3)}</span>
                <span className="text-[16px] font-semibold tabular-nums">{d.getDate()}</span>
                <span className={cn("size-1 rounded-full", has ? (on ? "bg-black" : "bg-white") : "bg-transparent")} />
              </button>
            );
          })}
        </div>

        {overdue.length > 0 && selected.getTime() === today.getTime() && (
          <TaskList title="Atrasadas" tone="warn" tasks={overdue} leadById={leadById} isDone={isDone} onToggle={toggle} onOpen={setEditing} />
        )}
        <TaskList title={selected.getTime() === today.getTime() ? "Para hoje" : "Neste dia"} tasks={dayTasks} leadById={leadById} isDone={isDone} onToggle={toggle} onOpen={setEditing} empty="Nada marcado. Que tal agendar um retorno?" />
      </div>

      {/* calendário (desktop) */}
      <aside className="hidden lg:block">
        <div className="glass rounded-[20px] p-4">
          <div className="mb-3 flex items-center">
            <span className="flex-1 text-[15px] font-semibold first-letter:uppercase">{month.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}</span>
            <button aria-label="Mês anterior" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} className="grid size-8 place-items-center rounded-full hover:bg-white/[0.06]">
              <ChevronLeft className="size-4" />
            </button>
            <button aria-label="Próximo mês" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} className="grid size-8 place-items-center rounded-full hover:bg-white/[0.06]">
              <ChevronRight className="size-4" />
            </button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-[12px]">
            {["D", "S", "T", "Q", "Q", "S", "S"].map((d, i) => (
              <span key={i} className="pb-1 text-p-subtle">{d}</span>
            ))}
            {Array.from({ length: month.getDay() }).map((_, i) => (
              <span key={`e${i}`} />
            ))}
            {Array.from({ length: new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate() }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1)).map((d) => {
              const on = d.getTime() === selected.getTime();
              const isToday = d.getTime() === today.getTime();
              const has = (byDay.get(dayKey(d)) || []).length > 0;
              return (
                <button key={d.getDate()} onClick={() => setSelected(d)} className={cn("relative grid aspect-square place-items-center rounded-full tabular-nums transition", on ? "bg-white font-semibold text-black" : isToday ? "text-p-fg ring-1 ring-white/30" : "text-p-fg2 hover:bg-white/[0.06]")}>
                  {d.getDate()}
                  {has && !on && <span className="absolute bottom-1 size-1 rounded-full bg-white/70" />}
                </button>
              );
            })}
          </div>
        </div>
      </aside>

      {editing && <TaskSheet ctx={ctx} task={editing === "new" ? null : editing} defaultDay={selected} leads={leads} onClose={() => setEditing(null)} />}
    </div>
  );
}

function TaskList({
  title,
  tasks,
  leadById,
  isDone,
  onToggle,
  onOpen,
  empty,
  tone,
}: {
  title: string;
  tasks: Task[];
  leadById: Map<string, Lead>;
  isDone: (t: Task) => boolean;
  onToggle: (t: Task) => void;
  onOpen: (t: Task) => void;
  empty?: string;
  tone?: "warn";
}) {
  return (
    <section>
      <h3 className={cn("mb-2 text-[12px] font-medium uppercase tracking-[0.06em]", tone === "warn" ? "text-amber-400" : "text-p-subtle")}>{title}</h3>
      <div className="glass divide-y divide-white/[0.06] overflow-hidden rounded-[20px]">
        {tasks.length === 0 && <p className="px-4 py-8 text-center text-[14px] text-p-subtle">{empty}</p>}
        {tasks.map((t) => {
          const k = kindOf(t.kind);
          const lead = t.lead_id ? leadById.get(t.lead_id) : undefined;
          const done = isDone(t);
          const wa = lead ? whatsappLink(lead.phone) : null;
          return (
            <div key={t.id} className="flex items-center gap-3 px-4 py-3">
              <button
                onClick={() => onToggle(t)}
                aria-label={done ? "Marcar como pendente" : "Marcar como feita"}
                className={cn("grid size-6 shrink-0 place-items-center rounded-full transition", done ? "bg-white text-black" : "ring-[1.5px] ring-white/30 hover:ring-white/60")}
              >
                {done && <Check className="size-3.5" strokeWidth={3} />}
              </button>
              <button onClick={() => onOpen(t)} className="min-w-0 flex-1 text-left">
                <div className={cn("truncate text-[15px]", done && "text-p-subtle line-through")}>{t.title}</div>
                <div className="flex items-center gap-1.5 truncate text-[12px] text-p-muted">
                  <k.Icon className="size-3.5" /> {k.label} · {time(t.due_at)}
                  {lead ? ` · ${lead.name}` : ""}
                </div>
              </button>
              {wa && (
                <a href={wa} target="_blank" rel="noreferrer" aria-label="Abrir WhatsApp" className="grid size-9 shrink-0 place-items-center rounded-full text-[#25D366] hover:bg-[#25D366]/10">
                  <MessageCircle className="size-4" />
                </a>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function TaskSheet({ ctx, task, defaultDay, leads, onClose }: { ctx: { clientId: string; token?: string }; task: Task | null; defaultDay: Date; leads: Lead[]; onClose: () => void }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const initialDue = () => {
    if (task) return toLocalInput(new Date(task.due_at));
    const d = new Date(defaultDay);
    d.setHours(Math.max(9, new Date().getHours() + 1), 0, 0, 0);
    return toLocalInput(d);
  };
  const [form, setForm] = useState({ title: task?.title || "", kind: task?.kind || "tarefa", due: initialDue(), lead_id: task?.lead_id || "", notes: task?.notes || "" });

  const save = () =>
    start(async () => {
      setError(null);
      try {
        await saveTask(ctx, { title: form.title, kind: form.kind, due_at: new Date(form.due).toISOString(), lead_id: form.lead_id || null, notes: form.notes }, task?.id);
        router.refresh();
        onClose();
      } catch (e: any) {
        setError(e.message || "Não foi possível salvar.");
      }
    });

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center" role="dialog" aria-modal="true" aria-label={task ? "Editar tarefa" : "Nova tarefa"}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-[480px] animate-[sheet-up_.22s_ease-out] rounded-t-[28px] border border-white/[0.08] bg-[#0E0E0E] p-5 pb-[max(env(safe-area-inset-bottom),20px)] md:animate-[fade-up_.2s_ease-out] md:rounded-[28px]">
        <div className="mb-4 flex items-center">
          <h2 className="flex-1 text-[17px] font-semibold">{task ? "Editar tarefa" : "Nova tarefa"}</h2>
          <button onClick={onClose} aria-label="Fechar" className="grid size-9 place-items-center rounded-full text-p-muted hover:bg-white/[0.06]">
            <X className="size-5" />
          </button>
        </div>
        <div className="space-y-3">
          <input autoFocus className={fieldCls} placeholder="O que precisa ser feito?" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <div className="flex flex-wrap gap-1.5">
            {KINDS.map((k) => (
              <button key={k.id} type="button" onClick={() => setForm({ ...form, kind: k.id })} className={cn("inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px]", form.kind === k.id ? "bg-white text-black" : "bg-white/[0.05] text-p-fg2")}>
                <k.Icon className="size-3.5" /> {k.label}
              </button>
            ))}
          </div>
          <input type="datetime-local" className={fieldCls} value={form.due} onChange={(e) => setForm({ ...form, due: e.target.value })} />
          <select className={fieldCls} value={form.lead_id} onChange={(e) => setForm({ ...form, lead_id: e.target.value })}>
            <option value="">Sem lead</option>
            {leads.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name || "(sem nome)"}
              </option>
            ))}
          </select>
          <textarea rows={2} className={cn(fieldCls, "h-auto py-2.5")} placeholder="Observações (opcional)" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          {error && <p className="rounded-xl bg-red-500/10 px-4 py-3 text-[14px] text-red-300">{error}</p>}
        </div>
        <div className="mt-5 flex items-center gap-2">
          {task && (
            <button
              aria-label="Excluir tarefa"
              onClick={() =>
                start(async () => {
                  await deleteTask(ctx, task.id);
                  router.refresh();
                  onClose();
                })
              }
              className="grid size-11 place-items-center rounded-full text-red-400 hover:bg-red-500/10"
            >
              <Trash2 className="size-[18px]" />
            </button>
          )}
          <button onClick={save} disabled={pending} className="ml-auto inline-flex h-11 min-w-[140px] items-center justify-center rounded-full bg-white px-6 text-[15px] font-semibold text-black disabled:opacity-60">
            {pending ? <LoaderCircle className="size-5 animate-spin" /> : task ? "Salvar" : "Agendar"}
          </button>
        </div>
      </div>
    </div>
  );
}
