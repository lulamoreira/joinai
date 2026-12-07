import { addDays, startOfDay, ymd, type Compromisso } from "../utils";
import { effectiveEnd } from "../todayPanel";
import { isInvolved } from "../meeting";
import type { Tarefa } from "../useTarefas";
import type { TeamMember } from "@/components/team/useTeamPresence";

export type CalendarVision = "mes" | "semana" | "lista";
export interface CalendarDay {
  date: Date;
  items: Compromisso[];
  tasks: Tarefa[];
  birthdays: TeamMember[];
}
export function monthDays(anchor: Date): Date[] {
  const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const count =
    Math.ceil(
      (first.getDay() + new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0).getDate()) / 7,
    ) * 7;
  const start = addDays(first, -first.getDay());
  return Array.from({ length: count }, (_, i) => addDays(start, i));
}
export function weekDays(anchor: Date): Date[] {
  const start = addDays(startOfDay(anchor), -anchor.getDay());
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}
export function periodDays(anchor: Date, vision: CalendarVision, count: number): Date[] {
  return vision === "mes"
    ? monthDays(anchor)
    : vision === "semana"
      ? weekDays(anchor)
      : Array.from({ length: count }, (_, i) => addDays(startOfDay(anchor), i));
}
export function buildDays(
  dates: Date[],
  items: Compromisso[],
  tasks: Tarefa[],
  team: TeamMember[],
  email: string,
  mine: boolean,
  showTasks: boolean,
): CalendarDay[] {
  if (!dates.length) return [];
  const first = dates[0];
  const last = dates.at(-1);
  if (!first || !last) return [];
  const start = startOfDay(first).getTime();
  const end = addDays(startOfDay(last), 1).getTime();
  // Clip spans to the visible period instead of expanding the entire agenda.
  const visible = items.filter(
    (c) =>
      (!mine || isInvolved(c, email)) &&
      new Date(c.data_hora).getTime() < end &&
      effectiveEnd(c) >= start,
  );
  const visibleTasks = showTasks
    ? tasks.filter(
        (t) =>
          t.prazo &&
          (!mine || t.criado_por === email || t.responsavel_email === email) &&
          new Date(t.prazo).getTime() >= start &&
          new Date(t.prazo).getTime() < end,
      )
    : [];
  return dates.map((date) => {
    const key = ymd(date);
    return {
      date,
      items: visible
        .filter(
          (c) =>
            ymd(new Date(c.data_hora)) <= key &&
            ymd(new Date(c.data_hora_fim ?? c.data_hora)) >= key,
        )
        .sort(
          (a, b) =>
            Number(b.dia_inteiro) - Number(a.dia_inteiro) ||
            a.data_hora.localeCompare(b.data_hora) ||
            a.id.localeCompare(b.id),
        ),
      tasks: visibleTasks
        .filter((t) => t.prazo && ymd(new Date(t.prazo)) === key)
        .sort((a, b) => (a.prazo ?? "").localeCompare(b.prazo ?? "") || a.id.localeCompare(b.id)),
      birthdays: team.filter(
        (m) => m.exibir_aniversario && m.data_nascimento?.slice(5) === key.slice(5),
      ),
    };
  });
}
export function isMultiDay(c: Compromisso): boolean {
  return !!c.data_hora_fim && ymd(new Date(c.data_hora)) !== ymd(new Date(c.data_hora_fim));
}
export interface WeekSpan {
  item: Compromisso;
  column: number;
  length: number;
  lane: number;
}
export function weekSpans(days: CalendarDay[]): WeekSpan[] {
  const items = new Map<string, Compromisso>();
  days.forEach((d) => d.items.filter(isMultiDay).forEach((c) => items.set(c.id, c)));
  const occupied: number[] = [];
  const spans: WeekSpan[] = [];
  for (const item of [...items.values()].sort((a, b) => a.data_hora.localeCompare(b.data_hora))) {
    const indices = days.flatMap((d, i) => (d.items.some((c) => c.id === item.id) ? [i] : []));
    const column = indices[0];
    const last = indices.at(-1);
    if (column === undefined || last === undefined) continue;
    let lane = occupied.findIndex((end) => end < column);
    if (lane < 0) lane = occupied.length;
    occupied[lane] = last;
    spans.push({ item, column, length: last - column + 1, lane });
  }
  return spans;
}
export interface TimedPlacement {
  item: Compromisso;
  start: number;
  end: number;
  lane: number;
  columns: number;
}
export function timedPlacements(items: Compromisso[], date: Date): TimedPlacement[] {
  const midnight = startOfDay(date).getTime();
  const rows = items
    .filter((c) => !c.dia_inteiro)
    .map((item) => ({
      item,
      start: Math.max(360, (new Date(item.data_hora).getTime() - midnight) / 60000),
      end: Math.min(1320, (effectiveEnd(item) - midnight) / 60000),
      lane: 0,
      columns: 1,
    }))
    .filter((r) => r.end > r.start)
    .sort((a, b) => a.start - b.start || b.end - a.end);
  let group: TimedPlacement[] = [];
  let groupEnd = -1;
  const finish = () => {
    const columns = Math.max(1, ...group.map((r) => r.lane + 1));
    group.forEach((r) => {
      r.columns = columns;
    });
  };
  for (const row of rows) {
    if (row.start >= groupEnd) {
      finish();
      group = [];
      groupEnd = -1;
    }
    const active = group.filter((r) => r.end > row.start);
    while (active.some((r) => r.lane === row.lane)) row.lane++;
    group.push(row);
    groupEnd = Math.max(groupEnd, row.end);
  }
  finish();
  return rows;
}
export function initialHours(
  time: string,
): { start: string; end: string; nextDay: boolean } | null {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return null;
  const hour = Number(time.slice(0, 2));
  return {
    start: time,
    end: `${String((hour + 1) % 24).padStart(2, "0")}:${time.slice(3)}`,
    nextDay: hour === 23,
  };
}
export function capitalized(value: string): string {
  return value.charAt(0).toLocaleUpperCase("pt-BR") + value.slice(1);
}
export function fullDay(date: Date): string {
  return capitalized(
    date.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" }),
  );
}
