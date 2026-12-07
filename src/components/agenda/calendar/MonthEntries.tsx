import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { isInvolved } from "../meeting";
import { formatTimeBR, type Compromisso } from "../utils";
import type { Tarefa } from "../useTarefas";
import type { TeamMember } from "@/components/team/useTeamPresence";
export type MonthEntry =
  | { id: string; type: "appointment"; item: Compromisso }
  | { id: string; type: "task"; item: Tarefa }
  | { id: string; type: "birthday"; item: TeamMember };
export interface MonthEntriesProps {
  entries: MonthEntry[];
  limit: number;
  email: string;
  unanswered: Set<string>;
  date: Date;
  onSelect: (date: Date, id?: string) => void;
}
export function MonthEntries({
  entries,
  limit,
  email,
  unanswered,
  date,
  onSelect,
}: MonthEntriesProps) {
  return (
    <>
      {entries.slice(0, limit).map((entry) =>
        entry.type === "appointment" ? (
          <Button
            key={entry.id}
            variant="ghost"
            className={cn(
              "pointer-events-auto block w-full h-[18px] leading-[18px] py-0 text-[11px] px-1 text-left rounded-sm truncate",
              isInvolved(entry.item, email) ? "text-primary" : "text-muted-foreground",
              entry.item.dia_inteiro && "bg-primary/15",
            )}
            onClick={(e) => {
              e.stopPropagation();
              onSelect(date, entry.id);
            }}
            title={entry.item.titulo}
          >
            <span
              className={cn(
                "inline-block size-1.5 rounded-full mr-1",
                unanswered.has(entry.id)
                  ? "bg-warning"
                  : isInvolved(entry.item, email)
                    ? "bg-primary"
                    : "bg-muted-foreground",
              )}
            />
            {!entry.item.dia_inteiro && (
              <strong className="mr-1">
                {formatTimeBR(entry.item.data_hora).replace("h00", "h")}
              </strong>
            )}
            {entry.item.titulo}
          </Button>
        ) : entry.type === "task" ? (
          <div
            key={entry.id}
            className={cn(
              "h-[18px] leading-4 px-1 text-[11px] truncate border border-dashed border-border text-muted-foreground rounded-sm",
              entry.item.concluida && "line-through opacity-60",
            )}
          >
            <span
              className={cn(
                !entry.item.concluida &&
                  entry.item.prazo &&
                  new Date(entry.item.prazo).getTime() < Date.now() &&
                  "text-destructive",
              )}
            >
              {entry.item.concluida ? "☑" : "☐"}
            </span>{" "}
            {entry.item.titulo}
          </div>
        ) : (
          <div key={entry.id} className="h-[18px] leading-[18px] text-[11px] truncate">
            🎂 {entry.item.full_name || entry.item.email}
          </div>
        ),
      )}
    </>
  );
}
