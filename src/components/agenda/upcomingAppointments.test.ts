import { describe, expect, it } from "vitest";
import { getUpcomingAppointments } from "./upcomingAppointments";
import type { Compromisso } from "./utils";

function appointment(id: string, data: string, participantes: string[] = []): Compromisso {
  return { id, titulo: id, descricao: null, data_hora: data, data_hora_fim: null,
    participantes, todos: false, criado_por: "creator@example.com", created_at: data,
    dia_inteiro: false, recorrencia: null, recorrencia_grupo: null,
    local: null, link_reuniao: null, lembrete_minutos: null };
}

describe("Agenda compartilhada", () => {
  it("mostra compromissos mesmo sem o usuário como participante", () => {
    const items = [appointment("sem-participantes", "2027-02-10T15:00:00Z"), appointment("outra-pessoa", "2027-02-11T03:00:00Z", ["other@example.com"])];
    expect(getUpcomingAppointments(items, Date.parse("2027-02-01T00:00:00Z")).map((c) => c.id)).toEqual(["sem-participantes", "outra-pessoa"]);
  });
  it("mantém a ordem cronológica e exclui os compromissos passados", () => {
    const items = [appointment("depois", "2027-02-12T03:00:00Z"), appointment("passado", "2027-01-01T00:00:00Z"), appointment("antes", "2027-02-10T15:00:00Z")];
    expect(getUpcomingAppointments(items, Date.parse("2027-02-01T00:00:00Z")).map((c) => c.id)).toEqual(["antes", "depois"]);
  });
});