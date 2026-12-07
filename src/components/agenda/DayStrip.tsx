import { useRef, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Plus, CheckSquare } from "lucide-react";
import {
  generate15Days,
  groupByDay,
  ymd,
  WEEKDAYS_SHORT,
  MONTHS_SHORT,
  type Compromisso,
} from "./utils";
import type { TeamMember } from "@/components/team/useTeamPresence";
import type { Tarefa } from "./useTarefas";
import { categoriaData, getDataCalendario } from "./holidays";

type Props = {
  items: Compromisso[];
  team?: TeamMember[];
  tarefasByDay?: Map<string, Tarefa[]>;
  overdueTarefas?: Tarefa[];
  onAddForDate: (d: Date) => void;
  onSelectDay: (d: Date) => void;
  onHoje: () => void;
  onNovaData: () => void;
  onProximos: () => void;
  onCalendario: () => void;
  onTarefas?: () => void;
};

export function DayStrip({
  items,
  team = [],
  tarefasByDay,
  overdueTarefas = [],
  onAddForDate,
  onSelectDay,
  onHoje,
  onNovaData,
  onProximos,
  onCalendario,
  onTarefas,
}: Props) {
  const days = useMemo(() => generate15Days(), []);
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
  const scrollRef = useRef<HTMLDivElement>(null);
  const todayKey = ymd(new Date());

  function handleHoje() {
    scrollRef.current?.scrollTo({ left: 0, behavior: "smooth" });
    onHoje();
  }

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
          📅 Agenda Corporativa
        </h2>
        <div className="flex items-center gap-2 flex-wrap">
          <Button size="sm" variant="outline" onClick={handleHoje}>
            HOJE
          </Button>
          <Button size="sm" variant="outline" onClick={onNovaData}>
            📅 Nova data
          </Button>
          <Button size="sm" variant="outline" onClick={onProximos}>
            📋 Próximos 10
          </Button>
          <Button size="sm" variant="outline" onClick={onCalendario}>
            🗓️ Calendário
          </Button>
          {onTarefas && (
            <Button size="sm" variant="outline" onClick={onTarefas}>
              <CheckSquare className="w-3.5 h-3.5 mr-1" />
              Tarefas
            </Button>
          )}
        </div>
      </div>
      <div
        ref={scrollRef}
        className="flex gap-2 overflow-x-auto pb-2 snap-x snap-mandatory [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden -mx-3 px-3 sm:mx-0 sm:px-0"
      >
        {days.map((d) => {
          const key = ymd(d);
          const list = grouped.get(key) ?? [];
          const mdKey = `${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
          const birthdays = birthdaysByDay.get(mdKey) ?? [];
          const isToday = key === todayKey;
          const tList = tarefasByDay?.get(key) ?? [];
          const tCount = tList.length + (isToday ? overdueTarefas.length : 0);
          const hasOverdueHere = isToday && overdueTarefas.length > 0;
          const showMonth = d.getDate() === 1 || d === days[0];
          const dow = d.getDay();
          const isWeekend = dow === 0 || dow === 6;
          const hasItems = list.length > 0;
          const dataCalendario = getDataCalendario(key);
          const feriado = dataCalendario?.nome;

          const base =
            "snap-start shrink-0 w-[88px] rounded-lg border p-2 cursor-pointer transition-colors";
          let stateClasses = "bg-card border-border hover:border-primary/40";
          if (isToday) {
            stateClasses =
              "bg-green-200 dark:bg-green-800 border-primary ring-2 ring-primary/40";
          } else if (isWeekend) {
            stateClasses =
              "bg-primary text-primary-foreground border-primary hover:brightness-110";
          } else if (feriado) {
            stateClasses =
              "bg-muted border-border hover:border-primary/40";
          } else if (hasItems) {
            stateClasses =
              "bg-primary/15 border-primary/60 hover:border-primary";
          }
          if (feriado && !isToday) {
            stateClasses = "bg-holiday text-holiday-foreground border-holiday-border hover:border-holiday-border ring-1 ring-holiday-border/50";
          }

          return (
            <div
              key={key}
              className={`${base} ${stateClasses}`}
              onClick={() => onSelectDay(d)}
              title={feriado ?? undefined}
            >
              <div
                className={`text-[10px] uppercase ${
                  isWeekend && !isToday && !feriado
                    ? "text-primary-foreground/85 font-semibold"
                    : "text-muted-foreground"
                }`}
              >
                {WEEKDAYS_SHORT[d.getDay()]}
                {showMonth ? ` · ${MONTHS_SHORT[d.getMonth()]}` : ""}
              </div>
              <div
                className={`font-bold leading-tight ${
                  isToday
                    ? "text-3xl"
                    : "text-2xl"
                } ${
                  isWeekend && !isToday && !feriado
                    ? "text-primary-foreground"
                    : hasItems && !isToday
                      ? "text-primary"
                      : ""
                }`}
              >
                {d.getDate()}
              </div>
              {feriado && (
                <div
                  className="text-[9px] font-semibold leading-tight break-words rounded bg-holiday text-holiday-foreground"
                  title={dataCalendario ? `${categoriaData(dataCalendario)} · ${feriado}${dataCalendario.periodo ? ` · ${dataCalendario.periodo}` : ""}` : undefined}
                >
                  {dataCalendario?.tipo === "facultativo" ? "◌" : "🇧🇷"} {feriado}
                  {dataCalendario?.tipo === "facultativo" && <span className="block font-normal">Facultativo previsto{dataCalendario.periodo ? ` · ${dataCalendario.periodo}` : ""}</span>}
                </div>
              )}
              <div className="flex items-center gap-1 h-3 mt-1">
                {list.slice(0, 3).map((c) => (
                  <span
                    key={c.id}
                    className="w-1.5 h-1.5 rounded-full bg-primary"
                  />
                ))}
                {list.length > 3 && (
                  <span className="text-[10px] text-muted-foreground ml-0.5">
                    +{list.length - 3}
                  </span>
                )}
                {birthdays.length > 0 && (
                  <span
                    className="text-[11px] leading-none ml-auto"
                    title={birthdays
                      .map((m) => m.full_name?.trim() || m.email)
                      .join(", ")}
                  >
                    🎂
                  </span>
                )}
              </div>
              {tCount > 0 && (
                <div
                  className={`text-[10px] leading-tight mt-0.5 flex items-center gap-0.5 ${
                    hasOverdueHere
                      ? "text-red-600 dark:text-red-400 font-semibold"
                      : isWeekend && !isToday && !feriado
                        ? "text-primary-foreground/85"
                        : "text-primary"
                  }`}
                  title={
                    hasOverdueHere
                      ? `${overdueTarefas.length} atrasada(s)`
                      : `${tCount} tarefa(s)`
                  }
                >
                  ✓ {tCount}
                </div>
              )}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onAddForDate(d);
                }}
                className={`mt-1 w-full flex items-center justify-center rounded text-xs py-0.5 ${
                  isWeekend && !isToday && !feriado
                    ? "text-primary-foreground/85 hover:bg-primary-foreground/15"
                    : "text-muted-foreground hover:text-primary hover:bg-primary/10"
                }`}
                title="Adicionar compromisso"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}