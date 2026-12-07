import { describe, expect, it } from "vitest";
import { getDataCalendario, getDatasCalendario, getFeriado, getFeriadosNacionais } from "./holidays";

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

describe("Calendário federal previsto para 2027 e 2028", () => {
  it("inclui Carnaval em 8 e 9 de fevereiro de 2027", () => {
    expect(getDatasCalendario(2027).filter((d) => d.nome.startsWith("Carnaval")).map((d) => [d.data, d.tipo])).toEqual([
      ["2027-02-08", "facultativo"], ["2027-02-09", "facultativo"],
    ]);
  });
  it("inclui Carnaval em 28 e 29 de fevereiro de 2028", () => {
    expect(getDatasCalendario(2028).filter((d) => d.nome.startsWith("Carnaval")).map((d) => [d.data, d.tipo])).toEqual([
      ["2028-02-28", "facultativo"], ["2028-02-29", "facultativo"],
    ]);
  });
  it("calcula Cinzas até as 14h para os dois anos", () => {
    for (const data of ["2027-02-10", "2028-03-01"]) {
      expect(getDataCalendario(data)).toEqual({ data, nome: "Quarta-feira de Cinzas", tipo: "facultativo", periodo: "Até as 14h" });
    }
  });
  it("calcula Corpus Christi em 27/05/2027 e 15/06/2028", () => {
    for (const data of ["2027-05-27", "2028-06-15"]) {
      expect(getDataCalendario(data)).toEqual({ data, nome: "Corpus Christi", tipo: "facultativo" });
    }
  });
  it("inclui os facultativos fixos com períodos parciais", () => {
    for (const ano of [2027, 2028]) {
      expect(getDataCalendario(`${ano}-10-28`)?.tipo).toBe("facultativo");
      for (const md of ["12-24", "12-31"]) {
        expect(getDataCalendario(`${ano}-${md}`)?.periodo).toBe("Após as 13h");
      }
    }
  });
  it("preserva os dez feriados e a ordem cronológica em ambos os anos", () => {
    for (const ano of [2027, 2028]) {
      const datas = getDatasCalendario(ano);
      expect(datas.filter((d) => d.tipo === "feriado")).toHaveLength(10);
      expect(datas).toHaveLength(17);
      expect(datas.map((d) => d.data)).toEqual(datas.map((d) => d.data).sort());
      expect(getDataCalendario(`${ano}-12-25`)?.tipo).toBe("feriado");
    }
  });
  it("não inventa emendas e ignora datas inválidas", () => {
    expect(getDataCalendario("2027-05-28")).toBeNull();
    expect(getDataCalendario("2028-06-16")).toBeNull();
    expect(getDataCalendario("2027-02-29")).toBeNull();
    expect(getDataCalendario("invalid")).toBeNull();
    expect(getDatasCalendario(NaN)).toEqual([]);
  });
});