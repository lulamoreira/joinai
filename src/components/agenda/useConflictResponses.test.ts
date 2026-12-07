import { describe, it, expect, vi, beforeEach } from 'vitest';
const mock = vi.hoisted(() => ({ range: vi.fn(), from: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => {
  const query = { select: vi.fn(() => query), in: vi.fn(() => query), eq: vi.fn(() => query), order: vi.fn(() => query), range: mock.range };
  mock.from.mockReturnValue(query);
  return { supabase: { from: mock.from } };
});
import { fetchDeclined } from './useConflictResponses';
describe('leitura de Não vou para conflitos', () => {
  beforeEach(() => { mock.range.mockReset(); mock.from.mockClear(); });
  it('pagina respostas além de 1000 sem perder pessoas', async () => {
    mock.range.mockImplementation((from: number, to: number) => Promise.resolve({ data: Array.from({length: Math.min(to + 1, 1500) - from}, (_,i) => ({ compromisso_id: 'event', user_email: `person-${from+i}@example.com` })), error: null, count: 1500 }));
    const result = await fetchDeclined(['event']);
    expect(result.get('event')).toHaveLength(1500);
    expect(mock.range.mock.calls).toEqual([[0,999],[1000,1999]]);
  });
  it('não consulta quando não há conflitos possíveis', async () => { expect(await fetchDeclined([])).toEqual(new Map()); expect(mock.from).not.toHaveBeenCalled(); });
  it('erro de uma página não vira resposta vazia silenciosa', async () => {
    mock.range.mockResolvedValue({ data: null, error: { message: 'Sem conexão' }, count: null });
    await expect(fetchDeclined(['event'])).rejects.toThrow('Sem conexão');
  });
});
