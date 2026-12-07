import { useMemo, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  groupByDay,
  ymd,
  formatTimeBR,
  type Compromisso,
} from "./utils";
import type { TeamMember } from "@/components/team/useTeamPresence";
import type { Tarefa } from "./useTarefas";
import { cn } from "@/lib/utils";
import { categoriaData, getDataCalendario } from "./holidays";

type Props = {
  open: boolean;
  onClose: () => void;
  items: Compromisso[];
  team?: TeamMember[];
  tarefasByDay?: ReadonlyMap<string, Tarefa[]>;
  onSelectDay: (d: Date) => void;
};

const WEEKDAYS = ["dom.", "seg.", "ter.", "qua.", "qui.", "sex.", "sáb."];
const MONTHS_FULL = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];

function startOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

function buildGrid(monthAnchor: Date): Date[] {
  // 6 weeks x 7 days = 42 cells, starting on Sunday containing the 1st
  const first = startOfMonth(monthAnchor);
  const startWeekday = first.getDay(); // 0 = sun
  const start = new Date(first);
  start.setDate(first.getDate() - startWeekday);
  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return d;
  });
}

export function FolhinhaDialog({
  open,
  onClose,
  items,
  team = [],
  tarefasByDay,
  onSelectDay,
}: Props) {
  const [anchor, setAnchor] = useState<Date>(() => startOfMonth(new Date()));
  const grouped = useMemo(() => groupByDay(items), [items]);
  const cells = useMemo(() => buildGrid(anchor), [anchor]);
  const todayKey = ymd(new Date());

  const birthdaysByMd = useMemo(() => {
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

  function go(deltaMonths: number) {
    setAnchor((a) => new Date(a.getFullYear(), a.getMonth() + deltaMonths, 1));
  }
  function goToday() {
    setAnchor(startOfMonth(new Date()));
  }

  const monthLabel = `${MONTHS_FULL[anchor.getMonth()]} de ${anchor.getFullYear()}`;

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-6xl w-[95vw] max-h-[92vh] flex flex-col p-0 overflow-hidden">
        <DialogHeader className="px-4 pt-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <DialogTitle className="text-2xl font-semibold capitalize">
              📄 {monthLabel}
            </DialogTitle>
            <div className="flex items-center gap-1">
              <Button
                size="icon"
                variant="ghost"
                onClick={() => go(-1)}
                aria-label="Mês anterior"
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <Button size="sm" variant="outline" onClick={goToday}>
                Hoje
              </Button>
              <Button
                size="icon"
                variant="ghost"
                onClick={() => go(1)}
                aria-label="Próximo mês"
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-auto px-2 pb-2">
          {/* Weekday header */}
          <div className="grid grid-cols-7 border-b border-border sticky top-0 bg-background z-10">
            {WEEKDAYS.map((w) => (
              <div
                key={w}
                className="text-center text-xs uppercase tracking-wide text-muted-foreground py-2"
              >
                {w}
              </div>
            ))}
          </div>

          {/* 6-week grid */}
          <div className="grid grid-cols-7 grid-rows-6 border-l border-t border-border">
            {cells.map((d) => {
              const key = ymd(d);
              const isCurMonth = d.getMonth() === anchor.getMonth();
              const isToday = key === todayKey;
              const list = grouped.get(key) ?? [];
              const dayTarefas = tarefasByDay?.get(key) ?? [];
              const mdKey = `${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
              const birthdays = birthdaysByMd.get(mdKey) ?? [];
              const dataCalendario = getDataCalendario(key);
              const feriado = dataCalendario?.nome;
              const categoria = dataCalendario ? categoriaData(dataCalendario) : "";
              const dow = d.getDay();
              const isSunday = dow === 0;

              return (
                <Button
                  key={key + "-" + d.getMonth()}
                  variant="ghost"
                  type="button"
                  aria-label={`${d.toLocaleDateString("pt-BR")}${feriado ? ` · ${categoria}: ${feriado}` : ""}`}
                  onClick={() => onSelectDay(d)}
                  className={cn("relative block h-auto w-full whitespace-normal rounded-none text-left border-r border-b border-border min-h-[110px] p-1.5 transition-colors hover:bg-accent/40", isCurMonth ? "bg-card" : "bg-muted/40", feriado && "bg-holiday border-holiday-border hover:bg-holiday ring-1 ring-inset ring-holiday-border")}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span
                      className={`inline-flex items-center justify-center text-xs font-semibold ${
                        isToday
                          ? "bg-destructive text-destructive-foreground rounded-full w-6 h-6"
                          : isCurMonth
                            ? isSunday
                              ? "text-destructive"
                              : "text-foreground"
                            : "text-muted-foreground"
                      }`}
                    >
                      {d.getDate()}
                    </span>
                    {birthdays.length > 0 && (
                      <span
                        className="text-[11px] leading-none"
                        title={birthdays
                          .map((m) => m.full_name?.trim() || m.email)
                          .join(", ")}
                      >
                        🎂
                      </span>
                    )}
                  </div>

                  <div className="space-y-0.5">
                    {feriado && (
                      <div
                        className="text-[10px] font-semibold leading-tight rounded px-1 py-0.5 bg-holiday text-holiday-foreground break-words"
                        title={`${categoria} · ${feriado}${dataCalendario?.periodo ? ` · ${dataCalendario.periodo}` : ""}`}
                      >
                        {dataCalendario?.tipo === "facultativo" ? "◌" : "🇧🇷"} {feriado}
                        {dataCalendario?.tipo === "facultativo" && <span className="block font-normal">Facultativo previsto{dataCalendario.periodo ? ` · ${dataCalendario.periodo}` : ""}</span>}
                      </div>
                    )}
                    {list.slice(0, 3).map((c) => (
                      <div
                        key={c.id}
                        className="text-[10px] leading-tight rounded px-1 py-0.5 bg-primary/15 text-primary truncate flex items-center gap-1"
                        title={`${c.todos ? "Todos · " : ""}${c.titulo}`}
                      >
                        {!c.dia_inteiro && (
                          <span className="opacity-70 shrink-0">
                            {formatTimeBR(c.data_hora)}
                          </span>
                        )}
                        <span className="truncate">{c.titulo}</span>
                      </div>
                    ))}
                    {list.length > 3 && (
                      <div className="text-[10px] text-muted-foreground px-1">
                        +{list.length - 3} compromissos
                      </div>
                    )}
                    {dayTarefas.slice(0, 2).map((t) => (
                      <div
                        key={t.id}
                        className={`text-[10px] leading-tight rounded px-1 py-0.5 bg-accent text-accent-foreground truncate flex items-center gap-1 ${
                          t.concluida ? "line-through opacity-60" : ""
                        }`}
                        title={`Tarefa · ${t.titulo}`}
                      >
                        <span className="shrink-0" aria-hidden="true">
                          {t.concluida ? "✓" : "☐"}
                        </span>
                        {t.prazo && (
                          <span className="opacity-70 shrink-0">
                            {formatTimeBR(t.prazo)}
                          </span>
                        )}
                        <span className="truncate">{t.titulo}</span>
                      </div>
                    ))}
                    {dayTarefas.length > 2 && (
                      <div className="text-[10px] text-muted-foreground px-1">
                        +{dayTarefas.length - 2} tarefas
                      </div>
                    )}
                  </div>
                </Button>
              );
            })}
          </div>
        </div>

        <div className="flex justify-end gap-2 px-4 py-3 border-t border-border">
          <Button variant="outline" onClick={onClose}>
            Fechar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}