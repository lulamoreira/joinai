import type { Compromisso } from "./utils";

/** Input is already company-scoped by RLS; participation never limits agenda reads. */
export function getUpcomingAppointments(items: readonly Compromisso[], now: number): Compromisso[] {
  return items
    .filter((item) => new Date(item.data_hora).getTime() >= now)
    .sort((a, b) => a.data_hora.localeCompare(b.data_hora))
    .slice(0, 10);
}