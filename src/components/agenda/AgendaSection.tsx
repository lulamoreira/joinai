import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { TodayPanel } from "./TodayPanel";
import { useNow } from "./useNow";
import { usePresencas } from "./usePresencas";
import { canRespond, isInvolved } from "./meeting";
import { addDays, groupByDay, startOfDay, ymd } from "./utils";
import { DayStrip } from "./DayStrip";
import { AppointmentDialog, type AppointmentSavePayload, type SerieModo } from "./AppointmentDialog";
import { NextTenDialog } from "./NextTenDialog";
import { MonthCalendarDialog } from "./MonthCalendarDialog";
import { FolhinhaDialog } from "./FolhinhaDialog";
import { DayAppointmentsDialog } from "./DayAppointmentsDialog";
import { TarefaDialog } from "./TarefaDialog";
import { AllTarefasDialog } from "./AllTarefasDialog";
import { useAgenda } from "./useAgenda";
import { useCalendarMode } from "./useCalendarMode";
import { useTarefas, groupTarefasByDay, type Tarefa } from "./useTarefas";
import type { Compromisso } from "./utils";
import { useTeamPresence } from "@/components/team/useTeamPresence";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

type AgendaSectionProps = {
  /** DOM node where the read-only "Hoje" panel is portaled (layout decides placement). */
  todayContainer?: HTMLElement | null;
};

