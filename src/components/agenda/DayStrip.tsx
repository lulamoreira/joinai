import { useMemo, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Plus, CheckSquare, ChevronLeft, ChevronRight, List, CalendarDays, CalendarCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  addDays,
  groupByDay,
  startOfDay,
  ymd,
  formatTimeBR,
  WEEKDAYS_SHORT,
  MONTHS_SHORT,
  type Compromisso,
} from "./utils";
import type { TeamMember } from "@/components/team/useTeamPresence";
import type { Tarefa } from "./useTarefas";
import { categoriaData, getDataCalendario } from "./holidays";

/** Days rendered per page; desktop shows the first 7 as a grid, mobile scrolls all. */
const STRIP_DAYS = 14;

type Props = {
  items: Compromisso[];
  team?: TeamMember[];
  tarefasByDay?: Map<string, Tarefa[]>;
  overdueTarefas?: Tarefa[];
  /** Current time (refreshed by the parent so the strip rolls over at midnight). */
  now: Date;
  /** First visible day offset from today, in weeks. */
  weekOffset: number;
  onWeekOffset: (n: number) => void;
  /** Day keys (yyyy-mm-dd) with appointments I have not answered yet. */
  unansweredDays?: Set<string>;
  onAddForDate: (d: Date) => void;
  onSelectDay: (d: Date) => void;
  onNovaData: () => void;
  onProximos: () => void;
  onCalendario: () => void;
  onTarefas?: () => void;
};

function IconBtn({ label, onClick, children, className }: { label: string; onClick: () => void; children: ReactNode; className?: string }) {
  return (
    <Button size="sm" variant="ghost" onClick={onClick} title={label} aria-label={label} className={cn("h-8 px-2", className)}>
      {children}
    </Button>
  );
}

