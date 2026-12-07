import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { googleCalendarLink, outlookCalendarLink, type ExportPerson } from './ics';
import { downloadIcs } from './downloadIcs';
import type { Compromisso } from './utils';
export interface AgendaExportMenuProps { item: Compromisso; items: readonly Compromisso[]; team: readonly ExportPerson[] }
export function AgendaExportMenu({ item, items, team }: AgendaExportMenuProps) {
  const series = items.filter(c => c.recorrencia_grupo === item.recorrencia_grupo && Date.parse(c.data_hora) >= Date.now()).sort((a,b) => a.data_hora.localeCompare(b.data_hora));
  return <DropdownMenu><DropdownMenuTrigger asChild><Button size="sm" variant="ghost" className="h-7 px-1 text-xs">Adicionar à minha agenda</Button></DropdownMenuTrigger>
    <DropdownMenuContent align="start">
      <DropdownMenuItem asChild><a href={googleCalendarLink(item, team)} target="_blank" rel="noopener noreferrer">Google Agenda</a></DropdownMenuItem>
      <DropdownMenuItem asChild><a href={outlookCalendarLink(item, team)} target="_blank" rel="noopener noreferrer">Outlook</a></DropdownMenuItem>
      <DropdownMenuItem onSelect={() => downloadIcs([item], team)}>{item.recorrencia_grupo ? 'Só esta data' : 'Baixar .ics (Apple, outros)'}</DropdownMenuItem>
      {item.recorrencia_grupo && <DropdownMenuItem disabled={!series.length} onSelect={() => downloadIcs(series, team)}>Série inteira ({series.length} datas)</DropdownMenuItem>}
    </DropdownMenuContent></DropdownMenu>;
}
