import { useState } from "react";
import { DayStrip } from "./DayStrip";
import { AppointmentDialog } from "./AppointmentDialog";
import { NextTenDialog } from "./NextTenDialog";
import { MonthCalendarDialog } from "./MonthCalendarDialog";
import { useAgenda } from "./useAgenda";
import type { Compromisso } from "./utils";

export function AgendaSection() {
  const {
    items,
    currentEmail,
    createCompromisso,
    updateCompromisso,
    deleteCompromisso,
  } = useAgenda();

  const [appointmentOpen, setAppointmentOpen] = useState(false);
  const [initialDate, setInitialDate] = useState<Date | null>(null);
  const [editing, setEditing] = useState<Compromisso | null>(null);
  const [nextOpen, setNextOpen] = useState(false);
  const [calOpen, setCalOpen] = useState(false);

  function openCreate(date: Date | null) {
    setEditing(null);
    setInitialDate(date);
    setAppointmentOpen(true);
  }

  function openEdit(c: Compromisso) {
    setEditing(c);
    setInitialDate(null);
    setAppointmentOpen(true);
    setNextOpen(false);
    setCalOpen(false);
  }

  async function handleDelete(c: Compromisso) {
    if (!confirm(`Excluir "${c.titulo}"?`)) return;
    await deleteCompromisso(c.id);
  }

  async function handleSave(input: {
    titulo: string;
    descricao: string | null;
    data_hora: string;
    participantes: string[];
    todos: boolean;
  }) {
    if (editing) {
      return await updateCompromisso(editing.id, input);
    }
    return await createCompromisso(input);
  }

  return (
    <section className="bg-card/50 border border-border rounded-lg p-4">
      <DayStrip
        items={items}
        onAddForDate={(d) => openCreate(d)}
        onSelectDay={(d) => openCreate(d)}
        onHoje={() => {}}
        onNovaData={() => openCreate(null)}
        onProximos={() => setNextOpen(true)}
        onCalendario={() => setCalOpen(true)}
      />
      <AppointmentDialog
        open={appointmentOpen}
        onClose={() => setAppointmentOpen(false)}
        initialDate={initialDate}
        editing={editing}
        onSave={handleSave}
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
        onEdit={openEdit}
        onDelete={handleDelete}
      />
    </section>
  );
}