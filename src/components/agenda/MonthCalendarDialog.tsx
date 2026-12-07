import { useMemo, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  groupByDay,
  ymd,
  formatRangeBR,
  formatTimeBR,
  type Compromisso,
} from "./utils";
import type { TeamMember } from "@/components/team/useTeamPresence";
import { usePresencas } from "./usePresencas";
import { PresencaControl } from "./PresencaControl";
import { RespostaControl } from "./RespostaControl";
import { MeetingInfo } from "./MeetingInfo";
import type { Tarefa } from "./useTarefas";
import { HolidayCalendarDayButton } from "./HolidayCalendarDayButton";
import { getDataCalendario } from "./holidays";
import { CalendarDateBanner } from "./CalendarDateBanner";

type Props = {
  open: boolean;
  onClose: () => void;
  items: Compromisso[];
  currentEmail: string;
  team?: TeamMember[];
  tarefasByDay?: ReadonlyMap<string, Tarefa[]>;
  onEdit: (c: Compromisso) => void;
  onDelete: (c: Compromisso) => void;
  onToggleTarefa?: (t: Tarefa) => void;
};

export function MonthCalendarDialog({
  open,
  onClose,
  items,
  currentEmail,
  team = [],
  tarefasByDay,
  onEdit,
  onDelete,
  onToggleTarefa,
}: Props) {
  const [selected, setSelected] = useState<Date | undefined>(new Date());
  const grouped = useMemo(() => groupByDay(items), [items]);
  const visibleIds = useMemo(
    () => (selected ? (grouped.get(ymd(selected)) ?? []).map((c) => c.id) : []),
    [grouped, selected],
  );
  const { items: presencas, toggle, responder } = usePresencas(visibleIds);
  const totalAll = team.length;
  const withItems = useMemo(
    () =>
      Array.from(grouped.keys()).map((k) => {
        const [y, m, d] = k.split("-").map(Number);
        return new Date(y, m - 1, d);
      }),
    [grouped],
  );
  const withTarefas = useMemo(
    () =>
      Array.from(tarefasByDay?.keys() ?? []).map((k) => {
        const [y, m, d] = k.split("-").map(Number);
        return new Date(y, m - 1, d);
      }),
    [tarefasByDay],
  );

  const selectedKey = selected ? ymd(selected) : "";
  const dayList = grouped.get(selectedKey) ?? [];
  const dayTarefas = tarefasByDay?.get(selectedKey) ?? [];
  const selectedFeriado = selectedKey ? getDataCalendario(selectedKey) : null;
  const selectedMd = selected
    ? `${String(selected.getMonth() + 1).padStart(2, "0")}-${String(selected.getDate()).padStart(2, "0")}`
    : "";
  const selectedBirthdays = team.filter(
    (m) =>
      m.exibir_aniversario &&
      m.data_nascimento &&
      m.data_nascimento.slice(5) === selectedMd,
  );
  const birthdayDates = useMemo(() => {
    if (!selected) return [];
    const year = selected.getFullYear();
    const set = new Set<string>();
    for (const m of team) {
      if (!m.exibir_aniversario || !m.data_nascimento) continue;
      const [, mo, d] = m.data_nascimento.split("-").map(Number);
      if (!mo || !d) continue;
      set.add(`${year}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`);
    }
    return Array.from(set).map((k) => {
      const [y, mo, d] = k.split("-").map(Number);
      return new Date(y, mo - 1, d);
    });
  }, [team, selected]);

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
              components={{ DayButton: HolidayCalendarDayButton }}
              modifiers={{
                comp: withItems,
                tarefa: withTarefas,
                birthday: birthdayDates,
                feriado: (date) => getDataCalendario(ymd(date)) !== null,
              }}
              modifiersClassNames={{
                comp: "relative font-bold text-primary after:content-[''] after:absolute after:bottom-1 after:left-1/2 after:-translate-x-1/2 after:w-1 after:h-1 after:rounded-full after:bg-primary",
                tarefa: "bg-accent/60 text-accent-foreground",
                birthday: "ring-2 ring-amber-400/60",
                feriado: "rounded-md bg-holiday text-holiday-foreground [&_button:not([data-selected-single=true])]:bg-holiday [&_button:not([data-selected-single=true])]:text-holiday-foreground",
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
            {selectedBirthdays.length > 0 && (
              <div className="border border-amber-400/40 bg-amber-50/40 dark:bg-amber-500/10 rounded-md p-2 text-sm">
                🎂{" "}
                {selectedBirthdays
                  .map((m) => m.full_name?.trim() || m.email)
                  .join(", ")}
              </div>
            )}
            <CalendarDateBanner data={selectedFeriado} />
            {dayList.length === 0 && dayTarefas.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Nenhum compromisso ou tarefa neste dia.
              </p>
            ) : dayList.length > 0 ? (
              <ul className="space-y-2 max-h-[40vh] overflow-y-auto">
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
                          <MeetingInfo compromisso={c} />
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
                      <RespostaControl
                        compromisso={c}
                        currentEmail={currentEmail}
                        presencas={presencas}
                        team={team}
                        onResponder={(cc, r) => responder(cc.id, currentEmail, r)}
                      />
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
            ) : null}
            {dayTarefas.length > 0 && (
              <div className="border-t border-border pt-3 mt-2">
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                  ✅ Tarefas ({dayTarefas.length})
                </h3>
                <ul className="space-y-2 max-h-[30vh] overflow-y-auto">
                  {dayTarefas.map((t) => {
                    const canToggle =
                      t.criado_por === currentEmail ||
                      t.responsavel_email === currentEmail;
                    return (
                      <li
                        key={t.id}
                        className="flex items-start gap-2 border border-border rounded-md p-2 bg-card"
                      >
                        <Checkbox
                          checked={t.concluida}
                          disabled={!canToggle || !onToggleTarefa}
                          onCheckedChange={() => onToggleTarefa?.(t)}
                          className="mt-0.5"
                          aria-label={`Marcar tarefa ${t.titulo}`}
                        />
                        <div className="min-w-0">
                          <div
                            className={`font-medium text-sm ${
                              t.concluida
                                ? "line-through text-muted-foreground"
                                : ""
                            }`}
                          >
                            {t.titulo}
                          </div>
                          {t.prazo && (
                            <div className="text-xs text-muted-foreground">
                              Prazo: {formatTimeBR(t.prazo)}
                            </div>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}