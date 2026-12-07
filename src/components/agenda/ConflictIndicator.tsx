import { useMemo } from 'react';
import { useConflictResponses } from './useConflictResponses';
import type { Compromisso } from './utils';
import type { Presenca } from './usePresencas';
import { declinedMap, findConflicts } from './conflicts';
import { conflictTime } from './ConflictNotice';
export interface ConflictIndicatorProps { item: Compromisso; items: readonly Compromisso[]; email: string; teamEmails: readonly string[]; presencas: readonly Presenca[] }
export function ConflictIndicator(p: ConflictIndicatorProps) {
  const possibleIds = useMemo(() => {
    const possible = findConflicts([p.item], p.items, p.teamEmails, new Map(), { ignoreIds: [p.item.id], onlyEmail: p.email })[0]?.conflitos ?? [];
    return possible.length ? [p.item.id, ...possible.map(c => c.compromisso.id)] : [];
  }, [p.item, p.items, p.teamEmails, p.email]);
  const responses = useConflictResponses(possibleIds, p.email, p.presencas.filter(r => possibleIds.includes(r.compromisso_id)).map(r => `${r.compromisso_id}|${r.user_email}|${r.resposta ?? ''}`).sort().join(','));
  const declines = responses.data ?? declinedMap(p.presencas);
  const conflicts = findConflicts([p.item], p.items, p.teamEmails, declines, { ignoreIds: [p.item.id], onlyEmail: p.email })[0]?.conflitos ?? [];
  if (!conflicts.length) return null;
  const label = conflicts.map(c => `Conflita com “${c.compromisso.titulo}” (${conflictTime(c.compromisso)})`).join('\n');
  return <span className="text-warning ml-1" title={label} aria-label={label}>⚠</span>;
}
