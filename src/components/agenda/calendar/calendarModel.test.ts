import { describe, expect, it } from "vitest";
import {
  buildDays,
  initialHours,
  monthDays,
  periodDays,
  timedPlacements,
  weekDays,
  weekSpans,
} from "./calendarModel";
import { ymd, type Compromisso } from "../utils";
import type { Tarefa } from "../useTarefas";
function event(
  id: string,
  start: string,
  end: string | null = null,
  patch: Partial<Compromisso> = {},
): Compromisso {
  return {
    id,
    titulo: id,
    descricao: null,
    data_hora: start,
    data_hora_fim: end,
    participantes: [],
    todos: false,
    criado_por: "a@example.com",
    created_at: start,
    dia_inteiro: false,
    recorrencia: null,
    recorrencia_grupo: null,
    local: null,
    link_reuniao: null,
    lembrete_minutos: null,
    ...patch,
  };
}
const day = (date: string) => new Date(`${date}T00:00:00`);
describe("períodos do calendário", () => {
  it("dezembro de 2026 precisa de cinco semanas, não seis", () => {
    const dates = monthDays(day("2026-12-07"));
    expect(dates).toHaveLength(35);
    expect(dates[0] && ymd(dates[0])).toBe("2026-11-29");
    expect(dates.at(-1) && ymd(dates.at(-1) as Date)).toBe("2027-01-02");
  });
  it("calcula quatro e seis semanas quando necessário", () => {
    expect(monthDays(day("2026-02-01"))).toHaveLength(28);
    expect(monthDays(day("2026-08-01"))).toHaveLength(42);
  });
  it("semana vai de domingo a sábado e atravessa o ano", () => {
    expect(weekDays(day("2026-12-31")).map(ymd)).toEqual([
      "2026-12-27",
      "2026-12-28",
      "2026-12-29",
      "2026-12-30",
      "2026-12-31",
      "2027-01-01",
      "2027-01-02",
    ]);
  });
  it("lista carrega períodos de 30 dias", () => {
    expect(periodDays(day("2026-12-07"), "lista", 30)).toHaveLength(30);
    expect(periodDays(day("2026-12-07"), "lista", 60)).toHaveLength(60);
  });
});
describe("filtros e barras", () => {
  const items = [
    event("creator", "2026-12-07T10:00:00"),
    event("participant", "2026-12-07T11:00:00", null, {
      criado_por: "b@example.com",
      participantes: ["a@example.com"],
    }),
    event("everyone", "2026-12-07T12:00:00", null, { criado_por: "b@example.com", todos: true }),
    event("other", "2026-12-07T13:00:00", null, { criado_por: "b@example.com" }),
  ];
  it("só os meus inclui criador, participante e todos, sem esconder outros por padrão", () => {
    expect(
      buildDays([day("2026-12-07")], items, [], [], "a@example.com", true, true)[0]?.items.map(
        (c) => c.id,
      ),
    ).toEqual(["creator", "participant", "everyone"]);
    expect(
      buildDays([day("2026-12-07")], items, [], [], "a@example.com", false, true)[0]?.items,
    ).toHaveLength(4);
  });
  const task: Tarefa = {
    id: "t",
    titulo: "Tarefa",
    descricao: null,
    prazo: "2026-12-07T14:00:00",
    prioridade: "media",
    responsavel_email: "a@example.com",
    criado_por: "b@example.com",
    concluida: false,
    concluida_em: null,
    created_at: "",
    updated_at: "",
  };
  it("tarefas filtra por responsável ou criador e permite ocultar", () => {
    expect(
      buildDays([day("2026-12-07")], [], [task], [], "a@example.com", true, true)[0]?.tasks,
    ).toHaveLength(1);
    expect(
      buildDays([day("2026-12-07")], [], [task], [], "c@example.com", true, true)[0]?.tasks,
    ).toHaveLength(0);
    expect(
      buildDays([day("2026-12-07")], [], [task], [], "a@example.com", false, false)[0]?.tasks,
    ).toHaveLength(0);
  });
  it("recorta um compromisso longo no período visível e produz barra contínua por semana", () => {
    const days = buildDays(
      weekDays(day("2026-12-07")),
      [event("long", "2026-12-01T00:00:00", "2026-12-09T23:59:00", { dia_inteiro: true })],
      [],
      [],
      "",
      false,
      true,
    );
    expect(days.map((d) => d.items.length)).toEqual([1, 1, 1, 1, 0, 0, 0]);
    expect(
      weekSpans(days).map((s) => ({ column: s.column, length: s.length, lane: s.lane })),
    ).toEqual([{ column: 0, length: 4, lane: 0 }]);
  });
});
describe("horários da semana", () => {
  it("mostra o compromisso 05:30–06:30 inteiro", () => {
    const rows = timedPlacements(
      [event("early", "2026-12-07T05:30:00", "2026-12-07T06:30:00")],
      day("2026-12-07"),
    );
    expect(rows.map((r) => [r.item.id, r.start, r.end])).toEqual([["early", 330, 390]]);
  });
  it("mostra o compromisso 22:30–23:30 inteiro", () => {
    const rows = timedPlacements(
      [event("late", "2026-12-07T22:30:00", "2026-12-07T23:30:00")],
      day("2026-12-07"),
    );
    expect(rows.map((r) => [r.item.id, r.start, r.end])).toEqual([["late", 1350, 1410]]);
  });
  it("quinta às 14h pré-preenche 14:00–15:00", () => {
    expect(initialHours("14:00")).toEqual({ start: "14:00", end: "15:00", nextDay: false });
  });
  it("23h usa fim no dia seguinte e rejeita horário inválido", () => {
    expect(initialHours("23:30")).toEqual({ start: "23:30", end: "00:30", nextDay: true });
    expect(initialHours("24:00")).toBeNull();
  });
  it("sobrepostos ficam em colunas separadas; contíguos não se sobrepõem", () => {
    const rows = timedPlacements(
      [
        event("a", "2026-12-07T10:00:00", "2026-12-07T12:00:00"),
        event("b", "2026-12-07T11:00:00", "2026-12-07T13:00:00"),
        event("c", "2026-12-07T13:00:00", "2026-12-07T14:00:00"),
      ],
      day("2026-12-07"),
    );
    expect(rows.map((r) => [r.lane, r.columns])).toEqual([
      [0, 2],
      [1, 2],
      [0, 1],
    ]);
  });
  it("sem hora fim ocupa uma hora", () => {
    const rows = timedPlacements([event("a", "2026-12-07T14:00:00")], day("2026-12-07"));
    expect(rows[0]?.start).toBe(840);
    expect(rows[0]?.end).toBe(900);
  });
});
