export type Recorrencia = {
  tipo: "diario" | "semanal" | "mensal";
  dias_semana: number[];
  fim_tipo: "semanas" | "meses" | "data";
  fim_valor: number;
  fim_data: string | null;
};

export type Compromisso = {
  id: string;
  titulo: string;
  descricao: string | null;
  data_hora: string;
  data_hora_fim: string | null;
  participantes: string[];
  todos: boolean;
  criado_por: string;
  created_at: string;
  dia_inteiro: boolean;
  recorrencia: Recorrencia | null;
  recorrencia_grupo: string | null;
};

export const WEEKDAYS_SHORT = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
export const MONTHS_SHORT = [
  "jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez",
];

export const FERIADOS: { data: string; nome: string }[] = [
  { data: "2026-01-01", nome: "Confraternização Universal" },
  { data: "2026-02-16", nome: "Carnaval" },
  { data: "2026-02-17", nome: "Carnaval" },
  { data: "2026-02-18", nome: "Quarta-feira de Cinzas (ponto facultativo)" },
  { data: "2026-04-03", nome: "Sexta-feira Santa" },
  { data: "2026-04-21", nome: "Tiradentes" },
  { data: "2026-05-01", nome: "Dia do Trabalho" },
  { data: "2026-06-04", nome: "Corpus Christi (ponto facultativo)" },
  { data: "2026-09-07", nome: "Independência do Brasil" },
  { data: "2026-10-12", nome: "Nossa Senhora Aparecida" },
  { data: "2026-11-02", nome: "Finados" },
  { data: "2026-11-15", nome: "Proclamação da República" },
  { data: "2026-11-20", nome: "Consciência Negra" },
  { data: "2026-12-25", nome: "Natal" },
];

const FERIADOS_MAP: Map<string, string> = new Map(
  FERIADOS.map((f) => [f.data, f.nome]),
);

export function getFeriado(dateKey: string): string | null {
  return FERIADOS_MAP.get(dateKey) ?? null;
}

