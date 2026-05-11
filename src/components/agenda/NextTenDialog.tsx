import { useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { formatRangeBR, isUserConcerned, type Compromisso } from "./utils";
import { usePresencas } from "./usePresencas";
import { PresencaControl } from "./PresencaControl";
import { useTeamPresence } from "@/components/team/useTeamPresence";

type Props = {
  open: boolean;
  onClose: () => void;
  items: Compromisso[];
  currentEmail: string;
  onEdit: (c: Compromisso) => void;
  onDelete: (c: Compromisso) => void;
};

export function NextTenDialog({
  open,
  onClose,
  items,
  currentEmail,
  onEdit,
  onDelete,
}: Props) {
  const list = useMemo(() => {
    const now = Date.now();
    return items
      .filter(
        (c) =>
          new Date(c.data_hora).getTime() >= now &&
          isUserConcerned(c, currentEmail),
      )
      .sort((a, b) => a.data_hora.localeCompare(b.data_hora))
      .slice(0, 10);
  }, [items, currentEmail]);
  const ids = useMemo(() => list.map((c) => c.id), [list]);
  const { items: presencas, toggle } = usePresencas(ids);
  const { members } = useTeamPresence();
  const totalAll = members.length;

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>📋 Próximos 10 compromissos</DialogTitle>
        </DialogHeader>
        {list.length === 0 ? (
          <p className="text-sm text-muted-foreground py-6 text-center">
            Nenhum compromisso futuro envolvendo você.
          </p>
        ) : (
          <ul className="space-y-2">
            {list.map((c) => {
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
                    {c.titulo}
                  </div>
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
                  <PresencaControl
                    compromisso={c}
                    currentEmail={currentEmail}
                    presencas={presencas}
                    onToggle={async (cc) => {
                      const cur = presencas.find(
                        (p) =>
                          p.compromisso_id === cc.id &&
                          p.user_email === currentEmail,
                      );
                      await toggle(cc.id, currentEmail, cur);
                    }}
                    totalParticipantes={c.todos ? totalAll : c.participantes.length}
                  />
                </li>
              );
            })}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}