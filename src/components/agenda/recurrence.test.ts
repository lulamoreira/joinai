import { describe, expect, it, beforeAll } from "vitest";
import { addMonthsClamped, expandRecurrence, ymd, type Recorrencia } from "./utils";

beforeAll(() => {
  process.env.TZ = "America/Sao_Paulo";
});

const mensal = (fim_valor: number): Recorrencia => ({
  tipo: "mensal", dias_semana: [], fim_tipo: "meses", fim_valor, fim_data: null,
});

function datas(startDate: string, meses: number): string[] {
  return expandRecurrence({
    startDate, startTime: "10:00", endDate: null, endTime: null, rec: mensal(meses),
  }).map((o) => ymd(new Date(o.start)));
}

describe("Recorrência mensal", () => {
  it("31/01/2027 limita ao último dia de cada mês", () => {
    expect(datas("2027-01-31", 5)).toEqual([
      "2027-01-31", "2027-02-28", "2027-03-31", "2027-04-30", "2027-05-31",
    ]);
  });
  it("ano bissexto: 31/01/2028 → 29/02", () => {
    expect(datas("2028-01-31", 2)[1]).toBe("2028-02-29");
  });
  it("dia 15 fica sempre no dia 15", () => {
    expect(datas("2027-01-15", 5).every((d) => d.endsWith("-15"))).toBe(true);
  });
  it("corte de 1 mês a partir de 31/01/2027 é 28/02, não 03/03", () => {
    expect(ymd(addMonthsClamped(new Date(2027, 0, 31), 1))).toBe("2027-02-28");
    expect(datas("2027-01-31", 1)).toEqual(["2027-01-31"]);
  });
});
