"use client";

import { useEffect, useState, type ReactNode } from "react";
import {
  ArrowRight,
  Bell,
  BellRing,
  Bot,
  CalendarClock,
  Check,
  Clock,
  Instagram,
  MessageCircle,
  Phone,
  Send,
  Sparkles,
  Trophy,
  Zap,
} from "lucide-react";
import { SoonBadge } from "@/components/tl/ui";
import { cn } from "@/lib/utils";

/**
 * Prévias (mockups) dos próximos recursos do TrueLead®, com o selo "Em breve".
 * Os dados são de exemplo. O botão "Avise-me" guarda o interesse só neste
 * navegador por enquanto.
 */

const COPY: Record<string, { title: string; text: string; bullets: string[] }> = {
  inbox: {
    title: "Conversas",
    text: "WhatsApp e Direct do Instagram numa caixa de entrada só — cada conversa já vira lead, com a campanha de origem.",
    bullets: ["Todas as conversas da equipe num lugar", "Lead criado automaticamente", "Respostas sugeridas por IA"],
  },
  crm: {
    title: "Funil de vendas",
    text: "Arraste os leads entre as etapas, do primeiro contato à venda. O painel acompanha cada movimento.",
    bullets: ["Etapas personalizáveis", "Valor previsto por etapa", "Alertas de lead parado"],
  },
  agenda: {
    title: "Agenda e tarefas",
    text: "Visitas, ligações e follow-ups do dia, com lembrete no celular e sincronização com o Google Agenda.",
    bullets: ["Tarefas ligadas ao lead", "Lembretes por WhatsApp", "Google Agenda"],
  },
  relatorios: {
    title: "Metas e relatórios",
    text: "Defina metas de leads, visitas e vendas e acompanhe a equipe em tempo real, com ranking e ROI por campanha.",
    bullets: ["Metas mensais por pessoa", "Ranking da equipe", "Relatório automático por e-mail"],
  },
  automacoes: {
    title: "Automações",
    text: "Regras simples que trabalham por você: mensagem de boas-vindas, tarefa de follow-up, aviso de lead esquecido.",
    bullets: ["Gatilhos por etapa e tempo", "Mensagens no WhatsApp", "Sem código"],
  },
  assistente: {
    title: "Assistente IA",
    text: "Pergunte em português sobre seus resultados e receba um resumo semanal com o que melhorar.",
    bullets: ["Resumo semanal automático", "Perguntas sobre seus dados", "Sugestões de próximos passos"],
  },
  integracoes: {
    title: "Integrações",
    text: "Conecte as ferramentas que você já usa e traga tudo pro mesmo painel.",
    bullets: ["Meta, Google e WhatsApp", "Portais imobiliários", "Zapier e webhooks"],
  },
  configuracoes: {
    title: "Configurações",
    text: "Convide sua equipe, defina permissões, personalize etapas e notificações.",
    bullets: ["Usuários e permissões", "Etapas do funil", "Notificações"],
  },
};

export function ComingSoonSection({ feature, children }: { feature: string; children?: ReactNode }) {
  const copy = COPY[feature];
  return (
    <div className="space-y-6">
      <div className="glass flex flex-col gap-5 rounded-3xl p-5 md:flex-row md:items-center md:p-6">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h2 className="text-[22px] font-semibold tracking-[-0.02em]">{copy.title}</h2>
            <SoonBadge />
          </div>
          <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-p-muted">{copy.text}</p>
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[13px] text-p-fg2">
            {copy.bullets.map((b) => (
              <li key={b} className="inline-flex items-center gap-1.5">
                <Check className="size-3.5 text-emerald-400" /> {b}
              </li>
            ))}
          </ul>
        </div>
        <NotifyButton feature={feature} />
      </div>
      <div>
        <p className="mb-3 text-[12px] font-medium uppercase tracking-[0.08em] text-p-subtle">Prévia · dados de exemplo</p>
        <div className="pointer-events-none select-none" aria-hidden>
          {children ?? PREVIEWS[feature]?.()}
        </div>
      </div>
    </div>
  );
}

