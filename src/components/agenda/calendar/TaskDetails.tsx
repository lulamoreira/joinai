import { Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { formatTimeBR } from "../utils";
import type { Tarefa } from "../useTarefas";
import type { DayActions } from "./types";
export interface TaskDetailsProps extends DayActions {
  task: Tarefa;
  currentEmail: string;
}
export function TaskDetails({
  task: t,
  currentEmail,
  onToggleTarefa,
  onEditTarefa,
  onDeleteTarefa,
}: TaskDetailsProps) {
  const mine = t.criado_por === currentEmail;
  const overdue = !t.concluida && !!t.prazo && new Date(t.prazo).getTime() < Date.now();
  return (
    <div className="flex items-start gap-2 border border-dashed border-border p-2 rounded-md my-2">
      <Checkbox
        aria-label={`Concluir tarefa ${t.titulo}`}
        checked={t.concluida}
        disabled={!(mine || t.responsavel_email === currentEmail) || !onToggleTarefa}
        onCheckedChange={() => void onToggleTarefa?.(t)}
        className={cn("mt-1", overdue && "border-destructive")}
      />
      <div className="min-w-0 flex-1">
        <div
          className={cn("text-sm break-words", t.concluida && "line-through text-muted-foreground")}
        >
          {t.titulo}
        </div>
        <div className={cn("text-xs text-muted-foreground", overdue && "text-destructive")}>
          {t.prazo && formatTimeBR(t.prazo)}
          {overdue && " · atrasada"}
        </div>
      </div>
      {mine && (
        <div className="flex shrink-0">
          {onEditTarefa && (
            <Button
              size="icon"
              variant="ghost"
              className="h-7 w-7"
              aria-label={`Editar tarefa ${t.titulo}`}
              title="Editar tarefa"
              onClick={() => onEditTarefa(t)}
            >
              <Pencil className="size-3.5" />
            </Button>
          )}
          {onDeleteTarefa && (
            <Button
              size="icon"
              variant="ghost"
              className="h-7 w-7 text-destructive"
              aria-label={`Excluir tarefa ${t.titulo}`}
              title="Excluir tarefa"
              onClick={() => onDeleteTarefa(t)}
            >
              <Trash2 className="size-3.5" />
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
