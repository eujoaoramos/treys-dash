"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarCheck,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  LoaderCircle,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
  Trash2,
  Users,
  X,
} from "lucide-react";
import type { Lead } from "@/types";
import { deleteTask, saveTask, toggleTask } from "@/lib/workspaceActions";
import { fieldCls, whatsappLink } from "./LeadDrawer";
import { btn } from "./ui";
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

/** "Calendários" no estilo da Apple: cada tipo de compromisso tem sua cor. */
export const CALENDARS = [
  { id: "ligacao", label: "Ligações", color: "#30D158", Icon: Phone },
  { id: "whatsapp", label: "WhatsApp", color: "#64D2FF", Icon: MessageCircle },
  { id: "visita", label: "Visitas", color: "#FF9F0A", Icon: MapPin },
  { id: "reuniao", label: "Reuniões", color: "#0A84FF", Icon: Users },
  { id: "tarefa", label: "Tarefas", color: "#BF5AF2", Icon: CalendarCheck },
] as const;
const calOf = (id: string) => CALENDARS.find((c) => c.id === id) || CALENDARS[4];

type View = "dia" | "mes" | "lista";
const WEEK = ["D", "S", "T", "Q", "Q", "S", "S"];

const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const sameDay = (a: Date, b: Date) => dayKey(a) === dayKey(b);
const time = (iso: string) => new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
const toLocalInput = (d: Date) => {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};
const longDay = (d: Date) => {
  const s = d.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
  return s.charAt(0).toUpperCase() + s.slice(1);
};
const monthTitle = (d: Date) => {
  const s = d.toLocaleDateString("pt-BR", { month: "long" });
  return s.charAt(0).toUpperCase() + s.slice(1);
};

function googleTemplateUrl(t: Task, leadName?: string | null) {
  const start = new Date(t.due_at);
  const end = new Date(start.getTime() + 30 * 60_000);
  const f = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const u = new URL("https://calendar.google.com/calendar/render");
  u.searchParams.set("action", "TEMPLATE");
  u.searchParams.set("text", t.title);
  u.searchParams.set("dates", `${f(start)}/${f(end)}`);
  u.searchParams.set("details", [calOf(t.kind).label, leadName ? `Lead: ${leadName}` : "", t.notes || ""].filter(Boolean).join("\n"));
  return u.toString();
}

