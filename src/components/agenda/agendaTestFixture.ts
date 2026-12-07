import type { Compromisso } from './utils';
export function appointmentFixture(patch: Partial<Compromisso> = {}): Compromisso {
  return { id: 'event', titulo: 'Home Office', descricao: null, data_hora: '2027-01-11T12:00:00Z', data_hora_fim: '2027-01-11T13:00:00Z', participantes: ['ana@example.com'], todos: false, criado_por: 'luis@example.com', created_at: '2026-12-07T12:00:00Z', dia_inteiro: false, recorrencia: null, recorrencia_grupo: null, local: 'Sala 2', link_reuniao: 'https://meet.google.com/abc-defg-hij', lembrete_minutos: 15, ...patch };
}
