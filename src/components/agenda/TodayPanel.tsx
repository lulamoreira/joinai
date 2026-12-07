import { useMemo, useState, type ReactNode } from "react";
import { ConflictIndicator } from "./ConflictIndicator";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import type { TeamMember } from "@/components/team/useTeamPresence";
import { MONTHS_SHORT, WEEKDAYS_SHORT, formatTimeBR, type Compromisso } from "./utils";
import type { Tarefa } from "./useTarefas";
import type { Presenca } from "./usePresencas";
import { MeetingInfo } from "./MeetingInfo";
import { canRespond } from "./meeting";
import { categoriaData } from "./holidays";
import {
  itemStatus,
  nextCalendarDate,
  selectBirthdays,
  selectMyTasks,
  selectTodayAppointments,
} from "./todayPanel";

export interface TodayPanelProps {
  now: Date;
  items: Compromisso[];
  currentEmail: string;
  tarefas: Tarefa[];
  team: TeamMember[];
  presencas: Presenca[];
  onOpenDay: (d: Date) => void;
  onNew: () => void;
  onToggleTarefa: (t: Tarefa) => void;
  onAllTarefas: () => void;
}

const RESPOSTA_LABEL = { vou: "Vou", talvez: "Talvez", nao_vou: "Não vou" } as const;
const MOBILE_LIMIT = 3;

function shortDate(d: Date): string {
  return `${WEEKDAYS_SHORT[d.getDay()] ?? ""} ${d.getDate()}`;
}

/** Section with a mobile-only "ver mais" after 3 rows. */
function Section({ title, rows, action }: { title: string; rows: ReactNode[]; action?: ReactNode }) {
  const [expanded, setExpanded] = useState(false);
  if (rows.length === 0) return null;
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <h3 className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{title}</h3>
        {action}
      </div>
      <ul className="space-y-1">
        {rows.map((r, i) => (
          <li key={i} className={cn(!expanded && i >= MOBILE_LIMIT && "hidden lg:block")}>{r}</li>
        ))}
      </ul>
      {rows.length > MOBILE_LIMIT && (
        <button type="button" onClick={() => setExpanded((v) => !v)} className="lg:hidden text-xs text-primary hover:underline">
          {expanded ? "ver menos" : `ver mais (${rows.length - MOBILE_LIMIT})`}
        </button>
      )}
    </div>
  );
}

