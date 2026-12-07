import { toast } from 'sonner';
import { generateIcs, icsFilename, type ExportPerson } from './ics';
import type { Compromisso } from './utils';
/** Call only from a click handler; no browser I/O during SSR. */
export function downloadIcs(items: readonly Compromisso[], team: readonly ExportPerson[]): void {
  if (typeof window === 'undefined') return;
  if (!items.length) { toast.info('Nenhum compromisso neste período'); return; }
  const url = URL.createObjectURL(new Blob([generateIcs(items, team)], { type: 'text/calendar;charset=utf-8' }));
  const link = document.createElement('a'); link.href = url; link.download = icsFilename(items);
  document.body.appendChild(link); link.click(); link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast.success('Arquivo .ics baixado. Abra-o para adicionar à sua agenda.');
}
