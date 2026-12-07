import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { fetchAllRows } from '@/lib/fetchAllRows';
import { declinedMap } from './conflicts';
export async function fetchDeclined(ids: readonly string[]): Promise<Map<string, string[]>> {
  const rows: { compromisso_id: string; user_email: string }[] = [];
  // Bound URL size independently of response pagination.
  for (let i = 0; i < ids.length; i += 200) {
    const chunk = ids.slice(i, i + 200);
    const result = await fetchAllRows((from, to) => supabase.from('compromisso_presencas').select('compromisso_id,user_email', { count: 'exact' }).in('compromisso_id', chunk).eq('resposta', 'nao_vou').order('id').range(from, to));
    if (result.error) throw new Error(result.error.message);
    rows.push(...result.data);
  }
  return declinedMap(rows);
}
export function useConflictResponses(ids: readonly string[], email: string, revision = '') {
  const stableIds = [...new Set(ids)].sort();
  return useQuery({ queryKey: ['agenda-conflict-responses', email, stableIds, revision], queryFn: () => fetchDeclined(stableIds), enabled: !!email && stableIds.length > 0, staleTime: 0 });
}
