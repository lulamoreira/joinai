import { useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import {
  capitalizeTitle,
  formatRangeBR,
  groupByDay,
  ymd,
  WEEKDAYS_SHORT,
  MONTHS_SHORT,
  type Compromisso,
} from "./utils";
import type { TeamMember } from "@/components/team/useTeamPresence";

type Props = {
  open: boolean;
  date: Date | null;
  items: Compromisso[];
  currentEmail: string;
  team?: TeamMember[];
  onClose: () => void;
  onAdd: (d: Date) => void;
  onEdit: (c: Compromisso) => void;
  onDelete: (c: Compromisso) => void;
};

export function DayAppointmentsDialog({
  open,
  date,
  items,
  currentEmail,
  team = [],
  onClose,
  onAdd,
  onEdit,
  onDelete,
}: Props) {
  const dayItems = useMemo(() => {
    if (!date) return [];
    const map = groupByDay(items);
    return map.get(ymd(date)) ?? [];
  }, [date, items]);

  if (!date) return null;

  const mdKey = `${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  const birthdays = team.filter(
    (m) =>
      m.exibir_aniversario &&
      m.data_nascimento &&
      m.data_nascimento.slice(5) === mdKey,
  );

  const title = `${WEEKDAYS_SHORT[date.getDay()]}, ${String(date.getDate()).padStart(2, "0")} ${MONTHS_SHORT[date.getMonth()]} ${date.getFullYear()}`;

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>📅 Compromissos · {title}</DialogTitle>
        </DialogHeader>
        {birthdays.length > 0 && (
          <div className="border border-primary/40 bg-primary/5 rounded-md p-2 text-sm">
            🎂 Aniversário:{" "}
            {birthdays.map((m) => m.full_name?.trim() || m.email).join(", ")}
          </div>
        )}
        {dayItems.length === 0 ? (
          <p className="text-sm text-muted-foreground py-6 text-center">
            Nenhum compromisso neste dia.
          </p>
        ) : (
          <ul className="space-y-2">
            {dayItems.map((c) => {
              const mine = c.criado_por === currentEmail;
              return (
                <li
                  key={c.id}
                  className="border border-border rounded-md p-3 bg-card"
                >
                  <div className="text-xs text-muted-foreground">
                    {formatRangeBR(c)}
                  </div>
                  <div className="font-semibold flex items-center gap-1">
                    {c.recorrencia_grupo && <span title="Recorrente">🔁</span>}
                    {capitalizeTitle(c.titulo)}
                  </div>
                  {c.descricao && (
                    <div className="text-xs text-muted-foreground mt-1 whitespace-pre-wrap">
                      {c.descricao}
                    </div>
                  )}
                  <div className="text-xs text-muted-foreground mt-1">
                    {c.todos
                      ? "Todos"
                      : c.participantes.length > 0
                        ? c.participantes.join(", ")
                        : "—"}
                  </div>
                  {mine && (
                    <div className="flex gap-2 mt-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onEdit(c)}
                      >
                        Editar
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => onDelete(c)}
                      >
                        Excluir
                      </Button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Fechar
          </Button>
          <Button onClick={() => onAdd(date)}>
            <Plus className="w-4 h-4 mr-1" />
            Novo compromisso
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}