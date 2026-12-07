import type { Compromisso } from "./utils";

/** Browser-safe, pure helpers for meeting info, RSVP and reminders. */

export type Resposta = "vou" | "nao_vou" | "talvez";

export type LinkResult = { ok: true; value: string | null } | { ok: false; error: string };

export const LINK_ERROR = "Use um link que comece com https://";

/** Normalizes a pasted meeting link: adds https:// when there is no scheme; rejects other schemes. */
export function normalizeMeetingLink(raw: string): LinkResult {
  const v = raw.trim();
  if (!v) return { ok: true, value: null };
  const hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(v);
  // "host:port/..." looks like a scheme; treat digits after ":" as a port.
  const looksLikePort = /^[^/:]+:\d+(\/|$)/.test(v);
  let url = v;
  if (!hasScheme || looksLikePort) url = `https://${v}`;
  if (!/^https:\/\//i.test(url)) return { ok: false, error: LINK_ERROR };
  if (url.length > 500) return { ok: false, error: "Link muito longo (máx. 500 caracteres)" };
  try {
    const u = new URL(url);
    if (u.protocol !== "https:" || !u.hostname) return { ok: false, error: LINK_ERROR };
  } catch {
    return { ok: false, error: LINK_ERROR };
  }
  return { ok: true, value: url };
}

/** Involved = todos, listed participant or the creator. */
export function isInvolved(c: Pick<Compromisso, "todos" | "participantes" | "criado_por">, email: string): boolean {
  if (!email) return false;
  return c.todos || c.participantes.includes(email) || c.criado_por === email;
}

/** "Entrar" is highlighted from 15 min before start until the end (or start + 2h without end). */
export function isJoinHighlighted(c: Pick<Compromisso, "data_hora" | "data_hora_fim">, now: number): boolean {
  const start = new Date(c.data_hora).getTime();
  const end = c.data_hora_fim ? new Date(c.data_hora_fim).getTime() : start + 2 * 60 * 60 * 1000;
  return now >= start - 15 * 60 * 1000 && now <= end;
}

export function canRespond(c: Pick<Compromisso, "data_hora">, now: number): boolean {
  return new Date(c.data_hora).getTime() > now;
}

export const LEMBRETE_COM_HORA: { value: number | null; label: string }[] = [
  { value: null, label: "Sem lembrete" },
  { value: 0, label: "Na hora" },
  { value: 5, label: "5 min" },
  { value: 10, label: "10 min" },
  { value: 15, label: "15 min" },
  { value: 30, label: "30 min" },
  { value: 60, label: "1 hora" },
  { value: 1440, label: "1 dia antes" },
];
export const LEMBRETE_DIA_INTEIRO: { value: number | null; label: string }[] = [
  { value: null, label: "Sem lembrete" },
  { value: -480, label: "No dia, às 8h" },
  { value: 960, label: "Na véspera, às 8h" },
];
export const LEMBRETE_PADRAO_COM_HORA = 15;
export const LEMBRETE_PADRAO_DIA_INTEIRO = -480;

export function lembreteKey(c: Pick<Compromisso, "id" | "data_hora" | "lembrete_minutos">): string {
  return `${c.id}|${c.data_hora}|${c.lembrete_minutos}`;
}

/** Fires when now >= start − lembrete and before start (timed) or before end of start day (all-day). */
export function shouldFireLembrete(
  c: Pick<Compromisso, "data_hora" | "dia_inteiro" | "lembrete_minutos">,
  now: number,
): boolean {
  if (c.lembrete_minutos === null || c.lembrete_minutos === undefined) return false;
  const start = new Date(c.data_hora).getTime();
  const fireAt = start - c.lembrete_minutos * 60 * 1000;
  let limit = start;
  if (c.dia_inteiro) {
    const d = new Date(start);
    d.setHours(23, 59, 59, 999);
    limit = d.getTime();
  }
  return now >= fireAt && now < limit;
}

/** Extracts the start timestamp from a stored reminder key (for pruning). */
export function keyStart(key: string): number {
  const iso = key.split("|")[1] ?? "";
  const t = Date.parse(iso);
  return Number.isNaN(t) ? 0 : t;
}