function NotifyButton({ feature }: { feature: string }) {
  const key = `tl-notify-${feature}`;
  const [on, setOn] = useState(false);
  useEffect(() => {
    try {
      setOn(localStorage.getItem(key) === "1");
    } catch {}
  }, [key]);
  return (
    <button
      type="button"
      onClick={() => {
        const v = !on;
        setOn(v);
        try {
          localStorage.setItem(key, v ? "1" : "0");
        } catch {}
      }}
      className={cn(
        "inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full px-5 text-[14px] font-semibold transition active:scale-[0.98]",
        on ? "bg-white/10 text-p-fg" : "bg-white text-black hover:bg-white/90",
      )}
    >
      {on ? <BellRing className="size-4" /> : <Bell className="size-4" />}
      {on ? "Você será avisado" : "Avise-me quando lançar"}
    </button>
  );
}

/* ------------------------------------------------------------- prévias */

const Card = ({ className, children }: { className?: string; children: ReactNode }) => (
  <div className={cn("glass rounded-3xl p-4 md:p-5", className)}>{children}</div>
);

const Avatar = ({ name, color }: { name: string; color: string }) => (
  <span className="grid size-10 shrink-0 place-items-center rounded-full text-[13px] font-semibold text-black" style={{ background: color }}>
    {name
      .split(" ")
      .map((p) => p[0])
      .slice(0, 2)
      .join("")}
  </span>
);

