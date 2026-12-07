import { useMemo } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import type { Compromisso } from "./utils";
import { ymd } from "./utils";
import type { TeamMember } from "@/components/team/useTeamPresence";
import type { Tarefa } from "./useTarefas";
import { usePresencas } from "./usePresencas";
import { buildDays } from "./calendar/calendarModel";
import { DayDetails } from "./calendar/DayDetails";
import type { DayActions } from "./calendar/types";
export interface DayAppointmentsDialogProps extends DayActions {
  open: boolean;
  date: Date | null;
  items: Compromisso[];
  currentEmail: string;
  team?: TeamMember[];
  tarefas?: Tarefa[];
  overdueTarefas?: Tarefa[];
  onClose: () => void;
}
export function DayAppointmentsDialog({
  open,
  date,
  items,
  currentEmail,
  team = [],
  tarefas = [],
  overdueTarefas = [],
  onClose,
  ...actions
}: DayAppointmentsDialogProps) {
  const day = useMemo(() => {
    if (!date) return null;
    const entry = buildDays([date], items, tarefas, team, currentEmail, false, true)[0];
    if (!entry) return null;
    // The home day dialog retains its existing overdue-tasks-on-today behavior.
    if (ymd(date) === ymd(new Date()))
      entry.tasks = [
        ...new Map([...overdueTarefas, ...entry.tasks].map((t) => [t.id, t])).values(),
      ].sort((a, b) => (a.prazo ?? "").localeCompare(b.prazo ?? ""));
    return entry;
  }, [date, items, tarefas, overdueTarefas, team, currentEmail]);
  const ids = useMemo(() => (open ? (day?.items.map((c) => c.id) ?? []) : []), [open, day]);
  const presence = usePresencas(ids);
  if (!day) return null;
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto p-0">
        <DialogTitle className="sr-only">Compromissos do dia</DialogTitle>
        <div className="pt-8">
          <DayDetails
            day={day}
            allItems={items}
            currentEmail={currentEmail}
            team={team}
            presence={presence}
            {...actions}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
