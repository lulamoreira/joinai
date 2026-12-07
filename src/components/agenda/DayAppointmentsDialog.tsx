import { useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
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
import type { Tarefa } from "./useTarefas";
import { getDataCalendario } from "./holidays";
import { CalendarDateBanner } from "./CalendarDateBanner";
import { MeetingInfo } from "./MeetingInfo";
import { RespostaControl } from "./RespostaControl";
import { usePresencas } from "./usePresencas";

type Props = {
  open: boolean;
  date: Date | null;
  items: Compromisso[];
  currentEmail: string;
  team?: TeamMember[];
  tarefas?: Tarefa[];
  overdueTarefas?: Tarefa[];
  onClose: () => void;
  onAdd: (d: Date) => void;
  onEdit: (c: Compromisso) => void;
  onDelete: (c: Compromisso) => void;
  onAddTarefa?: (d: Date) => void;
  onEditTarefa?: (t: Tarefa) => void;
  onDeleteTarefa?: (t: Tarefa) => void;
  onToggleTarefa?: (t: Tarefa) => void;
};

export function DayAppointmentsDialog({
  open,
  date,
  items,
  currentEmail,
  team = [],
  tarefas = [],
  overdueTarefas = [],
  onClose,
  onAdd,
  onEdit,
  onDelete,
  onAddTarefa,
  onEditTarefa,
  onDeleteTarefa,
  onToggleTarefa,
}: Props) {
  const dayItems = useMemo(() => {
    if (!date) return [];
    const map = groupByDay(items);
    const arr = [...(map.get(ymd(date)) ?? [])];
    arr.sort((a, b) => {
      // dia inteiro primeiro, depois por hora de início
      if (a.dia_inteiro !== b.dia_inteiro) return a.dia_inteiro ? -1 : 1;
      return new Date(a.data_hora).getTime() - new Date(b.data_hora).getTime();
    });
    return arr;
  }, [date, items]);
  const dayIds = useMemo(() => dayItems.map((c) => c.id), [dayItems]);
  const { items: presencas, responder } = usePresencas(open ? dayIds : []);

  if (!date) return null;

  const mdKey = `${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  const birthdays = team.filter(
    (m) =>
      m.exibir_aniversario &&
      m.data_nascimento &&
      m.data_nascimento.slice(5) === mdKey,
  );

  const isToday = ymd(date) === ymd(new Date());
  const tarefasList: Tarefa[] = [
    ...(isToday ? overdueTarefas : []),
    ...tarefas,
  ].sort((a, b) => {
    // sem prazo vai para o fim
    const ax = a.prazo ? new Date(a.prazo).getTime() : Number.POSITIVE_INFINITY;
    const bx = b.prazo ? new Date(b.prazo).getTime() : Number.POSITIVE_INFINITY;
    return ax - bx;
  });

  function nameFor(email: string | null): string {
    if (!email) return "";
    const m = team.find((x) => x.email === email);
    return m?.full_name?.trim() || email;
  }

  const title = `${WEEKDAYS_SHORT[date.getDay()]}, ${String(date.getDate()).padStart(2, "0")} ${MONTHS_SHORT[date.getMonth()]} ${date.getFullYear()}`;

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>📅 Compromissos · {title}</DialogTitle>
        </DialogHeader>
        <CalendarDateBanner data={getDataCalendario(ymd(date))} />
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
              const endMs = c.data_hora_fim
                ? new Date(c.data_hora_fim).getTime()
                : null;
              const ended = endMs !== null && endMs < Date.now();
              return (
                <li
                  key={c.id}
                  className="border border-border rounded-md p-3 bg-card"
                >
                  <div className="text-xs text-muted-foreground">
                    {formatRangeBR(c)}
                  </div>
                  <div className="font-semibold flex items-center gap-1 flex-wrap">
                    {c.recorrencia_grupo && <span title="Recorrente">🔁</span>}
                    <span className={ended ? "line-through text-muted-foreground" : ""}>
                      {capitalizeTitle(c.titulo)}
                    </span>
                    {ended && (
                      <span
                        className="text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                        title="Compromisso encerrado"
                      >
                        ✓ Encerrado
                      </span>
                    )}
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
                  <MeetingInfo compromisso={c} />
                  <RespostaControl
                    compromisso={c}
                    currentEmail={currentEmail}
                    presencas={presencas}
                    team={team}
                    onResponder={(cc, r) => responder(cc.id, currentEmail, r)}
                  />
                  {mine && (
                    <div className="flex gap-2 mt-2">
                      {mine && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => onEdit(c)}
                        >
                          Editar
                        </Button>
                      )}
                      {mine && (
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => onDelete(c)}
                        >
                          Excluir
                        </Button>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {onAddTarefa && (
          <div className="border-t border-border pt-3 mt-2">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                ✅ Tarefas
                {tarefasList.length > 0 && (
                  <span className="ml-1 text-primary">
                    ({tarefasList.length})
                  </span>
                )}
              </h3>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => onAddTarefa(date)}
              >
                <Plus className="w-3.5 h-3.5 mr-1" />
                Nova tarefa
              </Button>
            </div>
            {tarefasList.length === 0 ? (
              <p className="text-xs text-muted-foreground italic">
                Nenhuma tarefa para este dia.
              </p>
            ) : (
              <ul className="space-y-2">
                {tarefasList.map((t) => {
                  const mine = t.criado_por === currentEmail;
                  const canToggle =
                    mine || t.responsavel_email === currentEmail;
                  const overdue =
                    !!t.prazo &&
                    new Date(t.prazo).getTime() < Date.now() &&
                    !t.concluida;
                  return (
                    <li
                      key={t.id}
                      className="flex items-start gap-2 border border-border rounded-md p-2 bg-card"
                    >
                      <Checkbox
                        checked={t.concluida}
                        disabled={!canToggle}
                        onCheckedChange={() => onToggleTarefa?.(t)}
                        className="mt-0.5"
                      />
                      <div className="flex-1 min-w-0">
                        <div
                          className={`text-sm font-medium leading-tight ${
                            t.concluida
                              ? "line-through text-muted-foreground"
                              : ""
                          }`}
                        >
                          {t.titulo}
                        </div>
                        <div className="flex items-center gap-2 mt-0.5 flex-wrap text-[11px] text-muted-foreground">
                          <span
                            className={
                              t.prioridade === "alta"
                                ? "text-red-600 dark:text-red-400 font-medium"
                                : t.prioridade === "media"
                                  ? "text-yellow-700 dark:text-yellow-400"
                                  : "text-emerald-700 dark:text-emerald-400"
                            }
                          >
                            ●{" "}
                            {t.prioridade === "alta"
                              ? "Alta"
                              : t.prioridade === "media"
                                ? "Média"
                                : "Baixa"}
                          </span>
                          {t.responsavel_email && (
                            <span>👤 {nameFor(t.responsavel_email)}</span>
                          )}
                          {overdue && (
                            <span className="text-red-600 dark:text-red-400 font-medium">
                              atrasada
                            </span>
                          )}
                        </div>
                        {t.descricao && (
                          <div className="text-xs text-muted-foreground mt-1 whitespace-pre-wrap">
                            {t.descricao}
                          </div>
                        )}
                      </div>
                      {mine && (
                        <div className="flex flex-col gap-1">
                          <button
                            className="text-muted-foreground hover:text-primary p-1"
                            onClick={() => onEditTarefa?.(t)}
                            title="Editar"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            className="text-muted-foreground hover:text-destructive p-1"
                            onClick={() => onDeleteTarefa?.(t)}
                            title="Excluir"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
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