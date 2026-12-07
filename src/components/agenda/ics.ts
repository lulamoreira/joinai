import type { Compromisso } from './utils';
import { effectiveEnd } from './todayPanel';
export interface ExportPerson { email: string; full_name: string | null }
const pad = (n: number) => String(n).padStart(2, '0');
const utc = (date: Date) => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
/** All-day dates intentionally use São Paulo calendar dates, never UTC slicing. */
export function localExportDate(iso: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(iso));
  return ['year', 'month', 'day'].map(type => parts.find(p => p.type === type)?.value ?? '').join('');
}
function nextDate(date: string): string {
  const d = new Date(Date.UTC(Number(date.slice(0, 4)), Number(date.slice(4, 6)) - 1, Number(date.slice(6, 8)) + 1));
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}`;
}
export function eventDates(c: Compromisso): { start: string; end: string } {
  return c.dia_inteiro ? { start: localExportDate(c.data_hora), end: nextDate(localExportDate(c.data_hora_fim ?? c.data_hora)) } : { start: utc(new Date(c.data_hora)), end: utc(new Date(effectiveEnd(c))) };
}
export function escapeText(text: string): string { return text.replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,'); }
/** Fold by UTF-8 octets, reserving one byte for continuation whitespace. */
export function foldLine(line: string): string {
  const encoder = new TextEncoder(); let out = '', bytes = 0;
  for (const char of line) {
    const size = encoder.encode(char).length;
    if (bytes + size > 75) { out += '\r\n '; bytes = 1; }
    out += char; bytes += size;
  }
  return out;
}
export function exportDescription(c: Compromisso, team: readonly ExportPerson[] = []): string {
  const people = c.todos ? 'Todos' : c.participantes.map(e => team.find(p => p.email === e)?.full_name?.trim() || e).join(', ');
  return [c.descricao ?? '', c.link_reuniao ? `\nEntrar: ${c.link_reuniao}` : '', `Participantes: ${people || c.criado_por}`].filter(Boolean).join('\n');
}
export function alarmTrigger(minutes: number, allDay = false): string {
  if (minutes === 0) return 'PT0M';
  if (allDay && minutes === -480) return 'PT8H';
  if (allDay && minutes === 960) return '-PT16H';
  return `${minutes > 0 ? '-' : ''}PT${Math.abs(minutes)}M`;
}
export function generateIcs(items: readonly Compromisso[], team: readonly ExportPerson[] = [], now = new Date()): string {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//JoinAI//Agenda//PT-BR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  for (const c of items) {
    const dates = eventDates(c), kind = c.dia_inteiro ? ';VALUE=DATE' : '';
    lines.push('BEGIN:VEVENT', `UID:${escapeText(c.id)}@joinai.lovable.app`, `DTSTAMP:${utc(now)}`, `DTSTART${kind}:${dates.start}`, `DTEND${kind}:${dates.end}`, `SUMMARY:${escapeText(c.titulo)}`, `DESCRIPTION:${escapeText(exportDescription(c, team))}`);
    if (c.local) lines.push(`LOCATION:${escapeText(c.local)}`);
    if (c.link_reuniao) lines.push(`URL:${c.link_reuniao}`);
    if (c.lembrete_minutos !== null) lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escapeText(c.titulo)}`, `TRIGGER:${alarmTrigger(c.lembrete_minutos, c.dia_inteiro)}`, 'END:VALARM');
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.map(foldLine).join('\r\n') + '\r\n';
}
export function icsFilename(items: readonly Compromisso[], now = new Date()): string {
  if (items.length === 1) return `${items[0]?.titulo.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'compromisso'}.ics`;
  const date = localExportDate(now.toISOString());
  return `joinai-agenda-${date.slice(0, 4)}-${date.slice(4, 6)}-${date.slice(6)}.ics`;
}
export function googleCalendarLink(c: Compromisso, team: readonly ExportPerson[] = []): string {
  const d = eventDates(c);
  return 'https://calendar.google.com/calendar/render?action=TEMPLATE' + params({ text: c.titulo, dates: `${d.start}/${d.end}`, details: exportDescription(c, team), location: c.local ?? '' });
}
function params(values: Record<string, string>): string { return Object.entries(values).map(([k,v]) => `&${k}=${encodeURIComponent(v)}`).join(''); }
export function outlookCalendarLink(c: Compromisso, team: readonly ExportPerson[] = []): string {
  const d = eventDates(c);
  const isoDate = (s: string) => `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}T00:00:00`;
  return 'https://outlook.office.com/calendar/0/deeplink/compose?' + params({ subject: c.titulo, startdt: c.dia_inteiro ? isoDate(d.start) : new Date(c.data_hora).toISOString(), enddt: c.dia_inteiro ? isoDate(d.end) : new Date(effectiveEnd(c)).toISOString(), body: exportDescription(c, team), location: c.local ?? '', ...(c.dia_inteiro ? { allday: 'true' } : {}) }).slice(1);
}
