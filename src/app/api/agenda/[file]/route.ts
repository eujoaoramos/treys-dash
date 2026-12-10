import { NextResponse, type NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { verifyFeedKey } from "@/lib/calendarFeed";

export const dynamic = "force-dynamic";

const KIND_LABEL: Record<string, string> = {
  tarefa: "Tarefa",
  ligacao: "Ligação",
  whatsapp: "WhatsApp",
  visita: "Visita",
  reuniao: "Reunião",
};

const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\;");
const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

/**
 * Agenda do cliente em formato iCal (.ics), pra assinar no Google Agenda,
 * Calendário da Apple ou Outlook. Somente leitura.
 * GET /api/agenda/<clientId>.ics?k=<chave>
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const clientId = file.replace(/\.ics$/, "");
  if (!/^[0-9a-f-]{36}$/.test(clientId) || !verifyFeedKey(clientId, req.nextUrl.searchParams.get("k"))) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const db = supabaseAdmin();
  const from = new Date(Date.now() - 60 * 86_400_000).toISOString();
  const [{ data: client }, { data: tasks }] = await Promise.all([
    db.from("clients").select("name").eq("id", clientId).maybeSingle(),
    db.from("tasks").select("id, title, kind, due_at, done, notes, created_at, leads(name, phone)").eq("client_id", clientId).gte("due_at", from).order("due_at"),
  ]);

  const now = stamp(new Date());
  const events = (tasks || []).map((t: any) => {
    const start = new Date(t.due_at);
    const end = new Date(start.getTime() + (t.kind === "visita" || t.kind === "reuniao" ? 60 : 30) * 60_000);
    const desc = [KIND_LABEL[t.kind] || "Tarefa", t.leads?.name ? `Lead: ${t.leads.name}` : "", t.leads?.phone ? `Telefone: ${t.leads.phone}` : "", t.notes || ""]
      .filter(Boolean)
      .join("\n");
    return [
      "BEGIN:VEVENT",
      `UID:${t.id}@truelead`,
      `DTSTAMP:${now}`,
      `DTSTART:${stamp(start)}`,
      `DTEND:${stamp(end)}`,
      `SUMMARY:${esc((t.done ? "✓ " : "") + t.title)}`,
      `DESCRIPTION:${esc(desc)}`,
      `CATEGORIES:${esc(KIND_LABEL[t.kind] || "Tarefa")}`,
      t.done ? "STATUS:CANCELLED" : "STATUS:CONFIRMED",
      "END:VEVENT",
    ].join("\r\n");
  });

  const body = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//TrueLead//Agenda//PT-BR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${esc(`TrueLead · ${client?.name || "Agenda"}`)}`,
    "X-WR-TIMEZONE:America/Sao_Paulo",
    "REFRESH-INTERVAL;VALUE=DURATION:PT1H",
    "X-PUBLISHED-TTL:PT1H",
    ...events,
    "END:VCALENDAR",
  ].join("\r\n");

  return new NextResponse(body, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `inline; filename="truelead-agenda.ics"`,
      "Cache-Control": "no-store",
    },
  });
}
