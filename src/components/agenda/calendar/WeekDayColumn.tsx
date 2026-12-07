import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { isInvolved } from "../meeting";
import { formatTimeBR, ymd } from "../utils";
import { timedPlacements, type CalendarDay } from "./calendarModel";
export interface WeekDayColumnProps {
  day: CalendarDay;
  today: Date;
  email: string;
  unanswered: Set<string>;
  onSelect: (date: Date, id?: string) => void;
  onAdd: (date: Date, time?: string) => void;
}
const HOURS = Array.from({ length: 16 }, (_, i) => i + 6);
export function WeekDayColumn({
  day,
  today,
  email,
  unanswered,
  onSelect,
  onAdd,
}: WeekDayColumnProps) {
  return (
    <div key={ymd(day.date)} className="relative border-l border-border min-w-0">
      {HOURS.map((h) => (
        <Button
          key={h}
          variant="ghost"
          className="block h-[60px] w-full rounded-none border-t border-border p-0 hover:bg-primary/5"
          aria-label={`Novo compromisso ${ymd(day.date)} ${String(h).padStart(2, "0")}:00`}
          onClick={() => onAdd(day.date, `${String(h).padStart(2, "0")}:00`)}
        />
      ))}
      {timedPlacements(day.items, day.date).map((r) => (
        <Button
          key={r.item.id}
          variant="ghost"
          title={`${formatTimeBR(r.item.data_hora)} ${r.item.titulo}`}
          className={cn(
            "absolute rounded-sm border border-primary/30 px-1 py-0.5 text-[10px] block text-left overflow-hidden whitespace-normal",
            isInvolved(r.item, email)
              ? "bg-primary/15 text-primary"
              : "bg-muted text-muted-foreground",
          )}
          style={{
            top: r.start - 360,
            height: r.end - r.start,
            left: `${(100 * r.lane) / r.columns}%`,
            width: `${100 / r.columns}%`,
          }}
          onClick={() => onSelect(day.date, r.item.id)}
        >
          <strong className="block truncate">
            {unanswered.has(r.item.id) && (
              <span className="inline-block size-1.5 rounded-full bg-warning mr-1" />
            )}
            {formatTimeBR(r.item.data_hora)}
          </strong>
          <span className="block truncate">{r.item.titulo}</span>
        </Button>
      ))}
      {day.tasks
        .filter(
          (t) =>
            t.prazo && (new Date(t.prazo).getHours() !== 0 || new Date(t.prazo).getMinutes() !== 0),
        )
        .map((t) => {
          const time = new Date(t.prazo ?? "");
          const minutes = time.getHours() * 60 + time.getMinutes();
          return minutes >= 360 && minutes < 1320 ? (
            <Button
              key={t.id}
              variant="outline"
              className={cn(
                "absolute right-0 z-10 h-5 max-w-full text-[9px] px-1 border-dashed bg-card text-muted-foreground truncate",
                t.concluida && "line-through opacity-60",
                !t.concluida &&
                  new Date(t.prazo ?? "").getTime() < Date.now() &&
                  "text-destructive",
              )}
              style={{ top: minutes - 360 }}
              onClick={() => onSelect(day.date)}
            >
              ☐ {t.titulo}
            </Button>
          ) : null;
        })}
      {ymd(day.date) === ymd(today) && today.getHours() >= 6 && today.getHours() < 22 && (
        <div
          className="absolute inset-x-0 border-t border-destructive pointer-events-none z-20"
          style={{ top: today.getHours() * 60 + today.getMinutes() - 360 }}
        >
          <span className="absolute -left-1 -top-1 size-2 rounded-full bg-destructive" />
        </div>
      )}
    </div>
  );
}
