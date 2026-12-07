import { describe, it, expect } from 'vitest';
import { attendees, findConflicts, suggestFreeSlot, type ConflictOptions } from './conflicts';
import { appointmentFixture as event } from './agendaTestFixture';
const team = ['ana@example.com', 'luis@example.com', 'bruno@example.com'];
const options = { now: Date.parse('2026-12-07T12:00:00Z') };
const candidate = event({ id: 'new' });
const existing = event({ id: 'old', data_hora: '2027-01-11T12:30:00Z', data_hora_fim: '2027-01-11T13:30:00Z' });
function check(patch = {}, opt: ConflictOptions = options, declined = new Map<string, string[]>()) { return findConflicts([candidate], [event({ ...existing, ...patch })], team, declined, opt)[0]?.conflitos ?? []; }
describe('conflitos de horário', () => {
  it('inclui criador e remove repetições; Todos usa time inteiro', () => {
    expect(attendees(event({ participantes: ['ana@example.com', 'ana@example.com', 'luis@example.com'] }), team)).toEqual(['ana@example.com', 'luis@example.com']);
    expect(attendees(event({ todos: true }), team)).toEqual(team);
  });
  it('detecta sobreposição parcial com as pessoas em comum', () => { expect(check()[0]?.pessoas).toEqual(['ana@example.com', 'luis@example.com']); });
  it('09h–10h e 10h–11h encostam sem conflito', () => { expect(check({ data_hora: '2027-01-11T13:00:00Z', data_hora_fim: '2027-01-11T14:00:00Z' })).toHaveLength(0); });
  it('ignora dia inteiro tanto novo quanto existente', () => {
    expect(check({ dia_inteiro: true })).toHaveLength(0);
    expect(findConflicts([event({ ...candidate, dia_inteiro: true })], [existing], team, new Map(), options)[0]?.conflitos).toHaveLength(0);
  });
  it('sem pessoa comum não conflita', () => { expect(check({ criado_por: 'bruno@example.com', participantes: [] })).toHaveLength(0); });
  it('Todos conflita com qualquer integrante do time', () => { expect(findConflicts([event({ ...candidate, todos: true })], [event({ ...existing, criado_por: 'bruno@example.com', participantes: [] })], team, new Map(), options)[0]?.conflitos[0]?.pessoas).toEqual(['bruno@example.com']); });
  it('Não vou elimina apenas aquela pessoa', () => { expect(check({}, options, new Map([['old', ['ana@example.com', 'luis@example.com']]]))).toHaveLength(0); });
  it('ignora a própria ocorrência', () => { expect(check({}, { ...options, ignoreIds: ['old'] })).toHaveLength(0); });
  it('ignora toda a própria série durante edição', () => { expect(check({ recorrencia_grupo: 'series' }, { ...options, ignoreGroup: 'series' })).toHaveLength(0); });
  it('ignora existentes já terminados', () => { expect(check({}, { now: Date.parse('2027-01-12T00:00:00Z') })).toHaveLength(0); });
  it('usa uma hora de duração quando não há fim', () => { expect(check({ data_hora_fim: null })).toHaveLength(1); });
  it('confere compromissos só do criador', () => { expect(findConflicts([event({ ...candidate, participantes: [] })], [event({ ...existing, participantes: [] })], team, new Map(), options)[0]?.conflitos[0]?.pessoas).toEqual(['luis@example.com']); });
  it('série de 12 ocorrências conta exatamente três datas conflitantes', () => {
    const candidates = Array.from({length: 12}, (_,i) => event({ id: `new-${i}`, data_hora: new Date(2027, 0, 11 + 7*i, 9).toISOString(), data_hora_fim: new Date(2027, 0, 11 + 7*i, 10).toISOString() }));
    const occupied = candidates.slice(0, 3).map(c => ({ ...c, id: `old-${c.id}` }));
    const result = findConflicts(candidates, occupied, team, new Map(), options);
    expect(result).toHaveLength(12); expect(result.filter(r => r.conflitos.length)).toHaveLength(3);
  });
});
describe('sugestão de horário livre', () => {
  const at = (day: number, hour: number, minute = 0) => new Date(2027, 0, day, hour, minute).toISOString();
  it('pula almoço ocupado, mantendo duração de uma hora e passos de 15 min', () => {
    const c = event({ data_hora: at(11, 12), data_hora_fim: at(11, 13) });
    expect(suggestFreeSlot(c, [event({ data_hora: at(11, 12), data_hora_fim: at(11, 13, 30) })], team, new Map(), options)).toEqual({ data: '2027-01-11', horaInicio: '13:30', horaFim: '14:30' });
  });
  it('pula fim de semana para segunda às 08h', () => {
    expect(suggestFreeSlot(event({ data_hora: at(9, 9), data_hora_fim: at(9, 10) }), [], team, new Map(), options)).toEqual({ data: '2027-01-11', horaInicio: '08:00', horaFim: '09:00' });
  });
  it('pula feriado nacional e não ultrapassa as 19h', () => {
    expect(suggestFreeSlot(event({ data_hora: new Date(2027, 0, 1, 18, 30).toISOString(), data_hora_fim: new Date(2027, 0, 1, 19, 30).toISOString() }), [], team, new Map(), options)).toEqual({ data: '2027-01-04', horaInicio: '08:00', horaFim: '09:00' });
  });
  it('retorna null sem intervalo livre no dia e nos cinco úteis seguintes', () => {
    const busy = [11,12,13,14,15,18].map(day => event({ id: String(day), data_hora: at(day, 8), data_hora_fim: at(day, 19) }));
    expect(suggestFreeSlot(event({ data_hora: at(11, 9), data_hora_fim: at(11,10) }), busy, team, new Map(), options)).toBeNull();
  });
});