export function DayStrip({
  items,
  team = [],
  tarefasByDay,
  overdueTarefas = [],
  now,
  weekOffset,
  onWeekOffset,
  unansweredDays,
  onAddForDate,
  onSelectDay,
  onNovaData,
  onProximos,
  onCalendario,
  onTarefas,
}: Props) {
  const todayKey = ymd(now);
  const days = useMemo(() => {
    const start = addDays(startOfDay(new Date(`${todayKey}T00:00:00`)), weekOffset * 7);
    return Array.from({ length: STRIP_DAYS }, (_, i) => addDays(start, i));
  }, [todayKey, weekOffset]);
  const grouped = useMemo(() => groupByDay(items), [items]);
  const birthdaysByDay = useMemo(() => {
    const map = new Map<string, TeamMember[]>();
    for (const m of team) {
      if (!m.exibir_aniversario || !m.data_nascimento) continue;
      const [, mo, d] = m.data_nascimento.split("-").map(Number);
      if (!mo || !d) continue;
      const key = `${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const arr = map.get(key) ?? [];
      arr.push(m);
      map.set(key, arr);
    }
    return map;
  }, [team]);

  return (
    <section className="space-y-2">
      <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">📅 Agenda Corporativa</h2>
      <div className="flex items-center justify-between gap-1">
        <Button size="sm" onClick={onNovaData} className="h-8 shrink-0" aria-label="Novo compromisso">
          <Plus className="w-4 h-4 sm:mr-1" />
          <span className="sm:hidden">Novo</span>
          <span className="hidden sm:inline">Novo compromisso</span>
        </Button>
        <div className="flex items-center gap-0.5 min-w-0">
          <Button size="sm" variant="outline" onClick={() => onWeekOffset(0)} title="Hoje" aria-label="Hoje" className="h-8 px-2">
            <CalendarCheck className="w-4 h-4 sm:hidden" />
            <span className="hidden sm:inline">Hoje</span>
          </Button>
          <IconBtn label="7 dias antes" onClick={() => onWeekOffset(weekOffset - 1)}><ChevronLeft className="w-4 h-4" /></IconBtn>
          <IconBtn label="7 dias depois" onClick={() => onWeekOffset(weekOffset + 1)}><ChevronRight className="w-4 h-4" /></IconBtn>
          <div role="group" aria-label="Visualizações" className="flex items-center rounded-md border border-border ml-1">
            <IconBtn label="Lista (Próximos 10)" onClick={onProximos} className="rounded-none rounded-l-md">
              <List className="w-4 h-4" /><span className="hidden md:inline ml-1">Lista</span>
            </IconBtn>
            <IconBtn label="Mês (Calendário)" onClick={onCalendario} className="rounded-none border-x border-border">
              <CalendarDays className="w-4 h-4" /><span className="hidden md:inline ml-1">Mês</span>
            </IconBtn>
            {onTarefas && (
              <IconBtn label="Tarefas" onClick={onTarefas} className="rounded-none rounded-r-md">
                <CheckSquare className="w-4 h-4" /><span className="hidden md:inline ml-1">Tarefas</span>
              </IconBtn>
            )}
          </div>
        </div>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1 snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden -mx-3 px-3 sm:mx-0 sm:px-0 lg:grid lg:grid-cols-7 lg:overflow-visible">
        {days.map((d, idx) => {
          const key = ymd(d);
          const list = grouped.get(key) ?? [];
          const mdKey = `${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
          const birthdays = birthdaysByDay.get(mdKey) ?? [];
          const isToday = key === todayKey;
          const tList = tarefasByDay?.get(key) ?? [];
          const tCount = tList.length + (isToday ? overdueTarefas.length : 0);
          const hasOverdueHere = isToday && overdueTarefas.length > 0;
          const showMonth = d.getDate() === 1 || idx === 0;
          const dow = d.getDay();
          const isWeekend = dow === 0 || dow === 6;
          const dataCalendario = getDataCalendario(key);
          const feriado = dataCalendario?.nome;
          const pending = unansweredDays?.has(key) ?? false;

          return (
            <div
              key={key}
              className={cn(
                "group relative snap-start shrink-0 w-[120px] lg:w-auto min-w-0 rounded-lg border p-2 cursor-pointer transition-colors flex flex-col",
                idx >= 7 && "lg:hidden",
                "bg-card border-border hover:border-primary/40",
                isWeekend && "bg-muted",
                feriado && "bg-holiday text-holiday-foreground border-holiday-border ring-1 ring-holiday-border/50",
                isToday && "border-primary ring-2 ring-primary",
              )}
              onClick={() => onSelectDay(d)}
              title={feriado ?? undefined}
            >
              {pending && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-amber-500" title="Compromisso sem resposta" aria-label="Compromisso sem resposta" />
              )}
              <div className="text-[10px] uppercase text-muted-foreground flex items-center gap-1">
                {isToday ? <span className="font-bold text-primary">Hoje</span> : WEEKDAYS_SHORT[dow]}
                {showMonth ? ` · ${MONTHS_SHORT[d.getMonth()]}` : ""}
              </div>
              <div className={cn("text-2xl font-bold leading-tight", isWeekend && !isToday && "text-muted-foreground", isToday && "text-primary")}>
                {d.getDate()}
                {birthdays.length > 0 && (
                  <span className="text-xs ml-1 align-top" title={birthdays.map((m) => m.full_name?.trim() || m.email).join(", ")}>🎂</span>
                )}
              </div>
              {feriado && (
                <div
                  className="text-[9px] font-semibold leading-tight truncate rounded"
                  title={dataCalendario ? `${categoriaData(dataCalendario)} · ${feriado}${dataCalendario.periodo ? ` · ${dataCalendario.periodo}` : ""}` : undefined}
                >
                  {dataCalendario?.tipo === "facultativo" ? "◌" : "🇧🇷"} {feriado}
                </div>
              )}
              <div className="mt-1 space-y-0.5 min-h-[2rem]">
                {list.slice(0, 2).map((c) => (
                  <div key={c.id} className="text-[11px] leading-tight truncate" title={c.titulo}>
                    {!c.dia_inteiro && <span className="font-semibold tabular-nums mr-1">{formatTimeBR(c.data_hora).replace(/h00$/, "h")}</span>}
                    {c.titulo}
                  </div>
                ))}
                {list.length > 2 && <div className="text-[10px] text-muted-foreground">+{list.length - 2}</div>}
              </div>
              <div className="mt-auto flex items-center justify-between gap-1 pt-1">
                {tCount > 0 ? (
                  <span
                    className={cn("text-[10px]", hasOverdueHere ? "text-destructive font-semibold" : "text-muted-foreground")}
                    title={hasOverdueHere ? `${overdueTarefas.length} atrasada(s)` : `${tCount} tarefa(s)`}
                  >
                    ☑ {tCount}
                  </span>
                ) : <span />}
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); onAddForDate(d); }}
                  className="rounded p-0.5 text-muted-foreground hover:text-primary hover:bg-primary/10 [@media(hover:hover)]:opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                  title="Adicionar compromisso"
                  aria-label="Adicionar compromisso"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
