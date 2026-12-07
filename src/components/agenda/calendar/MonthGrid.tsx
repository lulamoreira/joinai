import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { isInvolved } from "../meeting";
import { ymd, WEEKDAYS_SHORT } from "../utils";
import { weekSpans, type CalendarDay } from "./calendarModel";
import { MonthCell } from "./MonthCell";
export interface MonthGridProps {
  days: CalendarDay[];
  anchor: Date;
  selected: Date;
  today: Date;
  email: string;
  unanswered: Set<string>;
  onSelect: (date: Date, id?: string) => void;
  onAdd: (date: Date) => void;
  onNavigate: (n: number) => void;
}
export function MonthGrid(p: MonthGridProps) {
  const ref = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const [height, setHeight] = useState(600);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect) setHeight(rect.height);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const weeks = Array.from({ length: p.days.length / 7 }, (_, i) => p.days.slice(i * 7, i * 7 + 7));
  return (
    <div
      className="calendar-month flex flex-col min-h-0"
      onTouchStart={(e) => {
        const t = e.touches[0];
        if (t) touch.current = { x: t.clientX, y: t.clientY };
      }}
      onTouchEnd={(e) => {
        const t = e.changedTouches[0];
        const start = touch.current;
        if (
          t &&
          start &&
          Math.abs(t.clientX - start.x) > 60 &&
          Math.abs(t.clientX - start.x) > Math.abs(t.clientY - start.y) * 1.5
        )
          p.onNavigate(t.clientX < start.x ? 1 : -1);
        touch.current = null;
      }}
    >
      <div className="grid grid-cols-7 shrink-0 border-b border-border">
        {WEEKDAYS_SHORT.map((d) => (
          <div key={d} className="text-center text-[10px] md:text-xs text-muted-foreground py-1.5">
            {d}
          </div>
        ))}
      </div>
      <div
        ref={ref}
        className="calendar-month-weeks flex flex-col flex-1 min-h-0 border-l border-border"
      >
        {weeks.map((week) => {
          const spans = weekSpans(week);
          const lanes = Math.max(0, ...spans.map((s) => s.lane + 1));
          const visibleLanes = Math.min(lanes, Math.max(1, Math.floor(height / weeks.length / 65)));
          const capacity = Math.max(
            0,
            Math.floor((height / weeks.length - 36 - visibleLanes * 22) / 20),
          );
          return (
            <div
              key={week[0]?.date.toISOString()}
              className="calendar-week-row relative flex-1 min-h-0 grid grid-cols-7"
            >
              {week.map((day, index) => (
                <MonthCell
                  key={ymd(day.date)}
                  day={day}
                  anchor={p.anchor}
                  selected={ymd(p.selected)}
                  today={ymd(p.today)}
                  email={p.email}
                  unanswered={p.unanswered}
                  capacity={capacity}
                  hiddenSpans={
                    spans.filter(
                      (s) =>
                        s.lane >= visibleLanes && s.column <= index && s.column + s.length > index,
                    ).length
                  }
                  onSelect={p.onSelect}
                  onAdd={p.onAdd}
                />
              ))}
              <div
                className="hidden md:grid absolute inset-x-0 bottom-0 grid-cols-7 gap-y-0.5 pointer-events-none"
                style={{ gridTemplateRows: `repeat(${visibleLanes}, 20px)` }}
              >
                {spans
                  .filter((s) => s.lane < visibleLanes)
                  .map((s) => (
                    <Button
                      key={s.item.id}
                      variant="ghost"
                      className={cn(
                        "pointer-events-auto h-5 rounded-sm mx-0.5 px-1 py-0 text-[10px] leading-4 justify-start truncate",
                        isInvolved(s.item, p.email)
                          ? "bg-primary/20 text-primary"
                          : "bg-muted text-muted-foreground",
                      )}
                      style={{
                        gridColumn: `${s.column + 1} / span ${s.length}`,
                        gridRow: s.lane + 1,
                      }}
                      title={s.item.titulo}
                      onClick={() => {
                        const day = week[s.column];
                        if (day) p.onSelect(day.date, s.item.id);
                      }}
                    >
                      {s.item.titulo}
                    </Button>
                  ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