/** Agenda no estilo do Calendário da Apple: Dia, Mês e Lista, com calendários coloridos. */
export function AgendaView({
  clientId,
  token,
  tasks,
  leads,
  feedUrl,
}: {
  clientId: string;
  token?: string;
  tasks: Task[];
  leads: Lead[];
  feedUrl?: string | null;
}) {
  const router = useRouter();
  const ctx = useMemo(() => ({ clientId, token }), [clientId, token]);
  const today = startOfDay(new Date());
  const [view, setView] = useState<View>("dia");
  const [selected, setSelected] = useState(today);
  const [month, setMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [hidden, setHidden] = useState<string[]>([]);
  const [editing, setEditing] = useState<Task | "new" | null>(null);
  const [calSheet, setCalSheet] = useState(false);
  const [local, setLocal] = useState<Record<string, boolean>>({});
  const [, start] = useTransition();

  // lembra a visão e os calendários escondidos neste aparelho
  useEffect(() => {
    try {
      const v = localStorage.getItem("tl-agenda-view") as View | null;
      if (v === "dia" || v === "mes" || v === "lista") setView(v);
      setHidden(JSON.parse(localStorage.getItem("tl-agenda-hidden") || "[]"));
    } catch {}
  }, []);
  const changeView = (v: View) => {
    setView(v);
    try {
      localStorage.setItem("tl-agenda-view", v);
    } catch {}
  };
  const toggleCal = (id: string) =>
    setHidden((h) => {
      const next = h.includes(id) ? h.filter((x) => x !== id) : [...h, id];
      try {
        localStorage.setItem("tl-agenda-hidden", JSON.stringify(next));
      } catch {}
      return next;
    });

  const leadById = useMemo(() => new Map(leads.map((l) => [l.id, l])), [leads]);
  const isDone = (t: Task) => local[t.id] ?? t.done;
  const visible = useMemo(() => tasks.filter((t) => !hidden.includes(t.kind)), [tasks, hidden]);
  const byDay = useMemo(() => {
    const m = new Map<string, Task[]>();
    visible.forEach((t) => {
      const k = dayKey(new Date(t.due_at));
      m.set(k, [...(m.get(k) || []), t]);
    });
    m.forEach((list) => list.sort((a, b) => a.due_at.localeCompare(b.due_at)));
    return m;
  }, [visible]);

  const overdue = visible.filter((t) => !isDone(t) && new Date(t.due_at) < today);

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

  const goToday = () => {
    setSelected(today);
    setMonth(new Date(today.getFullYear(), today.getMonth(), 1));
  };
  const pick = (d: Date) => {
    setSelected(d);
    setMonth(new Date(d.getFullYear(), d.getMonth(), 1));
  };

  const weekStart = addDays(selected, -selected.getDay());
  const week = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const row = { leadById, isDone, onToggle: toggle, onOpen: setEditing };

  return (
    <div className="min-w-0 space-y-5">
      {/* ---------- topo: mês + ações ---------- */}
      <div className="flex min-w-0 items-center gap-2">
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[22px] font-semibold tracking-[-0.02em]">
            {monthTitle(view === "mes" ? month : selected)}{" "}
            <span className="font-normal text-p-subtle">{(view === "mes" ? month : selected).getFullYear()}</span>
          </h2>
        </div>
        <button onClick={goToday} className={btn.smSecondary}>
          Hoje
        </button>
        <button onClick={() => setCalSheet(true)} aria-label="Calendários e sincronização" className={cn(btn.smSecondary, "w-9 px-0")}>
          <CalendarDays className="size-4" />
        </button>
        <button onClick={() => setEditing("new")} aria-label="Novo compromisso" className={cn(btn.smPrimary, "w-9 px-0 sm:w-auto sm:px-4")}>
          <Plus className="size-4" /> <span className="hidden sm:inline">Novo</span>
        </button>
      </div>

      {/* ---------- Dia · Mês · Lista ---------- */}
      <div role="tablist" aria-label="Visualização" className="grid grid-cols-3 rounded-full border border-white/[0.06] bg-white/[0.04] p-1 sm:max-w-xs">
        {(
          [
            ["dia", "Dia"],
            ["mes", "Mês"],
            ["lista", "Lista"],
          ] as const
        ).map(([v, label]) => (
          <button
            key={v}
            role="tab"
            aria-selected={view === v}
            onClick={() => changeView(v)}
            className={cn("h-8 rounded-full text-[13px] font-medium transition", view === v ? "bg-white text-black" : "text-p-muted")}
          >
            {label}
          </button>
        ))}
      </div>

      {/* ---------- DIA ---------- */}
      {view === "dia" && (
        <div className="min-w-0 space-y-5">
          <div className="flex items-center gap-1">
            <button aria-label="Semana anterior" onClick={() => pick(addDays(selected, -7))} className="grid size-9 shrink-0 place-items-center rounded-full text-p-muted hover:bg-white/[0.06]">
              <ChevronLeft className="size-4" />
            </button>
            <div className="grid min-w-0 flex-1 grid-cols-7">
              {week.map((d) => {
                const on = sameDay(d, selected);
                const isToday = sameDay(d, today);
                const dots = Array.from(new Set((byDay.get(dayKey(d)) || []).map((t) => t.kind))).slice(0, 3);
                return (
                  <button key={d.toISOString()} onClick={() => setSelected(d)} className="flex min-w-0 flex-col items-center gap-1 py-1">
                    <span className="text-[11px] text-p-subtle">{WEEK[d.getDay()]}</span>
                    <span
                      className={cn(
                        "grid size-9 place-items-center rounded-full text-[16px] tabular-nums transition",
                        on ? "bg-white font-semibold text-black" : isToday ? "font-semibold text-p-fg ring-1 ring-white/40" : "text-p-fg2",
                      )}
                    >
                      {d.getDate()}
                    </span>
                    <span className="flex h-1.5 gap-0.5">
                      {dots.map((k) => (
                        <span key={k} className="size-1.5 rounded-full" style={{ background: calOf(k).color }} />
                      ))}
                    </span>
                  </button>
                );
              })}
            </div>
            <button aria-label="Próxima semana" onClick={() => pick(addDays(selected, 7))} className="grid size-9 shrink-0 place-items-center rounded-full text-p-muted hover:bg-white/[0.06]">
              <ChevronRight className="size-4" />
            </button>
          </div>

          {overdue.length > 0 && sameDay(selected, today) && <EventList title="Atrasados" tone="warn" tasks={overdue} showDate {...row} />}
          <EventList
            title={longDay(selected)}
            tasks={byDay.get(dayKey(selected)) || []}
            empty="Nenhum compromisso. Toque em + pra agendar."
            {...row}
          />
        </div>
      )}

      {/* ---------- MÊS ---------- */}
      {view === "mes" && (
        <div className="glass min-w-0 rounded-[20px] p-3 sm:p-4">
          <div className="mb-2 flex items-center justify-end gap-1">
            <button aria-label="Mês anterior" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} className="grid size-9 place-items-center rounded-full text-p-muted hover:bg-white/[0.06]">
              <ChevronLeft className="size-4" />
            </button>
            <button aria-label="Próximo mês" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} className="grid size-9 place-items-center rounded-full text-p-muted hover:bg-white/[0.06]">
              <ChevronRight className="size-4" />
            </button>
          </div>
          <div className="grid grid-cols-7 text-center">
            {WEEK.map((d, i) => (
              <span key={i} className="pb-2 text-[11px] text-p-subtle">
                {d}
              </span>
            ))}
            {Array.from({ length: month.getDay() }).map((_, i) => (
              <span key={`e${i}`} />
            ))}
            {Array.from({ length: new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate() }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1)).map((d) => {
              const list = byDay.get(dayKey(d)) || [];
              const on = sameDay(d, selected);
              const isToday = sameDay(d, today);
              return (
                <button
                  key={d.getDate()}
                  onClick={() => {
                    setSelected(d);
                    changeView("dia");
                  }}
                  className="flex min-h-[52px] min-w-0 flex-col items-center gap-1 rounded-xl py-1.5 transition hover:bg-white/[0.04]"
                >
                  <span
                    className={cn(
                      "grid size-8 place-items-center rounded-full text-[14px] tabular-nums",
                      on ? "bg-white font-semibold text-black" : isToday ? "font-semibold ring-1 ring-white/40" : "text-p-fg2",
                    )}
                  >
                    {d.getDate()}
                  </span>
                  <span className="flex h-1.5 gap-0.5">
                    {list.slice(0, 3).map((t) => (
                      <span key={t.id} className="size-1.5 rounded-full" style={{ background: calOf(t.kind).color }} />
                    ))}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ---------- LISTA ---------- */}
      {view === "lista" && (
        <div className="min-w-0 space-y-5">
          {overdue.length > 0 && <EventList title="Atrasados" tone="warn" tasks={overdue} showDate {...row} />}
          {(() => {
            const days = Array.from({ length: 30 }, (_, i) => addDays(today, i)).filter((d) => (byDay.get(dayKey(d)) || []).length);
            if (!days.length) return <EventList title="Próximos 30 dias" tasks={[]} empty="Nada agendado nos próximos 30 dias." {...row} />;
            return days.map((d) => <EventList key={d.toISOString()} title={sameDay(d, today) ? `Hoje · ${longDay(d)}` : longDay(d)} tasks={byDay.get(dayKey(d)) || []} {...row} />);
          })()}
        </div>
      )}

      {editing && <TaskSheet ctx={ctx} task={editing === "new" ? null : editing} defaultDay={selected} leads={leads} leadById={leadById} onClose={() => setEditing(null)} />}
      {calSheet && <CalendarsSheet hidden={hidden} onToggle={toggleCal} feedUrl={feedUrl} onClose={() => setCalSheet(false)} />}
    </div>
  );
}

function EventList({
  title,
  tasks,
  leadById,
  isDone,
  onToggle,
  onOpen,
  empty,
  tone,
  showDate,
}: {
  title: string;
  tasks: Task[];
  leadById: Map<string, Lead>;
  isDone: (t: Task) => boolean;
  onToggle: (t: Task) => void;
  onOpen: (t: Task) => void;
  empty?: string;
  tone?: "warn";
  showDate?: boolean;
}) {
  return (
    <section className="min-w-0">
      <h3 className={cn("mb-2 truncate text-[13px] font-medium", tone === "warn" ? "text-amber-400" : "text-p-muted")}>{title}</h3>
      <div className="glass min-w-0 divide-y divide-white/[0.06] overflow-hidden rounded-[20px]">
        {tasks.length === 0 && <p className="px-4 py-8 text-center text-[14px] text-p-subtle">{empty}</p>}
        {tasks.map((t) => {
          const cal = calOf(t.kind);
          const lead = t.lead_id ? leadById.get(t.lead_id) : undefined;
          const done = isDone(t);
          const wa = lead && (t.kind === "whatsapp" || t.kind === "ligacao") ? whatsappLink(lead.phone) : null;
          return (
            <div key={t.id} className="flex min-w-0 items-center gap-3 py-3 pl-3 pr-2">
              <div className="w-12 shrink-0 text-right">
                <div className={cn("text-[13px] font-medium tabular-nums", done ? "text-p-subtle" : "text-p-fg")}>{time(t.due_at)}</div>
                {showDate && (
                  <div className="text-[11px] tabular-nums text-p-subtle">
                    {new Date(t.due_at).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}
                  </div>
                )}
              </div>
              <span className="w-[3px] self-stretch rounded-full" style={{ background: cal.color, opacity: done ? 0.35 : 1 }} />
              <button onClick={() => onOpen(t)} className="min-w-0 flex-1 text-left">
                <div className={cn("truncate text-[15px]", done && "text-p-subtle line-through")}>{t.title}</div>
                <div className="truncate text-[12px] text-p-muted">
                  {cal.label}
                  {lead ? ` · ${lead.name}` : ""}
                </div>
              </button>
              {wa && (
                <a href={wa} target="_blank" rel="noreferrer" aria-label="Abrir WhatsApp" className="grid size-9 shrink-0 place-items-center rounded-full text-[#25D366] hover:bg-[#25D366]/10">
                  <MessageCircle className="size-4" />
                </a>
              )}
              <button
                onClick={() => onToggle(t)}
                aria-label={done ? "Marcar como pendente" : "Marcar como feito"}
                className="grid size-9 shrink-0 place-items-center rounded-full"
              >
                <span className={cn("grid size-6 place-items-center rounded-full transition", done ? "bg-white text-black" : "ring-[1.5px] ring-white/30")}>
                  {done && <Check className="size-3.5" strokeWidth={3} />}
                </span>
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function Sheet({ title, onClose, children, footer }: { title: string; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative flex max-h-[90dvh] w-full max-w-[480px] animate-[sheet-up_.22s_ease-out] flex-col rounded-t-[28px] border border-white/[0.08] bg-[#0E0E0E] md:rounded-[28px]">
        <div className="mx-auto mt-2.5 h-1 w-9 rounded-full bg-white/15 md:hidden" />
        <div className="flex items-center px-5 pb-2 pt-3">
          <h2 className="flex-1 text-[17px] font-semibold">{title}</h2>
          <button onClick={onClose} aria-label="Fechar" className={btn.icon}>
            <X className="size-5" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4">{children}</div>
        {footer && <div className="border-t border-white/[0.06] px-5 pb-[max(env(safe-area-inset-bottom),16px)] pt-4">{footer}</div>}
      </div>
    </div>
  );
}

function CalendarsSheet({ hidden, onToggle, feedUrl, onClose }: { hidden: string[]; onToggle: (id: string) => void; feedUrl?: string | null; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const webcal = feedUrl?.replace(/^https?:\/\//, "webcal://");
  return (
    <Sheet title="Calendários" onClose={onClose}>
      <div className="glass divide-y divide-white/[0.06] overflow-hidden rounded-[18px]">
        {CALENDARS.map((c) => {
          const on = !hidden.includes(c.id);
          return (
            <button key={c.id} onClick={() => onToggle(c.id)} className="flex w-full items-center gap-3 px-4 py-3 text-left">
              <span className={cn("grid size-5 place-items-center rounded-full transition")} style={{ background: on ? c.color : "transparent", boxShadow: on ? "none" : `inset 0 0 0 1.5px ${c.color}` }}>
                {on && <Check className="size-3 text-black" strokeWidth={3} />}
              </span>
              <span className="flex-1 text-[15px]">{c.label}</span>
              <c.Icon className="size-4 text-p-subtle" />
            </button>
          );
        })}
      </div>

      <h3 className="mb-2 mt-6 text-[13px] font-medium text-p-muted">Ver em outra agenda</h3>
      {feedUrl ? (
        <div className="space-y-2">
          <a href={`https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal!)}`} target="_blank" rel="noreferrer" className={cn(btn.secondary, "w-full justify-between")}>
            Assinar no Google Agenda <ExternalLink className="size-4 text-p-subtle" />
          </a>
          <a href={webcal} className={cn(btn.secondary, "w-full justify-between")}>
            Assinar no Calendário da Apple <ExternalLink className="size-4 text-p-subtle" />
          </a>
          <button
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(feedUrl);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              } catch {}
            }}
            className={cn(btn.secondary, "w-full justify-between")}
          >
            {copied ? "Link copiado" : "Copiar link (Outlook e outros)"} <Copy className="size-4 text-p-subtle" />
          </button>
          <p className="pt-1 text-[12px] leading-relaxed text-p-subtle">
            Sua agenda aparece lá e se atualiza sozinha (o Google leva algumas horas). É só leitura: crie e edite os compromissos aqui no TrueLead®.
          </p>
        </div>
      ) : (
        <p className="text-[13px] text-p-subtle">Sincronização indisponível no momento.</p>
      )}
    </Sheet>
  );
}

function TaskSheet({
  ctx,
  task,
  defaultDay,
  leads,
  leadById,
  onClose,
}: {
  ctx: { clientId: string; token?: string };
  task: Task | null;
  defaultDay: Date;
  leads: Lead[];
  leadById: Map<string, Lead>;
  onClose: () => void;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const initialDue = () => {
    if (task) return toLocalInput(new Date(task.due_at));
    const d = new Date(defaultDay);
    d.setHours(Math.min(20, Math.max(9, new Date().getHours() + 1)), 0, 0, 0);
    return toLocalInput(d);
  };
  const [form, setForm] = useState({ title: task?.title || "", kind: task?.kind || "ligacao", due: initialDue(), lead_id: task?.lead_id || "", notes: task?.notes || "" });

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
    <Sheet
      title={task ? "Editar compromisso" : "Novo compromisso"}
      onClose={onClose}
      footer={
        <div className="flex items-center gap-2">
          {task && (
            <button
              aria-label="Excluir"
              onClick={() =>
                start(async () => {
                  await deleteTask(ctx, task.id);
                  router.refresh();
                  onClose();
                })
              }
              className={cn(btn.icon, "text-red-400 hover:bg-red-500/10 hover:text-red-400")}
            >
              <Trash2 className="size-[18px]" />
            </button>
          )}
          {task && (
            <a href={googleTemplateUrl(task, task.lead_id ? leadById.get(task.lead_id)?.name : null)} target="_blank" rel="noreferrer" className={btn.smSecondary}>
              Google Agenda <ExternalLink className="size-3.5" />
            </a>
          )}
          <button onClick={save} disabled={pending} className={cn(btn.primary, "ml-auto min-w-[120px]")}>
            {pending ? <LoaderCircle className="size-5 animate-spin" /> : task ? "Salvar" : "Agendar"}
          </button>
        </div>
      }
    >
      <div className="space-y-3">
        <input autoFocus className={fieldCls} placeholder="Título — ex.: Ligar para a Marina" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        <div className="flex flex-wrap gap-1.5">
          {CALENDARS.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setForm({ ...form, kind: c.id })}
              className={cn("inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-[13px] transition", form.kind === c.id ? "bg-white text-black" : "bg-white/[0.05] text-p-fg2")}
            >
              <span className="size-2 rounded-full" style={{ background: c.color }} />
              {c.label}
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
        <textarea rows={3} className={cn(fieldCls, "h-auto py-2.5")} placeholder="Observações (opcional)" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
        {error && <p className="rounded-xl bg-red-500/10 px-4 py-3 text-[14px] text-red-300">{error}</p>}
      </div>
    </Sheet>
  );
}
