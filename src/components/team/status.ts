export type UserStatus = "disponivel" | "reuniao" | "home_office" | "fora";

export const STATUS_OPTIONS: {
  value: UserStatus;
  label: string;
  emoji: string;
  dotClass: string;
}[] = [
  { value: "disponivel", label: "Disponível", emoji: "🟢", dotClass: "bg-emerald-500" },
  { value: "reuniao", label: "Em reunião", emoji: "🔴", dotClass: "bg-red-500" },
  { value: "home_office", label: "Home office", emoji: "🏠", dotClass: "bg-amber-500" },
  { value: "fora", label: "Fora", emoji: "⚫", dotClass: "bg-zinc-500" },
];

export function getStatusInfo(status: string | null | undefined) {
  return STATUS_OPTIONS.find((s) => s.value === status) ?? STATUS_OPTIONS[0];
}

export function isBirthdayToday(data_nascimento: string | null | undefined): boolean {
  if (!data_nascimento) return false;
  // data_nascimento as YYYY-MM-DD (date column from Supabase)
  const [, m, d] = data_nascimento.split("-").map(Number);
  if (!m || !d) return false;
  const now = new Date();
  return now.getMonth() + 1 === m && now.getDate() === d;
}

/** Days from today until next anniversary (0 = today, ignores year). */
export function daysUntilBirthday(data_nascimento: string | null | undefined): number | null {
  if (!data_nascimento) return null;
  const [, m, d] = data_nascimento.split("-").map(Number);
  if (!m || !d) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const year = today.getFullYear();
  let target = new Date(year, m - 1, d, 0, 0, 0, 0);
  if (target.getTime() < today.getTime()) {
    target = new Date(year + 1, m - 1, d, 0, 0, 0, 0);
  }
  return Math.round((target.getTime() - today.getTime()) / 86400000);
}

export function formatBirthdayBR(data_nascimento: string): string {
  const [, m, d] = data_nascimento.split("-").map(Number);
  return `${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}`;
}