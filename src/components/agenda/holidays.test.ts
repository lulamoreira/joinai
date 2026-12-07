import { describe, expect, it } from "vitest";
import { getFeriado, getFeriadosNacionais } from "./holidays";

describe("Feriados nacionais brasileiros", () => {
  it("inclui as dez datas nacionais de 2026", () => {
    expect(getFeriadosNacionais(2026).map((f) => f.data)).toEqual([
      "2026-01-01", "2026-04-03", "2026-04-21", "2026-05-01",
      "2026-09-07", "2026-10-12", "2026-11-02", "2026-11-15",
      "2026-11-20", "2026-12-25",
    ]);
  });
  it("mantém Natal e Ano Novo ao navegar entre anos", () => {
    expect(getFeriado("2026-12-25")).toBe("Natal");
    expect(getFeriado("2027-01-01")).toBe("Confraternização Universal");
    expect(getFeriado("2027-12-25")).toBe("Natal");
  });
  it("calcula a Sexta-feira Santa para cada ano", () => {
    expect(getFeriado("2027-03-26")).toBe("Sexta-feira Santa");
    expect(getFeriado("2028-04-14")).toBe("Sexta-feira Santa");
    expect(getFeriado("2027-04-03")).toBeNull();
  });
  it("não classifica pontos facultativos como feriados nacionais", () => {
    for (const date of ["2026-02-16", "2026-02-17", "2026-02-18", "2026-06-04"]) {
      expect(getFeriado(date)).toBeNull();
    }
  });
  it("inclui Consciência Negra nacional a partir de 2024", () => {
    expect(getFeriado("2023-11-20")).toBeNull();
    expect(getFeriado("2024-11-20")).toBe("Dia Nacional de Zumbi e da Consciência Negra");
  });
  it("ignora datas inválidas e dias comuns", () => {
    expect(getFeriado("2026-12-21")).toBeNull();
    expect(getFeriado("2026-02-30")).toBeNull();
    expect(getFeriado("invalid")).toBeNull();
    expect(getFeriadosNacionais(NaN)).toEqual([]);
  });
});