/**
 * Pure selection rules for the "Hoje" panel (browser-safe, no I/O).
 * Kept separate from the component so the rules can be unit-tested.
 */
import { addDays, groupByDay, startOfDay, ymd, type Compromisso } from "./utils";
import { isInvolved } from "./meeting";
import type { Tarefa } from "./useTarefas";
import { getDatasCalendario, type DataCalendario } from "./holidays";

export type ItemStatus = "ended" | "ongoing" | "upcoming";

/** Effective end: explicit end, end of day for all-day, otherwise start + 1h. */
export function effectiveEnd(c: Pick<Compromisso, "data_hora" | "data_hora_fim" | "dia_inteiro">): number {
  if (c.data_hora_fim) return new Date(c.data_hora_fim).getTime();
  const start = new Date(c.data_hora);
  if (c.dia_inteiro) return addDays(startOfDay(start), 1).getTime();
  return start.getTime() + 60 * 60 * 1000;
}

export function itemStatus(c: Pick<Compromisso, "data_hora" | "data_hora_fim" | "dia_inteiro">, now: number): ItemStatus {
  const end = effectiveEnd(c);
  if (end <= now) return "ended";
  if (!c.dia_inteiro && new Date(c.data_hora).getTime() <= now) return "ongoing";
  return "upcoming";
}

function sortByDay(a: Compromisso, b: Compromisso): number {
  if (a.dia_inteiro !== b.dia_inteiro) return a.dia_inteiro ? -1 : 1;
  return new Date(a.data_hora).getTime() - new Date(b.data_hora).getTime();
}

/** Today's involved appointments, then upcoming ones to complete up to `fill`. */
export function selectTodayAppointments(
  items: Compromisso[],
  email: string,
  now: Date,
  fill = 3,
): { hoje: Compromisso[]; proximos: Compromisso[] } {
  const mine = items.filter((c) => isInvolved(c, email));
  const hoje = [...(groupByDay(mine).get(ymd(now)) ?? [])].sort(sortByDay);
  if (hoje.length >= fill) return { hoje, proximos: [] };
  const tomorrow = addDays(startOfDay(now), 1).getTime();
  const proximos = mine
    .filter((c) => new Date(c.data_hora).getTime() >= tomorrow)
    .sort((a, b) => new Date(a.data_hora).getTime() - new Date(b.data_hora).getTime())
    .slice(0, fill - hoje.length);
  return { hoje, proximos };
}

export type TarefaHoje = { tarefa: Tarefa; atrasoDias: number };

/** My pending tasks: overdue first (oldest first), then due today; max `limit`. */
export function selectMyTasks(tarefas: Tarefa[], email: string, now: Date, limit = 5): TarefaHoje[] {
  const todayStart = startOfDay(now).getTime();
  const todayKey = ymd(now);
  const out: TarefaHoje[] = [];
  for (const t of tarefas) {
    if (t.concluida || !t.prazo) continue;
    const mine = t.responsavel_email ? t.responsavel_email === email : t.criado_por === email;
    if (!mine) continue;
    const prazo = new Date(t.prazo);
    const key = ymd(prazo);
    if (key > todayKey) continue;
    const dias = key === todayKey ? 0 : Math.round((todayStart - startOfDay(prazo).getTime()) / 86_400_000);
    out.push({ tarefa: t, atrasoDias: dias });
  }
  out.sort((a, b) => b.atrasoDias - a.atrasoDias || (a.tarefa.prazo ?? "").localeCompare(b.tarefa.prazo ?? ""));
  return out.slice(0, limit);
}

export type Aniversario<M> = { member: M; date: Date; diasAte: number };

/** Birthdays from today through `days` ahead (inclusive), soonest first. */
export function selectBirthdays<M extends { data_nascimento: string | null; exibir_aniversario: boolean }>(
  team: M[],
  now: Date,
  days = 7,
): Aniversario<M>[] {
  const today = startOfDay(now);
  const out: Aniversario<M>[] = [];
  for (const m of team) {
    if (!m.exibir_aniversario || !m.data_nascimento) continue;
    const [, mo, d] = m.data_nascimento.split("-").map(Number);
    if (!mo || !d) continue;
    for (let i = 0; i <= days; i++) {
      const day = addDays(today, i);
      if (day.getMonth() + 1 === mo && day.getDate() === d) {
        out.push({ member: m, date: day, diasAte: i });
        break;
      }
    }
  }
  return out.sort((a, b) => a.diasAte - b.diasAte);
}

/** Next national holiday or forecast optional date on/after today. */
export function nextCalendarDate(now: Date): DataCalendario | null {
  const key = ymd(now);
  const y = now.getFullYear();
  return [...getDatasCalendario(y), ...getDatasCalendario(y + 1)].find((d) => d.data >= key) ?? null;
}