const PREVIEWS: Record<string, () => ReactNode> = {
  inbox: () => {
    const chats = [
      { n: "Marina Alcântara", m: "Oi! Vi o anúncio do Andri, ainda tem 2 quartos?", t: "agora", ch: "wa", u: 2, c: "#d4d4d4" },
      { n: "Carlos Nunes", m: "Pode me mandar a planta?", t: "12 min", ch: "ig", u: 1, c: "#d4d4d4" },
      { n: "Beatriz Lima", m: "Perfeito, sábado às 10h então 👍", t: "1 h", ch: "wa", u: 0, c: "#d4d4d4" },
      { n: "João Vargas", m: "Qual o valor da entrada?", t: "3 h", ch: "wa", u: 0, c: "#d4d4d4" },
    ];
    return (
      <div className="grid gap-4 lg:grid-cols-[340px_1fr] [&>*]:min-w-0">
        <Card className="space-y-1 p-2 md:p-2">
          {chats.map((c, i) => (
            <div key={c.n} className={cn("flex items-center gap-3 rounded-2xl p-3", i === 0 && "bg-white/[0.06]")}>
              <Avatar name={c.n} color={c.c} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 text-[14px] font-medium">
                  {c.n}
                  {c.ch === "wa" ? <MessageCircle className="size-3.5 text-emerald-400" /> : <Instagram className="size-3.5 text-pink-300" />}
                </div>
                <div className="truncate text-[13px] text-p-muted">{c.m}</div>
              </div>
              <div className="flex flex-col items-end gap-1">
                <span className="text-[11px] text-p-subtle">{c.t}</span>
                {c.u > 0 && <span className="grid size-5 place-items-center rounded-full bg-white text-[11px] font-semibold text-black">{c.u}</span>}
              </div>
            </div>
          ))}
        </Card>
        <Card className="hidden flex-col lg:flex">
          <div className="flex items-center gap-3 border-b border-p-line pb-4">
            <Avatar name="Marina Alcântara" color="#d4d4d4" />
            <div>
              <div className="font-medium">Marina Alcântara</div>
              <div className="text-[12px] text-p-muted">WhatsApp · veio da campanha [ANDRI 3] Engajamento</div>
            </div>
            <span className="ml-auto rounded-full bg-sky-400/15 px-2.5 py-1 text-[12px] text-sky-300">Em atendimento</span>
          </div>
          <div className="flex-1 space-y-3 py-5 text-[14px]">
            <p className="max-w-[70%] rounded-2xl rounded-bl-md bg-white/[0.08] px-4 py-2.5">Oi! Vi o anúncio do Andri, ainda tem apartamento de 2 quartos?</p>
            <p className="ml-auto max-w-[70%] rounded-2xl rounded-br-md bg-white px-4 py-2.5 text-black">Oi, Marina! Temos sim 😊 Quer que eu te mande as plantas?</p>
            <p className="max-w-[70%] rounded-2xl rounded-bl-md bg-white/[0.08] px-4 py-2.5">Quero! E qual o valor da entrada?</p>
          </div>
          <div className="flex items-center gap-2 rounded-2xl bg-white/[0.04] p-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[12px] font-medium text-black">
              <Sparkles className="size-3.5" /> Sugerir resposta
            </span>
            <span className="flex-1 px-2 text-[14px] text-p-subtle">Escreva uma mensagem…</span>
            <span className="grid size-9 place-items-center rounded-full bg-white text-black">
              <Send className="size-4" />
            </span>
          </div>
        </Card>
      </div>
    );
  },
  agenda: () => {
    const items = [
      { h: "09:00", t: "Ligar para Carlos Nunes", s: "Follow-up · proposta enviada", i: Phone },
      { h: "10:30", t: "Visita — Beatriz Lima", s: "Residencial Andri · Perequê", i: CalendarClock },
      { h: "14:00", t: "Enviar plantas para Marina", s: "Pedido no WhatsApp", i: Send },
      { h: "17:30", t: "Retornar João Vargas", s: "Lead parado há 3 dias", i: Clock },
    ];
    return (
      <div className="grid gap-4 lg:grid-cols-[1fr_300px] [&>*]:min-w-0">
        <Card className="space-y-2">
          <div className="mb-2 flex items-baseline justify-between">
            <span className="text-[17px] font-semibold">Hoje</span>
            <span className="text-[13px] text-p-muted">4 tarefas · 1 visita</span>
          </div>
          {items.map((it, i) => (
            <div key={it.t} className="flex items-center gap-4 rounded-2xl bg-white/[0.03] p-3">
              <span className="w-12 text-[13px] tabular-nums text-p-muted">{it.h}</span>
              <span className="grid size-9 place-items-center rounded-full bg-white/[0.08]">
                <it.i className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <div className={cn("text-[14px] font-medium", i === 0 && "line-through opacity-50")}>{it.t}</div>
                <div className="text-[12px] text-p-muted">{it.s}</div>
              </div>
              <span className={cn("grid size-6 place-items-center rounded-full", i === 0 ? "bg-white text-black" : "shadow-[inset_0_0_0_1.5px_rgba(255,255,255,0.25)]")}>
                {i === 0 && <Check className="size-3.5" strokeWidth={3} />}
              </span>
            </div>
          ))}
        </Card>
        <Card>
          <div className="mb-3 text-[15px] font-semibold">Dezembro</div>
          <div className="grid grid-cols-7 gap-1 text-center text-[12px] text-p-muted">
            {["D", "S", "T", "Q", "Q", "S", "S"].map((d, i) => (
              <span key={i} className="pb-1 text-p-subtle">{d}</span>
            ))}
            {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
              <span key={d} className={cn("grid aspect-square place-items-center rounded-full", d === 10 ? "bg-white font-semibold text-black" : [12, 15, 18].includes(d) ? "text-p-fg underline decoration-white/60 underline-offset-4" : "")}>
                {d}
              </span>
            ))}
          </div>
        </Card>
      </div>
    );
  },
  relatorios: () => {
    const goals = [
      { l: "Leads", v: 28, g: 40 },
      { l: "Visitas", v: 6, g: 12 },
      { l: "Vendas", v: 1, g: 3 },
    ];
    const team = [
      { n: "Fabiano Prestes", v: 3, c: "#d4d4d4" },
      { n: "Lucio de Castro", v: 2, c: "#d4d4d4" },
      { n: "André Souza", v: 1, c: "#d4d4d4" },
    ];
    return (
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <div className="mb-4 text-[15px] font-semibold">Metas de dezembro</div>
          <div className="grid grid-cols-3 gap-3">
            {goals.map((g) => {
              const pct = Math.round((g.v / g.g) * 100);
              return (
                <div key={g.l} className="flex flex-col items-center gap-2">
                  <div className="relative grid size-20 place-items-center rounded-full" style={{ background: `conic-gradient(#fafafa ${pct * 3.6}deg, rgba(255,255,255,0.08) 0)` }}>
                    <div className="grid size-[64px] place-items-center rounded-full bg-[#0b0b0e] text-[15px] font-semibold">{pct}%</div>
                  </div>
                  <div className="text-center text-[12px] text-p-muted">
                    {g.l}
                    <br />
                    <span className="text-p-fg">{g.v}</span> / {g.g}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
        <Card>
          <div className="mb-4 flex items-center gap-2 text-[15px] font-semibold">
            <Trophy className="size-4 text-amber-300" /> Ranking da equipe
          </div>
          <div className="space-y-3">
            {team.map((t, i) => (
              <div key={t.n} className="flex items-center gap-3">
                <span className="w-4 text-[13px] text-p-subtle">{i + 1}</span>
                <Avatar name={t.n} color={t.c} />
                <span className="flex-1 text-[14px]">{t.n}</span>
                <span className="text-[14px] font-semibold">{t.v} vendas</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    );
  },
  automacoes: () => {
    const flows = [
      { on: true, t: "Boas-vindas no WhatsApp", w: "Quando um lead novo chega", d: "Enviar mensagem de boas-vindas com o nome do lead" },
      { on: true, t: "Lead esquecido", w: "Se o lead ficar 2 dias sem contato", d: "Criar tarefa para o responsável e avisar no WhatsApp" },
      { on: false, t: "Pós-visita", w: "Quando a etapa mudar para Visita concluída", d: "Enviar pesquisa de satisfação no dia seguinte" },
    ];
    return (
      <div className="space-y-3">
        {flows.map((f) => (
          <Card key={f.t} className="flex flex-col gap-4 md:flex-row md:items-center">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-white/[0.08]">
              <Zap className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-[15px] font-semibold">{f.t}</div>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-[13px] text-p-muted">
                <span className="rounded-full bg-white/[0.06] px-2.5 py-1">{f.w}</span>
                <ArrowRight className="size-3.5" />
                <span className="rounded-full bg-white/[0.06] px-2.5 py-1">{f.d}</span>
              </div>
            </div>
            <span className={cn("relative h-7 w-12 shrink-0 rounded-full transition", f.on ? "bg-emerald-400" : "bg-white/15")}>
              <span className={cn("absolute top-0.5 size-6 rounded-full bg-white shadow transition-all", f.on ? "left-[22px]" : "left-0.5")} />
            </span>
          </Card>
        ))}
      </div>
    );
  },
  assistente: () => (
    <Card className="space-y-4">
      <div className="flex items-center gap-3">
        <span className="brand-mark size-9" />
        <div>
          <div className="text-[15px] font-semibold">Assistente TrueLead</div>
          <div className="text-[12px] text-p-muted">Resumo da semana · 03 a 09/12</div>
        </div>
      </div>
      <div className="space-y-3 text-[14px] leading-relaxed">
        <p className="max-w-2xl rounded-2xl bg-white/[0.06] px-4 py-3">
          Esta semana vieram <b>12 leads</b> (+33%). O custo por lead caiu para <b>R$ 14,20</b> (−18%). A campanha
          <b> [ANDRI 3]</b> trouxe 70% dos leads — vale aumentar o orçamento dela.
        </p>
        <p className="max-w-2xl rounded-2xl bg-white/[0.06] px-4 py-3">
          ⚠️ <b>4 leads</b> estão há mais de 2 dias sem resposta. Quer que eu crie as tarefas de follow-up?
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {["Qual campanha vende mais?", "Compare com novembro", "Quem está sem follow-up?"].map((q) => (
          <span key={q} className="rounded-full bg-white/[0.06] px-3.5 py-2 text-[13px] text-p-fg2 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]">
            {q}
          </span>
        ))}
      </div>
      <div className="flex items-center gap-2 rounded-2xl bg-white/[0.04] p-2">
        <Bot className="ml-2 size-4 text-p-muted" />
        <span className="flex-1 px-1 text-[14px] text-p-subtle">Pergunte sobre seus resultados…</span>
        <span className="grid size-9 place-items-center rounded-full bg-white text-black">
          <Send className="size-4" />
        </span>
      </div>
    </Card>
  ),
  integracoes: () => {
    const apps = [
      { n: "Meta Ads", d: "Campanhas e leads de formulário", on: true },
      { n: "WhatsApp Business", d: "Conversas e envio de mensagens", on: false },
      { n: "Instagram Direct", d: "Mensagens do perfil", on: false },
      { n: "Google Ads", d: "Campanhas de pesquisa e Performance Max", on: false },
      { n: "Google Agenda", d: "Visitas e tarefas", on: false },
      { n: "Portais imobiliários", d: "ZAP, VivaReal, OLX e Imobilead", on: false },
      { n: "RD Station", d: "Automação de marketing", on: false },
      { n: "Zapier / webhooks", d: "Mais de 6.000 apps", on: false },
    ];
    return (
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {apps.map((a) => (
          <Card key={a.n} className="flex flex-col gap-3">
            <span className="grid size-11 place-items-center rounded-2xl bg-white/[0.08] text-[15px] font-semibold">{a.n[0]}</span>
            <div>
              <div className="text-[15px] font-semibold">{a.n}</div>
              <div className="text-[13px] text-p-muted">{a.d}</div>
            </div>
            <span className={cn("mt-auto inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px]", a.on ? "bg-emerald-400/15 text-emerald-300" : "bg-white/[0.06] text-p-fg2")}>
              {a.on ? (
                <>
                  <Check className="size-3.5" /> Conectado
                </>
              ) : (
                "Conectar"
              )}
            </span>
          </Card>
        ))}
      </div>
    );
  },
};

/** "Guia de configuração" no topo do painel, como no Pipedrive/HubSpot. */
export function SetupGuide({ hasAdAccount, hasLeads }: { hasAdAccount: boolean; hasLeads: boolean }) {
  const steps = [
    { label: "Conta aprovada", done: true },
    { label: "Conta de anúncios conectada", done: hasAdAccount, hint: "Feito pela sua agência" },
    { label: "Primeiro lead cadastrado", done: hasLeads, hint: "Na aba Leads" },
    { label: "Conectar o WhatsApp", done: false, soon: true },
    { label: "Convidar a equipe", done: false, soon: true },
  ];
  const done = steps.filter((s) => s.done).length;
  const [hidden, setHidden] = useState(false);
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    try {
      setHidden(localStorage.getItem("tl-setup-hidden") === "1");
    } catch {}
  }, []);
  if (hidden) return null;
  return (
    <div className="glass rounded-3xl p-4 md:p-5">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <div className="text-[15px] font-semibold">Guia de configuração</div>
          <div className="text-[13px] text-p-muted">
            {done} de {steps.length} concluídos
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setHidden(true);
            try {
              localStorage.setItem("tl-setup-hidden", "1");
            } catch {}
          }}
          className="text-[13px] text-p-subtle hover:text-p-fg"
        >
          Ocultar
        </button>
      </div>
      <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/10">
        <div className="h-full rounded-full bg-[image:var(--p-iris)]" style={{ width: `${(done / steps.length) * 100}%` }} />
      </div>
      <button type="button" onClick={() => setExpanded((v) => !v)} className="mt-3 text-[13px] text-p-muted hover:text-p-fg sm:hidden">
        {expanded ? "Esconder passos" : "Ver passos"}
      </button>
      <ul className={cn("mt-4 gap-2 sm:grid sm:grid-cols-2 lg:grid-cols-5", expanded ? "grid" : "hidden")}>
        {steps.map((s) => (
          <li key={s.label} className="flex items-center gap-2.5 rounded-2xl bg-white/[0.03] px-3 py-2.5 text-[13px]">
            <span className={cn("grid size-5 shrink-0 place-items-center rounded-full", s.done ? "bg-white text-black" : "shadow-[inset_0_0_0_1.5px_rgba(255,255,255,0.2)]")}>
              {s.done && <Check className="size-3" strokeWidth={3} />}
            </span>
            <span className="min-w-0">
              <span className={cn("block leading-tight", s.done ? "text-p-muted line-through" : "text-p-fg")}>{s.label}</span>
              {s.soon ? <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-p-subtle">Em breve</span> : !s.done && s.hint ? <span className="text-[11px] text-p-subtle">{s.hint}</span> : null}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
