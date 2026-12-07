import { Button } from "@/components/ui/button";
import { CalendarDateBanner } from "../CalendarDateBanner";
import { getDataCalendario } from "../holidays";
import { ymd } from "../utils";
import { AppointmentDetails } from "./AppointmentDetails";
import { TaskDetails } from "./TaskDetails";
import { fullDay, type CalendarDay } from "./calendarModel";
import type { DetailsContext } from "./types";
export interface DayDetailsProps extends DetailsContext {
  day: CalendarDay;
  highlightedId?: string | null;
}
export function DayDetails({ day, highlightedId, ...context }: DayDetailsProps) {
  return (
    <section className="p-3 min-w-0" aria-label="Detalhes do dia">
      <h3 className="font-semibold text-base mb-2">{fullDay(day.date)}</h3>
      <div className="flex gap-2 mb-3">
        <Button size="sm" onClick={() => context.onAdd(day.date)}>
          + Compromisso
        </Button>
        {context.onAddTarefa && (
          <Button size="sm" variant="outline" onClick={() => context.onAddTarefa?.(day.date)}>
            + Tarefa
          </Button>
        )}
      </div>
      <CalendarDateBanner data={getDataCalendario(ymd(day.date))} />
      {day.birthdays.map((m) => (
        <p key={m.email} className="text-xs py-2">
          🎂 {m.full_name?.trim() || m.email}
        </p>
      ))}
      {!day.items.length && !day.tasks.length && (
        <p className="text-sm text-muted-foreground py-5">Nada neste dia</p>
      )}
      {day.items.map((c) => (
        <AppointmentDetails key={c.id} item={c} {...context} highlighted={highlightedId === c.id} />
      ))}
      {!!day.tasks.length && <h4 className="text-xs font-semibold mt-4">Tarefas</h4>}
      {day.tasks.map((t) => (
        <TaskDetails key={t.id} task={t} {...context} />
      ))}
    </section>
  );
}
