import { WeekDayColumn } from "./WeekDayColumn";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getDataCalendario } from "../holidays";
import { WEEKDAYS_SHORT, ymd } from "../utils";
import { type CalendarDay } from "./calendarModel";
export interface WeekGridProps {
  days: CalendarDay[];
  today: Date;
  email: string;
  unanswered: Set<string>;
  onSelect: (date: Date, id?: string) => void;
  onAdd: (date: Date, time?: string) => void;
}
const HOURS = Array.from({ length: 16 }, (_, i) => i + 6);
export function WeekGrid(p: WeekGridProps) {
  const ref = useRef<HTMLDivElement>(null);
  const period = p.days[0]?.date.getTime();
  useEffect(() => {
    if (ref.current)
      ref.current.scrollTop =
        (p.days.some((d) => ymd(d.date) === ymd(p.today))
          ? Math.max(6, p.today.getHours() - 1)
          : 8) *
          60 -
        360;
  }, [period]);
  return (
    <div className="hidden md:flex flex-col min-h-0 flex-1">
      <div className="grid grid-cols-[44px_repeat(7,minmax(0,1fr))] shrink-0 border-b border-border">
        <div />
        <>
          {p.days.map((d) => (
            <Button
              key={ymd(d.date)}
              variant="ghost"
              className="rounded-none text-xs h-10 px-1"
              onClick={() => p.onSelect(d.date)}
            >
              {WEEKDAYS_SHORT[d.date.getDay()]}{" "}
              <span
                className={cn(
                  "size-6 rounded-full inline-flex items-center justify-center",
                  ymd(d.date) === ymd(p.today) && "bg-primary text-primary-foreground",
                )}
              >
                {d.date.getDate()}
              </span>
            </Button>
          ))}
        </>
      </div>
      <div className="grid grid-cols-[44px_repeat(7,minmax(0,1fr))] border-b border-border shrink-0 max-h-32 overflow-y-auto">
        <span className="text-[9px] text-muted-foreground p-1">Dia todo</span>
        {p.days.map((d) => {
          const holiday = getDataCalendario(ymd(d.date));
          return (
            <div key={ymd(d.date)} className="border-l border-border p-0.5 min-w-0 space-y-0.5">
              {holiday && (
                <div
                  title={`${holiday.nome} ${holiday.periodo ?? ""}`}
                  className="bg-holiday text-holiday-foreground text-[10px] truncate"
                >
                  {holiday.tipo === "facultativo" ? "◌" : "🇧🇷"} {holiday.nome}
                </div>
              )}
              {d.birthdays.map((m) => (
                <div key={m.email} className="text-[10px] truncate">
                  🎂 {m.full_name || m.email}
                </div>
              ))}
              {d.items
                .filter((c) => c.dia_inteiro)
                .map((c) => (
                  <Button
                    key={c.id}
                    variant="ghost"
                    className="h-5 w-full justify-start rounded-sm bg-primary/15 text-primary px-1 text-[10px] truncate"
                    onClick={() => p.onSelect(d.date, c.id)}
                  >
                    {c.titulo}
                  </Button>
                ))}
              {d.tasks
                .filter(
                  (t) =>
                    t.prazo &&
                    new Date(t.prazo).getHours() === 0 &&
                    new Date(t.prazo).getMinutes() === 0,
                )
                .map((t) => (
                  <Button
                    key={t.id}
                    variant="ghost"
                    className="h-5 w-full px-1 text-[10px] truncate border border-dashed border-border text-muted-foreground"
                    onClick={() => p.onSelect(d.date)}
                  >
                    ☐ {t.titulo}
                  </Button>
                ))}
            </div>
          );
        })}
      </div>
      <div ref={ref} className="overflow-y-auto min-h-0 flex-1">
        <div className="relative grid grid-cols-[44px_repeat(7,minmax(0,1fr))] h-[960px]">
          <div>
            {HOURS.map((h) => (
              <div
                key={h}
                className="h-[60px] text-[10px] text-muted-foreground text-right pr-1 border-t border-border"
              >
                {String(h).padStart(2, "0")}:00
              </div>
            ))}
          </div>
          {p.days.map((day) => (
            <WeekDayColumn
              key={ymd(day.date)}
              day={day}
              today={p.today}
              email={p.email}
              unanswered={p.unanswered}
              onSelect={p.onSelect}
              onAdd={p.onAdd}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
