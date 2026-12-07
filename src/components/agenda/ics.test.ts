import { describe, it, expect } from 'vitest';
import { escapeText, foldLine, generateIcs, eventDates, googleCalendarLink, outlookCalendarLink, icsFilename } from './ics';
import { appointmentFixture as event } from './agendaTestFixture';
const now = new Date('2026-12-07T18:57:00Z');
const allDay = event({ dia_inteiro: true, data_hora: '2026-12-24T03:00:00Z', data_hora_fim: null });
describe('RFC 5545', () => {
  it('escapa barra invertida, ponto e vírgula, vírgula e quebras', () => { expect(escapeText('a\\b;c,d\r\ne')).toBe('a\\\\b\\;c\\,d\\ne'); });
  it('dobra em 75 octetos sem cortar acentos, incluindo espaço de continuação', () => {
    const text = 'SUMMARY:' + 'Reunião São Paulo 🎂 '.repeat(12), folded = foldLine(text);
    expect(folded.replace(/\r\n /g, '')).toBe(text);
    for (const line of folded.split('\r\n')) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
  });
  it('dia inteiro usa data São Paulo e fim exclusivo no dia seguinte', () => { expect(eventDates(allDay)).toEqual({ start: '20261224', end: '20261225' }); });
  it('vários dias terminam no dia seguinte ao último dia local', () => { expect(eventDates(event({ ...allDay, data_hora_fim: '2026-12-27T02:59:00Z' }))).toEqual({ start: '20261224', end: '20261227' }); });
  it('sem fim com hora dura uma hora', () => { expect(eventDates(event({ data_hora_fim: null }))).toEqual({ start: '20270111T120000Z', end: '20270111T130000Z' }); });
  it('lembrete com hora 15 min tem TRIGGER negativo', () => { expect(generateIcs([event()], [], now)).toContain('TRIGGER:-PT15M\r\n'); });
  it('dia inteiro -480 dispara no dia às 08h', () => { expect(generateIcs([event({ ...allDay, lembrete_minutos: -480 })], [], now)).toContain('TRIGGER:PT8H\r\n'); });
  it('dia inteiro 960 dispara na véspera às 08h', () => { expect(generateIcs([event({ ...allDay, lembrete_minutos: 960 })], [], now)).toContain('TRIGGER:-PT16H\r\n'); });
  it('lembrete zero e genérico negativo e ausência de lembrete', () => {
    expect(generateIcs([event({ lembrete_minutos: 0 })])).toContain('TRIGGER:PT0M');
    expect(generateIcs([event({ lembrete_minutos: -30 })])).toContain('TRIGGER:PT30M');
    expect(generateIcs([event({ lembrete_minutos: null })])).not.toContain('VALARM');
  });
  it('todas as linhas são CRLF e série tem VEVENTs únicos sem RRULE nem convites', () => {
    const text = generateIcs([event({ id: 'a' }), event({ id: 'b' })], [], now);
    expect(text.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/);
    expect(text.match(/BEGIN:VEVENT/g)).toHaveLength(2);
    expect(text).toContain('UID:a@joinai.lovable.app'); expect(text).toContain('UID:b@joinai.lovable.app');
    expect(text).toContain('DTSTAMP:20261207T185700Z');
    expect(text).not.toMatch(/ORGANIZER|ATTENDEE|RRULE/);
  });
  it('inclui local, link e descrição com participantes por nome', () => {
    const text = generateIcs([event({ descricao: 'Pauta; café', participantes: ['ana@example.com'] })], [{ email: 'ana@example.com', full_name: 'Ana' }], now).replace(/\r\n /g, '');
    expect(text).toContain('LOCATION:Sala 2'); expect(text).toContain('URL:https://meet.google.com/abc-defg-hij');
    expect(text).toContain('DESCRIPTION:Pauta\\; café\\n\\nEntrar: https://meet.google.com/abc-defg-hij\\nParticipantes: Ana');
  });
  it('nomes de arquivo sem acento e múltiplos eventos com data', () => { expect(icsFilename([event({ titulo: 'Reunião São Paulo' })], now)).toBe('reuniao-sao-paulo.ics'); expect(icsFilename([event(), event()], now)).toBe('joinai-agenda-2026-12-07.ics'); });
});
describe('links de agenda', () => {
  it('Google: 09h em São Paulo corresponde a 12h UTC, com conteúdo codificado', () => {
    const url = new URL(googleCalendarLink(event({ titulo: 'Reunião & café' })));
    expect(url.searchParams.get('dates')).toBe('20270111T120000Z/20270111T130000Z'); expect(url.searchParams.get('text')).toBe('Reunião & café'); expect(url.searchParams.get('location')).toBe('Sala 2'); expect(url.searchParams.get('details')).toContain('Entrar:');
  });
  it('Google dia inteiro com fim exclusivo', () => { expect(new URL(googleCalendarLink(allDay)).searchParams.get('dates')).toBe('20261224/20261225'); });
  it('Outlook com hora usa ISO UTC', () => { const url = new URL(outlookCalendarLink(event())); expect(url.searchParams.get('startdt')).toBe('2027-01-11T12:00:00.000Z'); expect(url.searchParams.get('enddt')).toBe('2027-01-11T13:00:00.000Z'); expect(url.searchParams.get('body')).toContain('Participantes:'); });
  it('Outlook dia inteiro usa data correta e allday=true', () => { const url = new URL(outlookCalendarLink(allDay)); expect(url.searchParams.get('allday')).toBe('true'); expect(url.searchParams.get('startdt')).toBe('2026-12-24T00:00:00'); expect(url.searchParams.get('enddt')).toBe('2026-12-25T00:00:00'); });
});
