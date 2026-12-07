import { Button } from "@/components/ui/button";
import { AppointmentDetails } from "./AppointmentDetails";
import { TaskDetails } from "./TaskDetails";
import { CalendarDateBanner } from "../CalendarDateBanner";
import { getDataCalendario } from "../holidays";
import { addDays, ymd } from "../utils";
import { fullDay, capitalized, type CalendarDay } from "./calendarModel";
import type { DetailsContext } from "./types";
export interface CalendarListProps extends DetailsContext {
  days: CalendarDay[];
  today: Date;
  week?: boolean;
  onMore?: () => void;
}
export function CalendarList({ days, today, week, onMore, ...context }: CalendarListProps) {
  const visible = week
    ? days
    : days.filter(
        (d) =>
          d.items.length || d.tasks.length || d.birthdays.length || getDataCalendario(ymd(d.date)),
      );
  return (
    <div
      className="overflow-y-auto flex-1 min-h-0 p-3"
      aria-label={week ? "Semana em lista" : "Lista do calendário"}
    >
      {!visible.length && <p className="text-sm text-muted-foreground py-6">Nada neste período</p>}
      {visible.map((day, i) => {
        const key = ymd(day.date);
        const prev = visible[i - 1];
        const month = day.date.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
        return (
          <section key={key} className="mb-4">
            {(!prev || prev.date.getMonth() !== day.date.getMonth()) && (
              <h3 className="text-sm font-semibold text-muted-foreground border-b border-border py-2 mb-2">
                {capitalized(month)}
              </h3>
            )}
            <div className="flex justify-between gap-2 items-center">
              <h4 className="font-semibold text-sm">
                {key === ymd(today)
                  ? "Hoje"
                  : key === ymd(addDays(today, 1))
                    ? "Amanhã"
                    : fullDay(day.date)}
              </h4>
              <Button
                size="sm"
                variant="ghost"
                className="h-7 px-2"
                aria-label={`Novo compromisso em ${fullDay(day.date)}`}
                onClick={() => context.onAdd(day.date)}
              >
                +
              </Button>
            </div>
            <CalendarDateBanner data={getDataCalendario(key)} />
            {day.birthdays.map((m) => (
              <p key={m.email} className="text-xs py-1">
                🎂 {m.full_name || m.email}
              </p>
            ))}
            {day.items.map((c) => (
              <AppointmentDetails key={c.id} item={c} {...context} compact />
            ))}
            {day.tasks.map((t) => (
              <TaskDetails key={t.id} task={t} {...context} />
            ))}
            {week && !day.items.length && !day.tasks.length && (
              <p className="text-xs text-muted-foreground py-2">Nada neste dia</p>
            )}
          </section>
        );
      })}
      {onMore && (
        <Button variant="outline" className="w-full" onClick={onMore}>
          Carregar mais
        </Button>
      )}
    </div>
  );
}