export function TodayPanel(p: TodayPanelProps) {
  const nowMs = p.now.getTime();
  const dayKey = p.now.toDateString();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const { hoje, proximos } = useMemo(() => selectTodayAppointments(p.items, p.currentEmail, p.now), [p.items, p.currentEmail, dayKey]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const tasks = useMemo(() => selectMyTasks(p.tarefas, p.currentEmail, p.now), [p.tarefas, p.currentEmail, dayKey]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const birthdays = useMemo(() => selectBirthdays(p.team, p.now), [p.team, dayKey]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const feriado = useMemo(() => nextCalendarDate(p.now), [dayKey]);

  function badge(c: Compromisso) {
    const r = p.presencas.find((x) => x.compromisso_id === c.id && x.user_email === p.currentEmail)?.resposta;
    if (r) return <span className="text-[10px] px-1.5 py-0.5 rounded-full border border-border bg-muted text-foreground">{RESPOSTA_LABEL[r]}</span>;
    if (!canRespond(c, nowMs)) return null;
    return <span className="text-[10px] px-1.5 py-0.5 rounded-full border border-primary text-primary">Responder</span>;
  }

  function row(c: Compromisso, label: string) {
    const status = itemStatus(c, nowMs);
    return (
      <div
        role="button"
        tabIndex={0}
        onClick={() => p.onOpenDay(new Date(c.data_hora))}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); p.onOpenDay(new Date(c.data_hora)); } }}
        className={cn(
          "grid grid-cols-[3.75rem_minmax(0,1fr)_auto] items-start gap-2 rounded-md px-2 py-1.5 hover:bg-accent/60 cursor-pointer border-l-2 border-transparent focus-visible:outline-2 focus-visible:outline-ring",
          status === "ended" && "opacity-50",
          status === "ongoing" && "border-primary bg-primary/5",
        )}
      >
        <span className="text-xs tabular-nums text-muted-foreground pt-0.5">{label}<ConflictIndicator item={c} items={p.items} email={p.currentEmail} teamEmails={p.team.map(m => m.email)} presencas={p.presencas} /></span>
        <div className="min-w-0">
          <div className="text-sm font-semibold truncate">
            {status === "ongoing" && <span className="text-[10px] font-bold uppercase text-primary mr-1">Agora</span>}
            {c.titulo}
          </div>
          {c.local && <div className="text-xs text-muted-foreground truncate">📍 {c.local}</div>}
        </div>
        <div className="flex flex-col items-end gap-1 shrink-0">
          {c.link_reuniao && <MeetingInfo compromisso={{ ...c, local: null }} />}
          {badge(c)}
        </div>
      </div>
    );
  }

  const hojeRows = hoje.map((c) => row(c, c.dia_inteiro ? "Dia todo" : formatTimeBR(c.data_hora)));
  const proxRows = proximos.map((c) => {
    const d = new Date(c.data_hora);
    return row(c, c.dia_inteiro ? shortDate(d) : `${shortDate(d)} · ${formatTimeBR(c.data_hora)}`);
  });
  const taskRows = tasks.map(({ tarefa, atrasoDias }) => (
    <label className="flex items-center gap-2 px-2 py-1 rounded-md hover:bg-accent/60 cursor-pointer">
      <Checkbox checked={tarefa.concluida} onCheckedChange={() => p.onToggleTarefa(tarefa)} aria-label={`Concluir ${tarefa.titulo}`} />
      <span className="min-w-0 flex-1 truncate text-sm">{tarefa.titulo}</span>
      {atrasoDias > 0 && (
        <span className="text-[10px] text-destructive font-semibold shrink-0">
          atrasada há {atrasoDias} {atrasoDias === 1 ? "dia" : "dias"}
        </span>
      )}
    </label>
  ));
  const extraRows: ReactNode[] = birthdays.map((b) => (
    <div className="text-sm px-2 truncate">
      🎂 {b.member.full_name?.trim() || "Aniversariante"} · {b.diasAte === 0 ? "hoje" : shortDate(b.date)}
    </div>
  ));
  if (feriado) {
    const [, m, d] = feriado.data.split("-").map(Number);
    extraRows.push(
      <div className="text-sm px-2 truncate" title={categoriaData(feriado)}>
        {feriado.tipo === "feriado" ? "🇧🇷" : "◌"} {feriado.nome} · {d} {MONTHS_SHORT[(m ?? 1) - 1]}
      </div>,
    );
  }

  const empty = hoje.length === 0;
  const title = `Hoje · ${(WEEKDAYS_SHORT[p.now.getDay()] ?? "").toLowerCase()}, ${p.now.getDate()} ${MONTHS_SHORT[p.now.getMonth()]}`;

  return (
    <section aria-label="Painel de hoje" className="bg-card border border-border rounded-xl p-3 shadow-sm space-y-3">
      <h2 className="text-sm font-bold">{title}</h2>
      {empty ? (
        <div className="flex items-center justify-between gap-2 rounded-md bg-muted px-3 py-2">
          <span className="text-sm">Nada marcado para hoje 🎉</span>
          <Button size="sm" onClick={p.onNew}><Plus className="w-3.5 h-3.5 mr-1" />Novo compromisso</Button>
        </div>
      ) : (
        <Section title="Compromissos" rows={hojeRows} />
      )}
      <Section title="Próximos" rows={proxRows} />
      <Section
        title="Tarefas"
        rows={taskRows}
        action={<button type="button" onClick={p.onAllTarefas} className="text-xs text-primary hover:underline">Ver todas</button>}
      />
      <Section title="Aniversários e feriados" rows={extraRows} />
    </section>
  );
}
