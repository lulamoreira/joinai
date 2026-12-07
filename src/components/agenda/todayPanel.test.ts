import { describe, expect, it } from "vitest";
import { itemStatus, nextCalendarDate, selectBirthdays, selectMyTasks, selectTodayAppointments } from "./todayPanel";
import type { Compromisso } from "./utils";
import type { Tarefa } from "./useTarefas";

const ME = "eu@x.com";
function c(id: string, start: string, extra: Partial<Compromisso> = {}): Compromisso {
  return {
    id, titulo: id, descricao: null, data_hora: new Date(start).toISOString(), data_hora_fim: null,
    participantes: [ME], todos: false, criado_por: "outro@x.com", created_at: "", dia_inteiro: false,
    recorrencia: null, recorrencia_grupo: null, local: null, link_reuniao: null, lembrete_minutos: null, ...extra,
  };
}
function t(id: string, prazo: string | null, extra: Partial<Tarefa> = {}): Tarefa {
  return {
    id, titulo: id, descricao: null, prazo: prazo ? new Date(prazo).toISOString() : null, prioridade: "media",
    responsavel_email: ME, criado_por: ME, concluida: false, concluida_em: null, created_at: "", updated_at: "", ...extra,
  };
}
const NOW = new Date("2026-12-07T14:00:00");

describe("selectTodayAppointments", () => {
  it("only lists appointments I am involved in, ordered by time", () => {
    const items = [c("b", "2026-12-07T16:00:00"), c("a", "2026-12-07T09:00:00"), c("x", "2026-12-07T10:00:00", { participantes: ["z@x.com"] })];
    expect(selectTodayAppointments(items, ME, NOW).hoje.map((i) => i.id)).toEqual(["a", "b"]);
  });
  it("completes with upcoming days up to 3 when today has fewer", () => {
    const items = [c("hoje", "2026-12-07T09:00:00"), c("d2", "2026-12-09T09:00:00"), c("d1", "2026-12-08T09:00:00"), c("d3", "2026-12-10T09:00:00")];
    expect(selectTodayAppointments(items, ME, NOW).proximos.map((i) => i.id)).toEqual(["d1", "d2"]);
  });
  it("adds nothing when today already has 3", () => {
    const items = ["08", "09", "10"].map((h) => c(h, `2026-12-07T${h}:00:00`)).concat(c("d1", "2026-12-08T09:00:00"));
    expect(selectTodayAppointments(items, ME, NOW).proximos).toEqual([]);
  });
});

describe("itemStatus", () => {
  it("marks ended, ongoing and upcoming", () => {
    expect(itemStatus(c("a", "2026-12-07T09:00:00"), NOW.getTime())).toBe("ended");
    expect(itemStatus(c("a", "2026-12-07T13:30:00"), NOW.getTime())).toBe("ongoing");
    expect(itemStatus(c("a", "2026-12-07T16:00:00"), NOW.getTime())).toBe("upcoming");
  });
});

describe("selectMyTasks", () => {
  it("returns my overdue (with days) and due-today pending tasks, max 5", () => {
    const list = [
      t("hoje", "2026-12-07T18:00:00"),
      t("atrasada", "2026-12-04T10:00:00"),
      t("futura", "2026-12-08T10:00:00"),
      t("feita", "2026-12-07T10:00:00", { concluida: true }),
      t("alheia", "2026-12-07T10:00:00", { responsavel_email: "z@x.com" }),
    ];
    const r = selectMyTasks(list, ME, NOW);
    expect(r.map((x) => [x.tarefa.id, x.atrasoDias])).toEqual([["atrasada", 3], ["hoje", 0]]);
    const many = Array.from({ length: 8 }, (_, i) => t(`t${i}`, "2026-12-07T10:00:00"));
    expect(selectMyTasks(many, ME, NOW)).toHaveLength(5);
  });
});

describe("selectBirthdays / nextCalendarDate", () => {
  it("includes birthdays from today to 7 days ahead", () => {
    const team = [
      { data_nascimento: "1990-12-07", exibir_aniversario: true },
      { data_nascimento: "1990-12-14", exibir_aniversario: true },
      { data_nascimento: "1990-12-15", exibir_aniversario: true },
      { data_nascimento: "1990-12-08", exibir_aniversario: false },
    ];
    expect(selectBirthdays(team, NOW).map((b) => b.diasAte)).toEqual([0, 7]);
  });
  it("finds the next holiday, crossing the year", () => {
    expect(nextCalendarDate(NOW)?.data).toBe("2026-12-24");
    expect(nextCalendarDate(new Date("2026-12-31T20:00:00"))?.data).toBe("2026-12-31");
    expect(nextCalendarDate(new Date("2027-01-01T08:00:00"))?.data).toBe("2027-01-01");
  });
});