export function ymd(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function startOfDay(d: Date): Date {
  const c = new Date(d);
  c.setHours(0, 0, 0, 0);
  return c;
}

export function addDays(d: Date, n: number): Date {
  const c = new Date(d);
  c.setDate(c.getDate() + n);
  return c;
}

export function generate15Days(start: Date = new Date()): Date[] {
  const s = startOfDay(start);
  return Array.from({ length: 15 }, (_, i) => addDays(s, i));
}

export function groupByDay(items: Compromisso[]): Map<string, Compromisso[]> {
  const map = new Map<string, Compromisso[]>();
  for (const c of items) {
    const start = startOfDay(new Date(c.data_hora));
    const end = c.data_hora_fim
      ? startOfDay(new Date(c.data_hora_fim))
      : start;
    let cursor = new Date(start);
    // Cap span to avoid runaway loops
    let safety = 366;
    while (cursor.getTime() <= end.getTime() && safety-- > 0) {
      const key = ymd(cursor);
      const arr = map.get(key) ?? [];
      arr.push(c);
      map.set(key, arr);
      cursor = addDays(cursor, 1);
    }
  }
  for (const arr of map.values()) {
    arr.sort((a, b) => a.data_hora.localeCompare(b.data_hora));
  }
  return map;
}

export function formatDateTimeBR(iso: string): string {
  const d = new Date(iso);
  const wd = WEEKDAYS_SHORT[d.getDay()];
  const day = String(d.getDate()).padStart(2, "0");
  const mo = MONTHS_SHORT[d.getMonth()];
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${wd}, ${day} ${mo} · ${hh}h${mm}`;
}

export function formatTimeBR(iso: string): string {
  const d = new Date(iso);
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${hh}h${mm}`;
}

export function formatRelativeDays(iso: string): string {
  const target = startOfDay(new Date(iso)).getTime();
  const today = startOfDay(new Date()).getTime();
  const diff = Math.round((target - today) / (1000 * 60 * 60 * 24));
  if (diff === 0) return "hoje";
  if (diff === 1) return "amanhã";
  if (diff < 0) return `há ${Math.abs(diff)} dia${Math.abs(diff) > 1 ? "s" : ""}`;
  return `em ${diff} dias`;
}

export function isUserConcerned(c: Compromisso, email: string): boolean {
  return c.todos || c.participantes.includes(email);
}

export function capitalizeTitle(s: string): string {
  const t = (s ?? "").trim();
  if (!t) return t;
  return t.charAt(0).toLocaleUpperCase("pt-BR") + t.slice(1);
}

export function toLocalDateInput(d: Date): string {
  return ymd(d);
}

export function toLocalTimeInput(d: Date): string {
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

export function combineDateTime(date: string, time: string): string {
  // date = "YYYY-MM-DD", time = "HH:MM" — interpret as local time, return ISO
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  const local = new Date(y, (m ?? 1) - 1, d ?? 1, hh ?? 0, mm ?? 0, 0, 0);
  return local.toISOString();
}

export function formatDateBR(iso: string): string {
  const d = new Date(iso);
  const day = String(d.getDate()).padStart(2, "0");
  const mo = MONTHS_SHORT[d.getMonth()];
  return `${day} ${mo}`;
}

export function formatRangeBR(c: Compromisso): string {
  const start = new Date(c.data_hora);
  const startDay = formatDateBR(c.data_hora);
  if (!c.data_hora_fim) {
    if (c.dia_inteiro) return `${startDay} · Dia inteiro`;
    return `${startDay} ${formatTimeBR(c.data_hora)}`;
  }
  const end = new Date(c.data_hora_fim);
  const sameDay =
    start.getFullYear() === end.getFullYear() &&
    start.getMonth() === end.getMonth() &&
    start.getDate() === end.getDate();
  if (c.dia_inteiro) {
    return sameDay
      ? `${startDay} · Dia inteiro`
      : `${startDay} → ${formatDateBR(c.data_hora_fim)} · Dia inteiro`;
  }
  if (sameDay) {
    return `${startDay} ${formatTimeBR(c.data_hora)} → ${formatTimeBR(c.data_hora_fim)}`;
  }
  return `${startDay} ${formatTimeBR(c.data_hora)} → ${formatDateBR(c.data_hora_fim)} ${formatTimeBR(c.data_hora_fim)}`;
}

/**
 * Expand a recurrence config into a list of [startISO, endISO|null] pairs.
 * Caller provides initial start/end (already combined ISO) used as the first occurrence.
 */
export function expandRecurrence(params: {
  startDate: string; // YYYY-MM-DD
  startTime: string | null; // HH:MM or null
  endDate: string | null; // YYYY-MM-DD or null (per-occurrence end same date if null)
  endTime: string | null;
  rec: Recorrencia;
}): { start: string; end: string | null }[] {
  const { startDate, startTime, endDate, endTime, rec } = params;
  const occurrences: { start: string; end: string | null }[] = [];

  const baseStart = parseLocalDate(startDate);
  const buildPair = (occStart: Date) => {
    const sIso = combineDateTime(
      ymd(occStart),
      startTime ?? "00:00",
    );
    let eIso: string | null = null;
    if (endDate) {
      // shift end by same delta as occurrence shift
      const deltaDays = Math.round(
        (occStart.getTime() - baseStart.getTime()) / (1000 * 60 * 60 * 24),
      );
      const eDate = parseLocalDate(endDate);
      eDate.setDate(eDate.getDate() + deltaDays);
      eIso = combineDateTime(ymd(eDate), endTime ?? startTime ?? "23:59");
    } else if (endTime) {
      eIso = combineDateTime(ymd(occStart), endTime);
    }
    return { start: sIso, end: eIso };
  };

  // Determine cutoff
  const cutoff = computeRecurrenceCutoff(baseStart, rec);

  if (rec.tipo === "diario") {
    let cur = new Date(baseStart);
    let safety = 800;
    while (cur.getTime() <= cutoff.getTime() && safety-- > 0) {
      occurrences.push(buildPair(cur));
      cur = addDays(cur, 1);
    }
  } else if (rec.tipo === "semanal") {
    const days = rec.dias_semana.length
      ? rec.dias_semana
      : [baseStart.getDay()];
    let cur = new Date(baseStart);
    let safety = 800;
    while (cur.getTime() <= cutoff.getTime() && safety-- > 0) {
      if (days.includes(cur.getDay()) && cur.getTime() >= baseStart.getTime()) {
        occurrences.push(buildPair(cur));
      }
      cur = addDays(cur, 1);
    }
  } else if (rec.tipo === "mensal") {
    let cur = new Date(baseStart);
    let safety = 60;
    while (cur.getTime() <= cutoff.getTime() && safety-- > 0) {
      occurrences.push(buildPair(cur));
      const next = new Date(cur);
      next.setMonth(next.getMonth() + 1);
      cur = next;
    }
  }
  return occurrences;
}

function parseLocalDate(date: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1, 0, 0, 0, 0);
}

function computeRecurrenceCutoff(start: Date, rec: Recorrencia): Date {
  if (rec.fim_tipo === "data" && rec.fim_data) {
    return parseLocalDate(rec.fim_data);
  }
  if (rec.fim_tipo === "semanas") {
    return addDays(start, Math.max(1, rec.fim_valor) * 7);
  }
  if (rec.fim_tipo === "meses") {
    const e = new Date(start);
    e.setMonth(e.getMonth() + Math.max(1, rec.fim_valor));
    return e;
  }
  return addDays(start, 28);
}