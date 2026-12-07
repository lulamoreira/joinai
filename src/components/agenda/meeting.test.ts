import { describe, expect, it } from "vitest";
import { normalizeMeetingLink, shouldFireLembrete, isJoinHighlighted, isInvolved } from "./meeting";

describe("link da reunião", () => {
  it("completa https:// quando não há esquema", () => {
    expect(normalizeMeetingLink("meet.google.com/abc-defg-hij")).toEqual({ ok: true, value: "https://meet.google.com/abc-defg-hij" });
  });
  it("recusa http:// e javascript:", () => {
    expect(normalizeMeetingLink("http://exemplo.com").ok).toBe(false);
    expect(normalizeMeetingLink("javascript:alert(1)").ok).toBe(false);
  });
});

describe("lembrete", () => {
  const start = new Date(2027, 1, 10, 15, 0).toISOString();
  it("dispara a partir de 15 min antes e não depois do início", () => {
    const c = { data_hora: start, dia_inteiro: false, lembrete_minutos: 15 };
    const s = Date.parse(start);
    expect(shouldFireLembrete(c, s - 16 * 60000)).toBe(false);
    expect(shouldFireLembrete(c, s - 14 * 60000)).toBe(true);
    expect(shouldFireLembrete(c, s + 1000)).toBe(false);
  });
  it("dia inteiro às 8h: abrir às 9h do dia dispara", () => {
    const d = new Date(2027, 1, 10, 0, 0).toISOString();
    const c = { data_hora: d, dia_inteiro: true, lembrete_minutos: -480 };
    expect(shouldFireLembrete(c, new Date(2027, 1, 10, 7, 59).getTime())).toBe(false);
    expect(shouldFireLembrete(c, new Date(2027, 1, 10, 9, 0).getTime())).toBe(true);
    expect(shouldFireLembrete(c, new Date(2027, 1, 11, 0, 1).getTime())).toBe(false);
  });
});

describe("botão Entrar e envolvimento", () => {
  it("destaca de 15 min antes até 2h depois sem fim", () => {
    const s = Date.parse("2027-02-10T15:00:00Z");
    const c = { data_hora: "2027-02-10T15:00:00Z", data_hora_fim: null };
    expect(isJoinHighlighted(c, s - 16 * 60000)).toBe(false);
    expect(isJoinHighlighted(c, s + 60 * 60000)).toBe(true);
    expect(isJoinHighlighted(c, s + 121 * 60000)).toBe(false);
  });
  it("criador conta como envolvido", () => {
    expect(isInvolved({ todos: false, participantes: [], criado_por: "a@x.com" }, "a@x.com")).toBe(true);
    expect(isInvolved({ todos: false, participantes: [], criado_por: "a@x.com" }, "b@x.com")).toBe(false);
  });
});
