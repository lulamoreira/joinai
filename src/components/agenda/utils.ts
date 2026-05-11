export type Compromisso = {
  id: string;
  titulo: string;
  descricao: string | null;
  data_hora: string;
  participantes: string[];
  todos: boolean;
  criado_por: string;
  created_at: string;
};

export const WEEKDAYS_SHORT = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
export const MONTHS_SHORT = [
  "jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez",
];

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
    const key = ymd(new Date(c.data_hora));
    const arr = map.get(key) ?? [];
    arr.push(c);
    map.set(key, arr);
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