export function AgendaSection({ todayContainer }: AgendaSectionProps = {}) {
  const {
    items,
    currentEmail,
    createCompromisso,
    updateCompromisso,
    deleteCompromisso,
    deleteSeries,
    updateSerie,
  } = useAgenda();
  const { members } = useTeamPresence();
  const { mode: calendarMode } = useCalendarMode();
  const {
    items: tarefas,
    createTarefa,
    updateTarefa,
    toggleConcluida,
    deleteTarefa,
  } = useTarefas();

  const { byDay: tarefasByDay, overdue: overdueTarefas } = useMemo(
    () => groupTarefasByDay(tarefas),
    [tarefas],
  );

  const now = useNow();
  const [weekOffset, setWeekOffset] = useState(0);
  const todayKey = ymd(now);

  // One presence query for my involved appointments from today through the visible strip.
  const respondable = useMemo(() => {
    const today = startOfDay(new Date(`${todayKey}T00:00:00`));
    const end = addDays(today, Math.max(30, weekOffset * 7 + 14)).getTime();
    return items.filter((c) => {
      if (!isInvolved(c, currentEmail)) return false;
      const t = new Date(c.data_hora).getTime();
      const fim = c.data_hora_fim ? new Date(c.data_hora_fim).getTime() : t;
      return fim >= today.getTime() && t < end;
    });
  }, [items, currentEmail, todayKey, weekOffset]);
  const respondableIds = useMemo(() => respondable.map((c) => c.id), [respondable]);
  const { items: presencas, loaded: presencasLoaded } = usePresencas(respondableIds);
  const unansweredDays = useMemo(() => {
    const set = new Set<string>();
    if (!presencasLoaded) return set;
    const nowMs = Date.now();
    const pend = respondable.filter(
      (c) =>
        canRespond(c, nowMs) &&
        !presencas.some((p) => p.compromisso_id === c.id && p.user_email === currentEmail && p.resposta),
    );
    for (const key of groupByDay(pend).keys()) set.add(key);
    return set;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [respondable, presencas, presencasLoaded, currentEmail, now]);

  const [appointmentOpen, setAppointmentOpen] = useState(false);
  const [initialDate, setInitialDate] = useState<Date | null>(null);
  const [editing, setEditing] = useState<Compromisso | null>(null);
  const [serieModo, setSerieModo] = useState<SerieModo | undefined>(undefined);
  const [serieAsk, setSerieAsk] = useState<Compromisso | null>(null);
  const [nextOpen, setNextOpen] = useState(false);
  const [calOpen, setCalOpen] = useState(false);
  const [folhinhaOpen, setFolhinhaOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Compromisso | null>(null);
  const [dayOpen, setDayOpen] = useState(false);
  const [daySelected, setDaySelected] = useState<Date | null>(null);
  const [tarefaOpen, setTarefaOpen] = useState(false);
  const [editingTarefa, setEditingTarefa] = useState<Tarefa | null>(null);
  const [tarefaInitialDate, setTarefaInitialDate] = useState<Date | null>(null);
  const [allTarefasOpen, setAllTarefasOpen] = useState(false);
  const [deleteTarefaTarget, setDeleteTarefaTarget] = useState<Tarefa | null>(
    null,
  );

  function openCreate(date: Date | null) {
    setEditing(null);
    setInitialDate(date);
    setAppointmentOpen(true);
  }

  function openEdit(c: Compromisso) {
    if (c.recorrencia_grupo) {
      // Ask the scope first; closes other dialogs via startEdit afterwards.
      setNextOpen(false);
      setCalOpen(false);
      setFolhinhaOpen(false);
      setDayOpen(false);
      setSerieAsk(c);
      return;
    }
    startEdit(c, undefined);
  }

  function startEdit(c: Compromisso, modo: SerieModo | undefined) {
    setSerieModo(modo);
    setEditing(c);
    setInitialDate(null);
    setAppointmentOpen(true);
    setNextOpen(false);
    setCalOpen(false);
    setFolhinhaOpen(false);
    setDayOpen(false);
  }

  const serieCount = useMemo(() => {
    if (!editing?.recorrencia_grupo || !serieModo || serieModo === "este") return 0;
    return items.filter(
      (i) =>
        i.recorrencia_grupo === editing.recorrencia_grupo &&
        (serieModo === "todos" ||
          new Date(i.data_hora).getTime() >= new Date(editing.data_hora).getTime()),
    ).length;
  }, [items, editing, serieModo]);

  function openDay(d: Date) {
    setDaySelected(d);
    setDayOpen(true);
  }

  // Reminder notifications ask to open the appointment's day.
  useEffect(() => {
    const onOpen = (e: Event) => {
      const iso = (e as CustomEvent<{ data_hora?: string }>).detail?.data_hora;
      if (!iso) return;
      openDay(new Date(iso));
    };
    window.addEventListener("hub:agenda-open-day", onOpen);
    return () => window.removeEventListener("hub:agenda-open-day", onOpen);
  }, []);

  function openCreateTarefa(d: Date | null) {
    setEditingTarefa(null);
    setTarefaInitialDate(d);
    setTarefaOpen(true);
  }
  function openEditTarefa(t: Tarefa) {
    setEditingTarefa(t);
    setTarefaInitialDate(null);
    setTarefaOpen(true);
  }

  function handleDelete(c: Compromisso) {
    setDeleteTarget(c);
  }

  async function handleSave(payload: AppointmentSavePayload) {
    if (editing && editing.recorrencia_grupo && (serieModo === "proximos" || serieModo === "todos")) {
      return await updateSerie({
        grupo: editing.recorrencia_grupo,
        aPartir: serieModo === "proximos" ? editing.data_hora : null,
        titulo: payload.titulo,
        descricao: payload.descricao,
        participantes: payload.participantes,
        todos: payload.todos,
        diaInteiro: payload.dia_inteiro,
        horaInicio: payload.hora_inicio,
        horaFim: payload.hora_fim,
        local: payload.local,
        linkReuniao: payload.link_reuniao,
        lembreteMinutos: payload.lembrete_minutos,
      });
    }
    if (editing) {
      const occ = payload.occurrences[0];
      return await updateCompromisso(editing.id, {
        titulo: payload.titulo,
        descricao: payload.descricao,
        participantes: payload.participantes,
        todos: payload.todos,
        dia_inteiro: payload.dia_inteiro,
        data_hora: occ.data_hora,
        data_hora_fim: occ.data_hora_fim,
        local: payload.local,
        link_reuniao: payload.link_reuniao,
        lembrete_minutos: payload.lembrete_minutos,
      });
    }
    const rows = payload.occurrences.map((o) => ({
      titulo: payload.titulo,
      descricao: payload.descricao,
      participantes: payload.participantes,
      todos: payload.todos,
      dia_inteiro: payload.dia_inteiro,
      data_hora: o.data_hora,
      data_hora_fim: o.data_hora_fim,
      recorrencia: payload.recorrencia,
      recorrencia_grupo: payload.recorrencia_grupo,
      local: payload.local,
      link_reuniao: payload.link_reuniao,
      lembrete_minutos: payload.lembrete_minutos,
    }));
    return await createCompromisso(rows);
  }

  return (
    <section className="bg-card border border-border rounded-xl p-3 sm:p-4 shadow-sm">
      <DayStrip
        items={items}
        team={members}
        tarefasByDay={tarefasByDay}
        overdueTarefas={overdueTarefas}
        now={now}
        weekOffset={weekOffset}
        onWeekOffset={setWeekOffset}
        unansweredDays={unansweredDays}
        onAddForDate={(d) => openCreate(d)}
        onSelectDay={(d) => openDay(d)}
        onNovaData={() => openCreate(null)}
        onProximos={() => setNextOpen(true)}
        onCalendario={() =>
          calendarMode === "folhinha" ? setFolhinhaOpen(true) : setCalOpen(true)
        }
        onTarefas={() => setAllTarefasOpen(true)}
      />
      {todayContainer &&
        createPortal(
          <TodayPanel
            now={now}
            items={items}
            currentEmail={currentEmail}
            tarefas={tarefas}
            team={members}
            presencas={presencas}
            onOpenDay={openDay}
            onNew={() => openCreate(null)}
            onToggleTarefa={(t) => void toggleConcluida(t)}
            onAllTarefas={() => setAllTarefasOpen(true)}
          />,
          todayContainer,
        )}
      <DayAppointmentsDialog
        open={dayOpen}
        date={daySelected}
        items={items}
        currentEmail={currentEmail}
        team={members}
        tarefas={daySelected ? (tarefasByDay.get(
          `${daySelected.getFullYear()}-${String(daySelected.getMonth() + 1).padStart(2, "0")}-${String(daySelected.getDate()).padStart(2, "0")}`,
        ) ?? []) : []}
        overdueTarefas={overdueTarefas}
        onClose={() => setDayOpen(false)}
        onAdd={(d) => {
          setDayOpen(false);
          openCreate(d);
        }}
        onEdit={openEdit}
        onDelete={handleDelete}
        onAddTarefa={(d) => {
          setDayOpen(false);
          openCreateTarefa(d);
        }}
        onEditTarefa={(t) => {
          setDayOpen(false);
          openEditTarefa(t);
        }}
        onDeleteTarefa={(t) => setDeleteTarefaTarget(t)}
        onToggleTarefa={(t) => toggleConcluida(t)}
      />
      <AppointmentDialog
        open={appointmentOpen}
        onClose={() => setAppointmentOpen(false)}
        initialDate={initialDate}
        editing={editing}
        onSave={handleSave}
        serieModo={editing?.recorrencia_grupo ? serieModo : undefined}
        serieCount={serieCount}
      />
      <NextTenDialog
        open={nextOpen}
        onClose={() => setNextOpen(false)}
        items={items}
        currentEmail={currentEmail}
        onEdit={openEdit}
        onDelete={handleDelete}
      />
      <MonthCalendarDialog
        open={calOpen}
        onClose={() => setCalOpen(false)}
        items={items}
        currentEmail={currentEmail}
        team={members}
        tarefasByDay={tarefasByDay}
        onEdit={openEdit}
        onDelete={handleDelete}
        onToggleTarefa={(t) => toggleConcluida(t)}
      />
      <FolhinhaDialog
        open={folhinhaOpen}
        onClose={() => setFolhinhaOpen(false)}
        items={items}
        team={members}
        tarefasByDay={tarefasByDay}
        onSelectDay={(d) => {
          setFolhinhaOpen(false);
          openDay(d);
        }}
      />
      <TarefaDialog
        open={tarefaOpen}
        onClose={() => setTarefaOpen(false)}
        editing={editingTarefa}
        team={members}
        initialDate={tarefaInitialDate}
        onSave={createTarefa}
        onUpdate={updateTarefa}
      />
      <AllTarefasDialog
        open={allTarefasOpen}
        onClose={() => setAllTarefasOpen(false)}
      />
      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(v) => !v && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir compromisso</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget?.recorrencia_grupo
                ? "Este compromisso faz parte de uma série. O que deseja excluir?"
                : `Excluir "${deleteTarget?.titulo}"?`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-wrap gap-2">
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            {deleteTarget?.recorrencia_grupo && (
              <Button
                variant="destructive"
                onClick={async () => {
                  if (deleteTarget?.recorrencia_grupo) {
                    await deleteSeries(deleteTarget.recorrencia_grupo);
                  }
                  setDeleteTarget(null);
                }}
              >
                Excluir toda a série
              </Button>
            )}
            {deleteTarget?.recorrencia_grupo && (
              <Button
                variant="destructive"
                onClick={async () => {
                  if (deleteTarget?.recorrencia_grupo) {
                    await deleteSeries(deleteTarget.recorrencia_grupo, deleteTarget.data_hora);
                  }
                  setDeleteTarget(null);
                }}
              >
                Este e os próximos
              </Button>
            )}
            <AlertDialogAction
              onClick={async () => {
                if (deleteTarget) await deleteCompromisso(deleteTarget.id);
                setDeleteTarget(null);
              }}
            >
              {deleteTarget?.recorrencia_grupo
                ? "Só este"
                : "Excluir"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog
        open={!!serieAsk}
        onOpenChange={(v) => !v && setSerieAsk(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Editar compromisso recorrente</AlertDialogTitle>
            <AlertDialogDescription>
              Este compromisso faz parte de uma série. O que deseja editar?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-wrap gap-2">
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            {(["este", "proximos", "todos"] as const).map((m) => (
              <Button
                key={m}
                variant={m === "este" ? "default" : "outline"}
                onClick={() => {
                  const c = serieAsk;
                  setSerieAsk(null);
                  if (c) startEdit(c, m);
                }}
              >
                {m === "este" ? "Só este" : m === "proximos" ? "Este e os próximos" : "Todos da série"}
              </Button>
            ))}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog
        open={!!deleteTarefaTarget}
        onOpenChange={(v) => !v && setDeleteTarefaTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir tarefa</AlertDialogTitle>
            <AlertDialogDescription>
              Excluir &ldquo;{deleteTarefaTarget?.titulo}&rdquo;?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (deleteTarefaTarget) {
                  await deleteTarefa(deleteTarefaTarget.id);
                }
                setDeleteTarefaTarget(null);
              }}
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}