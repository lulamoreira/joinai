import { downloadIcs } from "../downloadIcs";
import { CalendarWorkspace } from "./CalendarWorkspace";
import { useCalendarPresentation } from "./useCalendarPresentation";
import { useMemo } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { usePresencas } from "../usePresencas";
import { useNow } from "../useNow";
import { isInvolved, canRespond } from "../meeting";
import { ymd, type Compromisso } from "../utils";
import type { Tarefa } from "../useTarefas";
import type { TeamMember } from "@/components/team/useTeamPresence";
import type { CalendarMode } from "../useCalendarMode";
import { buildDays, capitalized, periodDays } from "./calendarModel";
import { CalendarToolbar } from "./CalendarToolbar";
import type { DayActions } from "./types";
export interface CalendarViewProps extends DayActions {
  open: boolean;
  onClose: () => void;
  items: Compromisso[];
  tarefas: Tarefa[];
  team: TeamMember[];
  currentEmail: string;
  calendarMode: CalendarMode;
  suspended?: boolean;
}
export function CalendarView({
  open,
  onClose,
  items,
  tarefas,
  team,
  currentEmail,
  calendarMode,
  suspended,
  ...actions
}: CalendarViewProps) {
  const now = useNow();
  const {
    vision,
    mine,
    tasks,
    anchor,
    selected,
    highlight,
    count,
    setCount,
    changeVision,
    changeFilters,
    navigate,
    today,
    select,
  } = useCalendarPresentation(open, calendarMode, suspended);
  const dates = useMemo(() => periodDays(anchor, vision, count), [anchor, vision, count]);
  const days = useMemo(
    () => buildDays(dates, items, tarefas, team, currentEmail, mine, tasks),
    [dates, items, tarefas, team, currentEmail, mine, tasks],
  );
  const ids = useMemo(
    () => (open ? [...new Set(days.flatMap((d) => d.items.map((c) => c.id)))] : []),
    [open, days],
  );
  const presence = usePresencas(ids);
  const unanswered = useMemo(
    () =>
      new Set(
        days.flatMap((d) =>
          d.items
            .filter(
              (c) =>
                isInvolved(c, currentEmail) &&
                canRespond(c, now.getTime()) &&
                !presence.items.some(
                  (p) => p.compromisso_id === c.id && p.user_email === currentEmail && p.resposta,
                ),
            )
            .map((c) => c.id),
        ),
      ),
    [days, currentEmail, presence.items, now],
  );
  const selectedDay = days.find((d) => ymd(d.date) === ymd(selected)) ?? {
    date: selected,
    items: [],
    tasks: [],
    birthdays: [],
  };
  function add(date: Date, time?: string) {
    select(date);
    actions.onAdd(date, time);
  }
  const context = { allItems: items, ...actions, onAdd: add, currentEmail, team, presence };
  const title =
    vision === "mes"
      ? capitalized(anchor.toLocaleDateString("pt-BR", { month: "long", year: "numeric" }))
      : vision === "semana"
        ? `${dates[0]?.getDate()}–${dates.at(-1)?.getDate()} · ${capitalized(anchor.toLocaleDateString("pt-BR", { month: "long", year: "numeric" }))}`
        : capitalized(
            anchor.toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" }),
          );
  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v && !suspended) onClose();
      }}
    >
      <DialogContent
        aria-describedby={undefined}
        className="calendar-dialog flex flex-col gap-0 p-0 overflow-hidden left-0 top-0 translate-x-0 translate-y-0 w-screen h-[100dvh] max-w-none rounded-none sm:rounded-none border-0 md:left-1/2 md:top-1/2 md:-translate-x-1/2 md:-translate-y-1/2 md:w-[96vw] md:max-w-[1400px] md:h-[92vh] md:rounded-lg md:border data-[state=open]:slide-in-from-left-0 data-[state=open]:slide-in-from-top-0 data-[state=closed]:slide-out-to-left-0 data-[state=closed]:slide-out-to-top-0 [&>button:last-child]:hidden"
        onInteractOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => {
          if (suspended) e.preventDefault();
        }}
      >
        <CalendarToolbar
          title={title}
          vision={vision}
          mine={mine}
          tasks={tasks}
          onVision={changeVision}
          onMine={(m) => changeFilters(m, tasks)}
          onTasks={(t) => changeFilters(mine, t)}
          onNavigate={navigate}
          onToday={today}
          onNew={() => actions.onAdd(selected)}
          onClose={onClose}
          onExport={() => {
            const visible = [...new Map(days.flatMap(d => d.items).map(c => [c.id, c])).values()];
            downloadIcs(visible, team);
          }}
        />
        <CalendarWorkspace
          vision={vision}
          days={days}
          now={now}
          context={context}
          anchor={anchor}
          selected={selected}
          selectedDay={selectedDay}
          highlight={highlight}
          currentEmail={currentEmail}
          unanswered={unanswered}
          select={select}
          navigate={navigate}
          onMore={() => setCount((c) => c + 30)}
        />
      </DialogContent>
    </Dialog>
  );
}
