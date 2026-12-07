import { ChevronLeft, ChevronRight, X, Plus, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DialogTitle } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import type { CalendarVision } from "./calendarModel";
export interface CalendarToolbarProps {
  title: string;
  vision: CalendarVision;
  mine: boolean;
  tasks: boolean;
  onVision: (v: CalendarVision) => void;
  onMine: (v: boolean) => void;
  onTasks: (v: boolean) => void;
  onNavigate: (n: number) => void;
  onToday: () => void;
  onNew: () => void;
  onClose: () => void;
  onExport: () => void;
}
export function CalendarToolbar(p: CalendarToolbarProps) {
  const filters = (
    <div className="flex gap-3 items-center">
      <label className="flex gap-2 items-center text-xs whitespace-nowrap">
        <Switch aria-label="Só os meus" checked={p.mine} onCheckedChange={p.onMine} />
        Só os meus
      </label>
      <label className="flex gap-2 items-center text-xs">
        <Switch aria-label="Tarefas" checked={p.tasks} onCheckedChange={p.onTasks} />
        Tarefas
      </label>
    </div>
  );
  return (
    <header className="calendar-toolbar border-b border-border p-2 md:p-3 gap-2">
      <DialogTitle className="calendar-heading text-base md:text-lg min-w-0 truncate">
        {p.title}
      </DialogTitle>
      <div className="calendar-navigation flex items-center gap-0.5">
        <Button
          size="icon"
          variant="ghost"
          aria-label="Período anterior"
          title="Período anterior"
          onClick={() => p.onNavigate(-1)}
        >
          <ChevronLeft className="size-4" />
        </Button>
        <Button
          size="icon"
          variant="ghost"
          aria-label="Próximo período"
          title="Próximo período"
          onClick={() => p.onNavigate(1)}
        >
          <ChevronRight className="size-4" />
        </Button>
        <Button size="sm" variant="outline" className="hidden md:inline-flex" onClick={p.onToday}>
          Hoje
        </Button>
      </div>
      <div
        className="calendar-visions inline-flex border border-border rounded-md p-0.5 gap-0.5"
        role="group"
        aria-label="Visão do calendário"
      >
        {(
          [
            ["mes", "Mês"],
            ["semana", "Semana"],
            ["lista", "Lista"],
          ] as const
        ).map(([v, label]) => (
          <Button
            key={v}
            size="sm"
            variant={v === p.vision ? "default" : "ghost"}
            aria-pressed={v === p.vision}
            className="h-7 px-2 md:px-3"
            onClick={() => p.onVision(v)}
          >
            {label}
          </Button>
        ))}
      </div>
      <div className="calendar-filters hidden xl:flex">{filters}</div>
      <div className="calendar-filter-menu">
        <Popover>
          <PopoverTrigger asChild>
            <Button size="sm" variant="outline" aria-label="Filtros" className="px-2">
              <SlidersHorizontal className="size-3.5" />
              <span className="hidden sm:inline">Filtros</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto space-y-3">
            <div className="xl:hidden">{filters}</div>
            <Button size="sm" variant="ghost" onClick={p.onExport}>Exportar período (.ics)</Button>
            <Button variant="outline" size="sm" className="md:hidden" onClick={p.onToday}>
              Hoje
            </Button>
          </PopoverContent>
        </Popover>
      </div>
      <Button
        className="calendar-new px-2 md:px-3"
        size="sm"
        onClick={p.onNew}
        aria-label="Novo compromisso"
      >
        <Plus className="size-4" />
        <span className="hidden md:inline">Novo</span>
      </Button>
      <Button
        className="calendar-close shrink-0"
        size="icon"
        variant="ghost"
        onClick={p.onClose}
        aria-label="Fechar calendário"
        title="Fechar calendário"
      >
        <X className="size-5" />
      </Button>
    </header>
  );
}
