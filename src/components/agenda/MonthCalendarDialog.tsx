import { useMemo, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import {
  groupByDay,
  ymd,
  formatRangeBR,
  type Compromisso,
} from "./utils";

type Props = {
  open: boolean;
  onClose: () => void;
  items: Compromisso[];
  currentEmail: string;
  onEdit: (c: Compromisso) => void;
  onDelete: (c: Compromisso) => void;
};

export function MonthCalendarDialog({
  open,
  onClose,
  items,
  currentEmail,
  onEdit,
  onDelete,
}: Props) {
  const [selected, setSelected] = useState<Date | undefined>(new Date());
  const grouped = useMemo(() => groupByDay(items), [items]);
  const withItems = useMemo(
    () =>
      Array.from(grouped.keys()).map((k) => {
        const [y, m, d] = k.split("-").map(Number);
        return new Date(y, m - 1, d);
      }),
    [grouped],
  );

  const selectedKey = selected ? ymd(selected) : "";
  const dayList = grouped.get(selectedKey) ?? [];

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>🗓️ Calendário</DialogTitle>
        </DialogHeader>
        <div className="grid md:grid-cols-2 gap-4">
          <div className="flex justify-center">
            <Calendar
              mode="single"
              selected={selected}
              onSelect={setSelected}
              modifiers={{ comp: withItems }}
              modifiersClassNames={{
                comp: "relative font-bold text-primary after:content-[''] after:absolute after:bottom-1 after:left-1/2 after:-translate-x-1/2 after:w-1 after:h-1 after:rounded-full after:bg-primary",
              }}
              className="p-3 pointer-events-auto"
            />
          </div>
          <div className="space-y-2">
            <div className="text-sm font-semibold">
              {selected
                ? selected.toLocaleDateString("pt-BR", {
                    weekday: "long",
                    day: "2-digit",
                    month: "long",
                    year: "numeric",
                  })
                : "Selecione um dia"}
            </div>
            {dayList.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Sem compromissos neste dia.
              </p>
            ) : (
              <ul className="space-y-2 max-h-[60vh] overflow-y-auto">
                {dayList.map((c) => {
                  const mine = c.criado_por === currentEmail;
                  return (
                    <li
                      key={c.id}
                      className="border border-border rounded-md p-2 bg-card"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="text-xs text-muted-foreground">
                            {formatRangeBR(c)}
                          </div>
                          <div className="font-semibold text-sm flex items-center gap-1">
                            {c.recorrencia_grupo && <span title="Recorrente">🔁</span>}
                            {c.titulo}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {c.todos
                              ? "Todos"
                              : c.participantes.length
                                ? c.participantes.join(", ")
                                : "—"}
                          </div>
                        </div>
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
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}