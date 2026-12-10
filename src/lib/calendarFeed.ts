import "server-only";
import { createHmac, timingSafeEqual } from "crypto";

/**
 * Link de assinatura da agenda (iCal / .ics) — o Google Agenda, o Calendário
 * da Apple e o Outlook assinam esse endereço e mostram as tarefas do cliente.
 * A chave é uma assinatura HMAC do id do cliente: dá acesso só à agenda
 * (somente leitura), não ao painel.
 */
function key(clientId: string) {
  const secret = process.env.CLIENT_TOKEN_SECRET || process.env.CRON_SECRET || "";
  if (!secret) return null;
  return createHmac("sha256", secret).update(`agenda:${clientId}`).digest("base64url").slice(0, 32);
}

export function calendarFeedUrl(clientId: string) {
  const k = key(clientId);
  if (!k) return null;
  const base = (process.env.NEXT_PUBLIC_SITE_URL || "https://treys-dashboard-rosy.vercel.app").replace(/\/$/, "");
  return `${base}/api/agenda/${clientId}.ics?k=${k}`;
}

export function verifyFeedKey(clientId: string, given: string | null) {
  const k = key(clientId);
  if (!k || !given || given.length !== k.length) return false;
  return timingSafeEqual(Buffer.from(k), Buffer.from(given));
}
