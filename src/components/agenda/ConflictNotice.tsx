import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { formatTimeBR } from './utils';
import type { CandidateConflicts, Conflict } from './conflicts';
import type { ExportPerson } from './ics';
export interface ConflictNoticeProps { results: CandidateConflicts[]; team: readonly ExportPerson[]; series: boolean; onSuggest?: () => Promise<void>; loading?: boolean }
export function conflictPeople(people: readonly string[], team: readonly ExportPerson[]): string {
  const names = people.map(e => team.find(p => p.email === e)?.full_name?.trim() || e);
  return names.length > 3 ? `${names.slice(0, 2).join(', ')} e mais ${names.length - 2}` : names.join(' e ');
}
export function conflictTime(c: Conflict['compromisso']): string {
  return `${formatTimeBR(c.data_hora)}–${formatTimeBR(c.data_hora_fim ?? new Date(Date.parse(c.data_hora) + 3600000).toISOString())}`;
}
export function ConflictNotice({ results, team, series, onSuggest, loading }: ConflictNoticeProps) {
  const [expanded, setExpanded] = useState(false);
  const affected = results.filter(r => r.conflitos.length);
  if (!affected.length) return null;
  const entries = affected.flatMap(r => r.conflitos.map(c => ({ ...c, date: r.candidato.data_hora, candidateId: r.candidato.id })));
  return <aside className="border border-warning/50 bg-warning/10 text-foreground rounded-md p-3 space-y-2" aria-live="polite">
    <p className="text-sm font-semibold text-warning">⚠ {series ? `${affected.length} de ${results.length} ocorrências têm conflito` : 'Conflito de horário'}</p>
    {series && <Button type="button" size="sm" variant="ghost" onClick={() => setExpanded(v => !v)}>{expanded ? 'ocultar datas' : 'ver datas'}</Button>}
    {(!series || expanded) && <ul className="text-xs space-y-1 max-h-44 overflow-y-auto">{(series ? entries : entries.slice(0, 3)).map(c => <li key={`${c.candidateId}|${c.compromisso.id}`} title={c.compromisso.titulo}>{series && `${new Date(c.date).toLocaleDateString('pt-BR')} · `}{conflictPeople(c.pessoas, team)} já têm “{c.compromisso.titulo}” · {conflictTime(c.compromisso)}</li>)}</ul>}
    {!series && entries.length > 3 && <p className="text-xs">e mais {entries.length - 3} compromissos</p>}
    {!series && onSuggest && <Button type="button" size="sm" variant="outline" disabled={loading} onClick={() => void onSuggest()}>{loading ? 'Buscando horário…' : 'Sugerir horário livre'}</Button>}
  </aside>;
}
