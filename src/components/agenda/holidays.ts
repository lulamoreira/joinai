export interface FeriadoNacional {
  data: string;
  nome: string;
}

export interface DataCalendario extends FeriadoNacional {
  tipo: "feriado" | "facultativo";
  periodo?: string;
}

export function categoriaData(data: DataCalendario): string {
  return data.tipo === "feriado" ? "Feriado nacional" : "Ponto facultativo previsto";
}

const FIXOS = [
  ["01-01", "Confraternização Universal"],
  ["04-21", "Tiradentes"],
  ["05-01", "Dia do Trabalho"],
  ["09-07", "Independência do Brasil"],
  ["10-12", "Nossa Senhora Aparecida"],
  ["11-02", "Finados"],
  ["11-15", "Proclamação da República"],
  ["11-20", "Dia Nacional de Zumbi e da Consciência Negra"],
  ["12-25", "Natal"],
] as const;

/** Gregorian computus; UTC keeps the movable date independent of browser timezone. */
function dataRelativaPascoa(ano: number, deslocamento: number): string {
  const a = ano % 19;
  const b = Math.floor(ano / 100);
  const c = ano % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(ano, month - 1, day + deslocamento)).toISOString().slice(0, 10);
}

/** National calendar; Carnaval and Corpus Christi are optional, not national holidays. */
export function getFeriadosNacionais(ano: number): FeriadoNacional[] {
  if (!Number.isInteger(ano) || ano < 1583 || ano > 9999) return [];
  return [
    ...FIXOS.filter(([md]) => md !== "11-20" || ano >= 2024)
      .map(([md, nome]) => ({ data: `${ano}-${md}`, nome })),
    { data: dataRelativaPascoa(ano, -2), nome: "Sexta-feira Santa" },
  ].sort((a, b) => a.data.localeCompare(b.data));
}

export function getFeriado(dateKey: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return null;
  return getFeriadosNacionais(Number(dateKey.slice(0, 4)))
    .find((feriado) => feriado.data === dateKey)?.nome ?? null;
}

/** Recurring federal optional dates, not a prediction of future annual decrees.
 * Extra bridge days and state/municipal holidays must not be inferred.
 */
export function getDatasCalendario(ano: number): DataCalendario[] {
  const nacionais = getFeriadosNacionais(ano);
  if (nacionais.length === 0) return [];
  const facultativos: DataCalendario[] = [
    { data: dataRelativaPascoa(ano, -48), nome: "Carnaval (segunda-feira)", tipo: "facultativo" },
    { data: dataRelativaPascoa(ano, -47), nome: "Carnaval (terça-feira)", tipo: "facultativo" },
    { data: dataRelativaPascoa(ano, -46), nome: "Quarta-feira de Cinzas", tipo: "facultativo", periodo: "Até as 14h" },
    { data: dataRelativaPascoa(ano, 60), nome: "Corpus Christi", tipo: "facultativo" },
    { data: `${ano}-10-28`, nome: "Dia do Servidor Público", tipo: "facultativo" },
    { data: `${ano}-12-24`, nome: "Véspera de Natal", tipo: "facultativo", periodo: "Após as 13h" },
    { data: `${ano}-12-31`, nome: "Véspera de Ano Novo", tipo: "facultativo", periodo: "Após as 13h" },
  ];
  return [
    ...nacionais.map((data): DataCalendario => ({ ...data, tipo: "feriado" })),
    ...facultativos,
  ].sort((a, b) => a.data.localeCompare(b.data));
}

export function getDataCalendario(dateKey: string): DataCalendario | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return null;
  return getDatasCalendario(Number(dateKey.slice(0, 4)))
    .find((data) => data.data === dateKey) ?? null;
}