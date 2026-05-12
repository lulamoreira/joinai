import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, Pencil, Trash2, ChevronDown, ChevronRight } from "lucide-react";
import { TarefaDialog } from "./TarefaDialog";
import { useTarefas, type Tarefa } from "./useTarefas";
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

function formatPrazo(iso: string | null): string {
  if (!iso) return "Sem prazo";
  const d = new Date(iso);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(d);
  target.setHours(0, 0, 0, 0);
  const diff = Math.round(
    (target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
  );
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const mi = String(d.getMinutes()).padStart(2, "0");
  const hasTime = hh !== "00" || mi !== "00";
  const dateStr = `${dd}/${mm}${hasTime ? ` ${hh}h${mi}` : ""}`;
  if (diff === 0) return `Hoje${hasTime ? ` ${hh}h${mi}` : ""}`;
  if (diff === 1) return `Amanhã${hasTime ? ` ${hh}h${mi}` : ""}`;
  if (diff < 0) return `${dateStr} (atrasada)`;
  return dateStr;
}

const PRIO_BADGE: Record<string, string> = {
  alta: "bg-red-500/15 text-red-600 border-red-500/30",
  media: "bg-yellow-500/15 text-yellow-700 dark:text-yellow-400 border-yellow-500/30",
  baixa: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30",
};
const PRIO_LABEL: Record<string, string> = {
  alta: "Alta",
  media: "Média",
  baixa: "Baixa",
};

export function TarefasSection() {
  const {
    items,
    currentEmail,
    createTarefa,
    updateTarefa,
    toggleConcluida,
    deleteTarefa,
  } = useTarefas();
  const { members } = useTeamPresence();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Tarefa | null>(null);
  const [showDone, setShowDone] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Tarefa | null>(null);

  const pending = useMemo(
    () =>
      items
        .filter((t) => !t.concluida)
        .sort((a, b) => {
          const pa = a.prazo ? new Date(a.prazo).getTime() : Infinity;
          const pb = b.prazo ? new Date(b.prazo).getTime() : Infinity;
          if (pa !== pb) return pa - pb;
          const order = { alta: 0, media: 1, baixa: 2 } as const;
          return order[a.prioridade] - order[b.prioridade];
        }),
    [items],
  );
  const done = useMemo(() => items.filter((t) => t.concluida), [items]);

  function nameFor(email: string | null): string {
    if (!email) return "";
    const m = members.find((x) => x.email === email);
    return m?.full_name?.trim() || email;
  }

  function renderItem(t: Tarefa) {
    const mine = t.criado_por === currentEmail;
    const canToggle =
      mine || (t.responsavel_email && t.responsavel_email === currentEmail);
    const overdue =
      !t.concluida && t.prazo && new Date(t.prazo).getTime() < Date.now();
    return (
      <li
        key={t.id}
        className="flex items-start gap-2 border border-border rounded-md p-2 bg-card"
      >
        <Checkbox
          checked={t.concluida}
          disabled={!canToggle}
          onCheckedChange={() => toggleConcluida(t)}
          className="mt-1"
        />
        <div className="flex-1 min-w-0">
          <div
            className={`text-sm font-medium leading-tight ${
              t.concluida ? "line-through text-muted-foreground" : ""
            }`}
          >
            {t.titulo}
          </div>
          <div className="flex items-center gap-2 mt-1 flex-wrap text-[11px]">
            <span
              className={`px-1.5 py-0.5 rounded border ${PRIO_BADGE[t.prioridade]}`}
            >
              {PRIO_LABEL[t.prioridade]}
            </span>
            <span
              className={`text-muted-foreground ${overdue ? "text-red-600 font-medium" : ""}`}
            >
              ⏰ {formatPrazo(t.prazo)}
            </span>
            {t.responsavel_email && (
              <span className="text-muted-foreground">
                👤 {nameFor(t.responsavel_email)}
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
              onClick={() => {
                setEditing(t);
                setOpen(true);
              }}
              title="Editar"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
            <button
              className="text-muted-foreground hover:text-destructive p-1"
              onClick={() => setDeleteTarget(t)}
              title="Excluir"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </li>
    );
  }

  return (
    <section className="mt-4 space-y-3">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
          ✅ Tarefas {pending.length > 0 && (
            <span className="ml-1 text-primary">({pending.length})</span>
          )}
        </h2>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            setEditing(null);
            setOpen(true);
          }}
        >
          <Plus className="w-4 h-4 mr-1" />
          Nova tarefa
        </Button>
      </div>

      {pending.length === 0 ? (
        <p className="text-xs text-muted-foreground italic">
          Nenhuma tarefa pendente. Que tal adicionar uma?
        </p>
      ) : (
        <ul className="space-y-2">{pending.map(renderItem)}</ul>
      )}

      {done.length > 0 && (
        <div>
          <button
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary"
            onClick={() => setShowDone((v) => !v)}
          >
            {showDone ? (
              <ChevronDown className="w-3.5 h-3.5" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5" />
            )}
            Concluídas ({done.length})
          </button>
          {showDone && (
            <ul className="space-y-2 mt-2 opacity-70">{done.map(renderItem)}</ul>
          )}
        </div>
      )}

      <TarefaDialog
        open={open}
        onClose={() => setOpen(false)}
        editing={editing}
        team={members}
        onSave={createTarefa}
        onUpdate={updateTarefa}
      />

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(v) => !v && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir tarefa</AlertDialogTitle>
            <AlertDialogDescription>
              Excluir &ldquo;{deleteTarget?.titulo}&rdquo;?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (deleteTarget) await deleteTarefa(deleteTarget.id);
                setDeleteTarget(null);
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