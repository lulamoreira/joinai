import { effectiveEnd } from './todayPanel';
import { getFeriado } from './holidays';
import { addDays, ymd, toLocalTimeInput, type Compromisso } from './utils';
export type Declined = ReadonlyMap<string, readonly string[]>;
export interface ConflictOptions { ignoreIds?: readonly string[]; ignoreGroup?: string | null; now?: number; onlyEmail?: string }
export interface Conflict { compromisso: Compromisso; pessoas: string[] }
export interface CandidateConflicts { candidato: Compromisso; conflitos: Conflict[] }
export function attendees(c: Pick<Compromisso, 'todos' | 'participantes' | 'criado_por'>, teamEmails: readonly string[]): string[] {
  return [...new Set(c.todos ? teamEmails : [...c.participantes, c.criado_por])];
}
/** Half-open intervals: touching endpoints never overlap. */
export function findConflicts(candidatos: readonly Compromisso[], existentes: readonly Compromisso[], teamEmails: readonly string[], naoVouPorCompromisso: Declined, options: ConflictOptions = {}): CandidateConflicts[] {
  const now = options.now ?? Date.now();
  return candidatos.map(candidato => {
    const start = Date.parse(candidato.data_hora), end = effectiveEnd(candidato);
    const mine = attendees(candidato, teamEmails).filter(e => !options.onlyEmail || e === options.onlyEmail);
    const conflitos: Conflict[] = [];
    if (!candidato.dia_inteiro && Number.isFinite(start) && end > start && !(naoVouPorCompromisso.get(candidato.id) ?? []).includes(options.onlyEmail ?? '')) {
      for (const compromisso of existentes) {
        if (compromisso.dia_inteiro || options.ignoreIds?.includes(compromisso.id) || (options.ignoreGroup && compromisso.recorrencia_grupo === options.ignoreGroup)) continue;
        const otherStart = Date.parse(compromisso.data_hora), otherEnd = effectiveEnd(compromisso);
        if (otherEnd <= now || otherEnd <= otherStart || !(start < otherEnd && otherStart < end)) continue;
        const declined = naoVouPorCompromisso.get(compromisso.id) ?? [];
        const others = attendees(compromisso, teamEmails);
        const pessoas = mine.filter(e => others.includes(e) && !declined.includes(e));
        if (pessoas.length) conflitos.push({ compromisso, pessoas });
      }
    }
    return { candidato, conflitos };
  });
}
export function suggestFreeSlot(c: Compromisso, existing: readonly Compromisso[], teamEmails: readonly string[], declined: Declined, options: ConflictOptions = {}): { data: string; horaInicio: string; horaFim: string } | null {
  if (c.dia_inteiro) return null;
  const requested = new Date(c.data_hora), duration = effectiveEnd(c) - requested.getTime();
  if (!Number.isFinite(duration) || duration <= 0 || duration > 11 * 3600000) return null;
  let weekdays = 0;
  for (let offset = 0; offset < 15; offset++) {
    const day = addDays(requested, offset);
    if (day.getDay() === 0 || day.getDay() === 6 || getFeriado(ymd(day))) continue;
    if (offset > 0 && ++weekdays > 5) break;
    const min = offset === 0 ? Math.max(480, requested.getHours() * 60 + requested.getMinutes()) : 480;
    for (let minute = min; minute + duration / 60000 <= 1140; minute += 15) {
      const start = new Date(day); start.setHours(0, minute, 0, 0);
      const end = new Date(start.getTime() + duration);
      const candidate = { ...c, data_hora: start.toISOString(), data_hora_fim: end.toISOString() };
      if (!findConflicts([candidate], existing, teamEmails, declined, options)[0]?.conflitos.length) return { data: ymd(start), horaInicio: toLocalTimeInput(start), horaFim: toLocalTimeInput(end) };
    }
  }
  return null;
}
export function declinedMap(rows: readonly { compromisso_id: string; user_email: string; resposta?: string | null }[]): Map<string, string[]> {
  const map = new Map<string, string[]>();
  for (const row of rows) if (!row.resposta || row.resposta === 'nao_vou') map.set(row.compromisso_id, [...(map.get(row.compromisso_id) ?? []), row.user_email]);
  return map;
}
