import type { Compromisso } from "../utils";
import type { Tarefa } from "../useTarefas";
import type { TeamMember } from "@/components/team/useTeamPresence";
import type { usePresencas } from "../usePresencas";
export interface DayActions {
  onAdd: (date: Date, time?: string) => void;
  onEdit: (c: Compromisso) => void;
  onDelete: (c: Compromisso) => void;
  onAddTarefa?: (date: Date) => void;
  onEditTarefa?: (t: Tarefa) => void;
  onDeleteTarefa?: (t: Tarefa) => void;
  onToggleTarefa?: (t: Tarefa) => void | Promise<unknown>;
}
export interface DetailsContext extends DayActions {
  allItems?: Compromisso[];
  currentEmail: string;
  team: TeamMember[];
  presence: ReturnType<typeof usePresencas>;
}
