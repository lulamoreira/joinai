import { MonthEntries } from "./MonthEntries";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getDataCalendario, categoriaData } from "../holidays";
import { isInvolved } from "../meeting";
import { ymd } from "../utils";
import { fullDay, isMultiDay, type CalendarDay } from "./calendarModel";
export interface MonthCellProps {
  day: CalendarDay;
  anchor: Date;
  selected: string;
  today: string;
  email: string;
  unanswered: Set<string>;
  capacity: number;
  hiddenSpans: number;
  onSelect: (date: Date, id?: string) => void;
  onAdd: (date: Date) => void;
}
export function MonthCell({
  day,
  anchor,
  selected,
  today,
  email,
  unanswered,
  capacity,
  hiddenSpans,
  onSelect,
  onAdd,
}: MonthCellProps) {
  const key = ymd(day.date);
  const holiday = getDataCalendario(key);
  const singles = day.items.filter((c) => !isMultiDay(c));
  const entries = [
    ...singles.map((c) => ({ id: c.id, type: "appointment" as const, item: c })),
    ...day.tasks.map((t) => ({ id: t.id, type: "task" as const, item: t })),
    ...day.birthdays.map((m) => ({ id: m.email, type: "birthday" as const, item: m })),
  ];
  const available = Math.max(0, capacity - (holiday ? 1 : 0));
  // Reserve a line for overflow only when not all entries actually fit.
  const limit = entries.length + hiddenSpans > available ? Math.max(0, available - 1) : available;
  const label = `${fullDay(day.date)}, ${day.items.length} compromissos, ${day.tasks.length} tarefas${holiday ? `, ${categoriaData(holiday)} ${holiday.nome}` : ""}`;
  return (
    <div
      data-selected={selected === key}
      className={cn(
        "calendar-cell relative group border-r border-b border-border min-w-0 overflow-hidden",
        day.date.getDay() === 0 || day.date.getDay() === 6 ? "bg-muted/40" : "bg-card",
        day.date.getMonth() !== anchor.getMonth() && "bg-muted/60",
        selected === key && "ring-2 ring-inset ring-primary",
      )}
    >
      <Button
        variant="ghost"
        data-calendar-day={key}
        className="absolute inset-0 h-full w-full rounded-none p-0 hover:bg-primary/5"
        aria-label={label}
        aria-pressed={selected === key}
        onClick={() => onSelect(day.date)}
        onKeyDown={(e) => {
          const offset = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
          if (offset === undefined) return;
          e.preventDefault();
          e.stopPropagation();
          const next = new Date(day.date);
          next.setDate(next.getDate() + offset);
          onSelect(next);
          requestAnimationFrame(() =>
            document
              .querySelector<HTMLButtonElement>(`[data-calendar-day="${ymd(next)}"]`)
              ?.focus(),
          );
        }}
      />
      <div className="relative pointer-events-none p-1 md:p-1.5">
        <span
          className={cn(
            "flex size-6 items-center justify-center rounded-full text-xs font-medium",
            key === today
              ? "bg-primary text-primary-foreground"
              : holiday
                ? "text-holiday-foreground"
                : day.date.getMonth() !== anchor.getMonth()
                  ? "text-muted-foreground"
                  : "text-foreground",
          )}
        >
          {day.date.getDate()}
        </span>
        <div className="flex gap-1 justify-center mt-0.5 md:hidden">
          {[
            ...day.items.map((c) => ({
              id: c.id,
              cls: isInvolved(c, email) ? "bg-primary" : "bg-muted-foreground",
            })),
            ...day.tasks.map((t) => ({ id: t.id, cls: "border border-muted-foreground" })),
          ]
            .slice(0, 3)
            .map((dot) => (
              <span key={dot.id} className={cn("size-1 rounded-full", dot.cls)} />
            ))}
        </div>
        <div className="hidden md:block space-y-0.5 mt-0.5">
          {holiday && (
            <div
              className="pointer-events-auto h-[18px] leading-[18px] bg-holiday text-holiday-foreground rounded-sm px-1 text-[10px] truncate"
              onClick={() => onSelect(day.date)}
              title={`${categoriaData(holiday)} · ${holiday.nome}${holiday.periodo ? ` · ${holiday.periodo}` : ""}`}
            >
              {holiday.tipo === "facultativo" ? "◌" : "🇧🇷"} {holiday.nome}
              {holiday.tipo === "facultativo" && " · fac."}
            </div>
          )}
          <MonthEntries
            entries={entries}
            limit={limit}
            email={email}
            unanswered={unanswered}
            date={day.date}
            onSelect={onSelect}
          />
          {entries.length + hiddenSpans > limit && (
            <Button
              variant="ghost"
              size="sm"
              className="pointer-events-auto h-[18px] py-0 leading-[18px] px-1 text-[10px] text-muted-foreground"
              onClick={() => onSelect(day.date)}
            >
              +{Math.max(0, entries.length - limit) + hiddenSpans} mais
            </Button>
          )}
        </div>
      </div>
      <Button
        variant="ghost"
        size="icon"
        title="Novo compromisso"
        aria-label={`Novo compromisso em ${fullDay(day.date)}`}
        className="hidden md:flex absolute right-1 top-1 size-5 opacity-0 group-hover:opacity-100 focus:opacity-100 [@media(hover:none)]:opacity-100"
        onClick={() => onAdd(day.date)}
      >
        +
      </Button>
    </div>
  );
}
