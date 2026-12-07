import { MonthGrid } from "./MonthGrid";
import { WeekGrid } from "./WeekGrid";
import { CalendarList } from "./CalendarList";
import { DayDetails } from "./DayDetails";
import type { CalendarDay, CalendarVision } from "./calendarModel";
import type { DetailsContext } from "./types";
export interface CalendarWorkspaceProps {
  vision: CalendarVision;
  days: CalendarDay[];
  now: Date;
  context: DetailsContext;
  anchor: Date;
  selected: Date;
  selectedDay: CalendarDay;
  highlight: string | null;
  currentEmail: string;
  unanswered: Set<string>;
  select: (date: Date, id?: string) => void;
  navigate: (n: number) => void;
  onMore: () => void;
}
export function CalendarWorkspace({
  vision,
  days,
  now,
  context,
  anchor,
  selected,
  selectedDay,
  highlight,
  currentEmail,
  unanswered,
  select,
  navigate,
  onMore,
}: CalendarWorkspaceProps) {
  return (
    <>
      {vision === "lista" ? (
        <CalendarList days={days} today={now} {...context} onMore={onMore} />
      ) : (
        <div className="calendar-body flex-1 min-h-0 flex flex-col md:grid md:grid-cols-[minmax(0,1fr)_360px]">
          {vision === "mes" ? (
            <MonthGrid
              days={days}
              anchor={anchor}
              selected={selected}
              today={now}
              email={currentEmail}
              unanswered={unanswered}
              onSelect={select}
              onAdd={context.onAdd}
              onNavigate={navigate}
            />
          ) : (
            <>
              <WeekGrid
                days={days}
                today={now}
                email={currentEmail}
                unanswered={unanswered}
                onSelect={select}
                onAdd={context.onAdd}
              />
              <div className="md:hidden flex flex-col min-h-0 flex-1">
                <CalendarList days={days} today={now} {...context} week />
              </div>
            </>
          )}
          <div
            className={
              vision === "semana"
                ? "hidden md:block overflow-y-auto min-h-0 border-l border-border"
                : "flex-1 overflow-y-auto min-h-0 border-t md:border-t-0 md:border-l border-border"
            }
          >
            <DayDetails day={selectedDay} {...context} highlightedId={highlight} />
          </div>
        </div>
      )}
    </>
  );
}
