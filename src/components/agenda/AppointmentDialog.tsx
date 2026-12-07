import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  combineDateTime,
  toLocalDateInput,
  toLocalTimeInput,
  expandRecurrence,
  capitalizeTitle,
  WEEKDAYS_SHORT,
  type Compromisso,
  type Recorrencia,
} from "./utils";
import { ConflictNotice } from "./ConflictNotice";
import { findConflicts, suggestFreeSlot } from "./conflicts";
import { fetchDeclined, useConflictResponses } from "./useConflictResponses";
import { StatusDot } from "@/components/team/UserStatusBadge";
import { initialHours } from "./calendar/calendarModel";
import { addDays } from "./utils";
import { useHideSuperAdmins } from "@/lib/superAdmin";
import {
  normalizeMeetingLink,
  LEMBRETE_COM_HORA,
  LEMBRETE_DIA_INTEIRO,
  LEMBRETE_PADRAO_COM_HORA,
  LEMBRETE_PADRAO_DIA_INTEIRO,
} from "./meeting";

const Schema = z
  .object({
    titulo: z.string().trim().min(1, "Título obrigatório").max(120),
    descricao: z.string().trim().max(2000).optional(),
    dataInicio: z.string().min(1, "Data início obrigatória"),
    horaInicio: z.string().optional().or(z.literal("")),
    dataFim: z.string().optional().or(z.literal("")),
    horaFim: z.string().optional().or(z.literal("")),
  })
  .refine(
    (v) => !v.dataFim || v.dataFim >= v.dataInicio,
    { message: "Data fim deve ser >= data início", path: ["dataFim"] },
  )
  .refine(
    (v) => !(v.dataFim && v.horaInicio && !v.horaFim),
    { message: "Hora fim obrigatória quando há hora início", path: ["horaFim"] },
  )
  .refine(
    (v) =>
      !(
        v.horaInicio &&
        v.horaFim &&
        (!v.dataFim || v.dataFim === v.dataInicio) &&
        v.horaFim <= v.horaInicio
      ),
    {
      message:
        "Hora fim deve ser depois da hora início (para passar da meia-noite, informe a Data fim no dia seguinte)",
      path: ["horaFim"],
    },
  );

export type SerieModo = "este" | "proximos" | "todos";

export type AppointmentSavePayload = {
  titulo: string;
  descricao: string | null;
  participantes: string[];
  todos: boolean;
  dia_inteiro: boolean;
  occurrences: { data_hora: string; data_hora_fim: string | null }[];
  recorrencia: Recorrencia | null;
  recorrencia_grupo: string | null;
  /** Raw local times ("HH:MM") used by series edits; null when absent. */
  hora_inicio: string | null;
  hora_fim: string | null;
  local: string | null;
  link_reuniao: string | null;
  lembrete_minutos: number | null;
};

type Props = {
  existing: Compromisso[];
  currentEmail: string;
  open: boolean;
  onClose: () => void;
  initialDate?: Date | null;
  initialTime?: string;
  editing?: Compromisso | null;
  onSave: (payload: AppointmentSavePayload) => Promise<boolean>;
  /** Present only when editing a recurring occurrence. */
  serieModo?: SerieModo;
  /** Number of rows a series edit will change. */
  serieCount?: number;
};

const FREQS: { value: Recorrencia["tipo"]; label: string }[] = [
  { value: "diario", label: "Diário" },
  { value: "semanal", label: "Semanal" },
  { value: "mensal", label: "Mensal" },
];

export function AppointmentDialog({
  existing,
  currentEmail,
  open,
  onClose,
  initialDate,
  initialTime,
  editing,
  onSave,
  serieModo,
  serieCount = 0,
}: Props) {
  const isSerie = !!editing && (serieModo === "proximos" || serieModo === "todos");
  const [titulo, setTitulo] = useState("");
  const [descricao, setDescricao] = useState("");
  const [dataInicio, setDataInicio] = useState("");
  const [horaInicio, setHoraInicio] = useState("");
  const [dataFim, setDataFim] = useState("");
  const [horaFim, setHoraFim] = useState("");
  const [todos, setTodos] = useState(false);
  const [participantes, setParticipantes] = useState<string[]>([]);
  const [emails, setEmails] = useState<{ email: string; full_name: string | null; user_status: string | null }[]>([]);
  const [recorrente, setRecorrente] = useState(false);
  const [recTipo, setRecTipo] = useState<Recorrencia["tipo"]>("semanal");
  const [recDias, setRecDias] = useState<number[]>([]);
  const [recFimTipo, setRecFimTipo] = useState<Recorrencia["fim_tipo"]>("semanas");
  const [recFimValor, setRecFimValor] = useState<number>(4);
  const [recFimData, setRecFimData] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [local, setLocal] = useState("");
  const [link, setLink] = useState("");
  const [linkError, setLinkError] = useState<string | null>(null);
  const [lembrete, setLembrete] = useState<number | null>(LEMBRETE_PADRAO_DIA_INTEIRO);
  const { shouldHideEmail } = useHideSuperAdmins();

  useEffect(() => {
    if (!open) return;
    (async () => {
      const { data } = await supabase
        .from("profiles")
        .select("email, full_name, user_status")
        .eq("status", "approved")
        .order("full_name", { ascending: true });
      setEmails((data ?? []).filter((p) => !shouldHideEmail(p.email)));
    })();
  }, [open, shouldHideEmail]);

  useEffect(() => {
    if (!open) return;
    if (editing) {
      const s = new Date(editing.data_hora);
      const e = editing.data_hora_fim ? new Date(editing.data_hora_fim) : null;
      setTitulo(editing.titulo);
      setDescricao(editing.descricao ?? "");
      setDataInicio(toLocalDateInput(s));
      setHoraInicio(editing.dia_inteiro ? "" : toLocalTimeInput(s));
      setDataFim(e ? toLocalDateInput(e) : "");
      setHoraFim(e && !editing.dia_inteiro ? toLocalTimeInput(e) : "");
      setTodos(editing.todos);
      setParticipantes(editing.participantes ?? []);
      setLocal(editing.local ?? "");
      setLink(editing.link_reuniao ?? "");
      setLembrete(editing.lembrete_minutos ?? null);
      setLinkError(null);
      // editing keeps recurrence off (we edit single occurrence)
      setRecorrente(false);
      setRecDias([s.getDay()]);
    } else {
      const base = initialDate ?? null;
      const hours = initialTime ? initialHours(initialTime) : null;
      setTitulo("");
      setDescricao("");
      setDataInicio(base ? toLocalDateInput(base) : "");
      setHoraInicio(hours?.start ?? "");
      setDataFim(hours && base ? toLocalDateInput(hours.nextDay ? addDays(base, 1) : base) : "");
      setHoraFim(hours?.end ?? "");
      setTodos(false);
      setParticipantes([]);
      setLocal("");
      setLink("");
      setLinkError(null);
      // New appointments start without hour → all-day default.
      setLembrete(hours ? LEMBRETE_PADRAO_COM_HORA : LEMBRETE_PADRAO_DIA_INTEIRO);
      setRecorrente(false);
      setRecTipo("semanal");
      setRecDias(base ? [base.getDay()] : [new Date().getDay()]);
      setRecFimTipo("semanas");
      setRecFimValor(4);
      setRecFimData("");
    }
  }, [open, editing, initialDate, initialTime]);

  // Update default recDias when dataInicio changes
  useEffect(() => {
    if (!dataInicio) return;
    const [y, m, d] = dataInicio.split("-").map(Number);
    const wd = new Date(y, (m ?? 1) - 1, d ?? 1).getDay();
    setRecDias((prev) => (prev.length === 0 ? [wd] : prev));
  }, [dataInicio]);

  const candidates = useMemo((): Compromisso[] => {
    if (!open || !dataInicio || (horaInicio && horaFim && horaFim <= horaInicio && (!dataFim || dataFim === dataInicio))) return [];
    try {
      const base: Compromisso = { id: editing?.id ?? "candidate", titulo, descricao: null, data_hora: combineDateTime(dataInicio, horaInicio || "00:00"), data_hora_fim: null, participantes, todos, criado_por: editing?.criado_por ?? currentEmail, created_at: "", dia_inteiro: !horaInicio, recorrencia: null, recorrencia_grupo: editing?.recorrencia_grupo ?? null, local: null, link_reuniao: null, lembrete_minutos: null };
      if (isSerie && editing) return existing.filter(c => c.recorrencia_grupo === editing.recorrencia_grupo && (serieModo === "todos" || c.data_hora >= editing.data_hora)).map(c => {
        const date = toLocalDateInput(new Date(c.data_hora));
        return { ...base, id: c.id, data_hora: combineDateTime(date, horaInicio || "00:00"), data_hora_fim: horaFim ? combineDateTime(date, horaFim) : null };
      });
      if (recorrente && !editing) {
        if ((recFimTipo === "data" && !recFimData) || !Number.isFinite(recFimValor)) return [];
        return expandRecurrence({ startDate: dataInicio, startTime: horaInicio || null, endDate: null, endTime: horaInicio ? horaFim || null : null, rec: { tipo: recTipo, dias_semana: recTipo === "semanal" ? recDias : [], fim_tipo: recFimTipo, fim_valor: recFimValor, fim_data: recFimTipo === "data" ? recFimData : null } }).map((c, i) => ({ ...base, id: `candidate-${i}`, data_hora: c.start, data_hora_fim: c.end }));
      }
      return [{ ...base, data_hora_fim: dataFim ? combineDateTime(dataFim, horaInicio ? horaFim || horaInicio : "23:59") : horaFim && horaInicio ? combineDateTime(dataInicio, horaFim) : null }];
    } catch { return []; }
  }, [open, dataInicio, dataFim, horaInicio, horaFim, participantes, todos, titulo, currentEmail, editing, existing, isSerie, serieModo, recorrente, recTipo, recDias, recFimTipo, recFimValor, recFimData]);
  const [debouncedCandidates, setDebouncedCandidates] = useState<Compromisso[]>([]);
  const [suggesting, setSuggesting] = useState(false);
  useEffect(() => { const timer = setTimeout(() => setDebouncedCandidates(candidates), 300); return () => clearTimeout(timer); }, [candidates]);
  const teamEmails = useMemo(() => [...new Set([...emails.map(p => p.email), currentEmail])], [emails, currentEmail]);
  const conflictOptions = useMemo(() => ({ ignoreIds: editing ? [editing.id] : [], ...(editing?.recorrencia_grupo ? { ignoreGroup: editing.recorrencia_grupo } : {}) }), [editing]);
  const possibleIds = useMemo(() => [...new Set(findConflicts(debouncedCandidates, existing, teamEmails, new Map(), conflictOptions).flatMap(r => r.conflitos.map(c => c.compromisso.id)))], [debouncedCandidates, existing, teamEmails, conflictOptions]);
  const responses = useConflictResponses(possibleIds, currentEmail);
  const conflicts = useMemo(() => findConflicts(debouncedCandidates, existing, teamEmails, responses.data ?? new Map(), conflictOptions), [debouncedCandidates, existing, teamEmails, responses.data, conflictOptions]);
  const hasConflicts = conflicts.some(r => r.conflitos.length > 0);
  async function suggest() {
    const candidate = candidates[0];
    if (!candidate) return;
    setSuggesting(true);
    try {
      const windowStart = new Date(candidate.data_hora);
      windowStart.setHours(8, 0, 0, 0);
      const windowEnd = addDays(windowStart, 15);
      windowEnd.setHours(19, 0, 0, 0);
      const searchWindow = { ...candidate, data_hora: windowStart.toISOString(), data_hora_fim: windowEnd.toISOString() };
      const possible = findConflicts([searchWindow], existing, teamEmails, new Map(), conflictOptions)[0]?.conflitos ?? [];
      const declined = await fetchDeclined(possible.map(c => c.compromisso.id));
      const slot = suggestFreeSlot(candidate, existing, teamEmails, declined, conflictOptions);
      if (!slot) { toast.info("Nenhum horário livre nos próximos 5 dias úteis entre 08h e 19h"); return; }
      setDataInicio(slot.data); setDataFim(slot.data); setHoraInicio(slot.horaInicio); setHoraFim(slot.horaFim);
    } catch { toast.error("Não foi possível consultar os horários livres"); }
    finally { setSuggesting(false); }
  }

  function toggleParticipante(email: string) {
    setParticipantes((prev) =>
      prev.includes(email) ? prev.filter((e) => e !== email) : [...prev, email],
    );
  }

  function toggleDia(d: number) {
    setRecDias((prev) =>
      prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d].sort(),
    );
  }

  async function handleSave() {
    const parsed = Schema.safeParse({
      titulo,
      descricao,
      dataInicio,
      horaInicio,
      dataFim: recorrente ? "" : dataFim,
      horaFim,
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Dados inválidos");
      return;
    }
    const diaInteiro = !horaInicio;
    if (local.trim().length > 200) {
      toast.error("Local muito longo (máx. 200 caracteres)");
      return;
    }
    const linkRes = normalizeMeetingLink(link);
    if (!linkRes.ok) {
      setLinkError(linkRes.error);
      toast.error(linkRes.error);
      return;
    }
    setLinkError(null);
    const baseRec: Recorrencia | null = recorrente
      ? {
          tipo: recTipo,
          dias_semana: recTipo === "semanal" ? recDias : [],
          fim_tipo: recFimTipo,
          fim_valor: recFimTipo === "data" ? 0 : recFimValor,
          fim_data: recFimTipo === "data" ? recFimData || null : null,
        }
      : null;

    if (recorrente && baseRec?.fim_tipo === "data" && !baseRec.fim_data) {
      toast.error("Informe a data final da recorrência");
      return;
    }
    if (recorrente && baseRec?.tipo === "semanal" && recDias.length === 0) {
      toast.error("Selecione ao menos um dia da semana");
      return;
    }

    let occurrences: { data_hora: string; data_hora_fim: string | null }[];
    let grupo: string | null = null;

    if (recorrente && baseRec) {
      const expanded = expandRecurrence({
        startDate: dataInicio,
        startTime: diaInteiro ? null : horaInicio,
        endDate: null,
        endTime: diaInteiro ? null : horaFim || null,
        rec: baseRec,
      });
      if (expanded.length === 0) {
        toast.error("Nenhuma ocorrência gerada");
        return;
      }
      if (expanded.length > 365) {
        toast.error("Recorrência gera mais de 365 ocorrências");
        return;
      }
      occurrences = expanded.map((o) => ({
        data_hora: o.start,
        data_hora_fim: o.end,
      }));
      grupo = crypto.randomUUID();
    } else {
      const startIso = combineDateTime(
        dataInicio,
        diaInteiro ? "00:00" : horaInicio,
      );
      let endIso: string | null = null;
      if (dataFim) {
        endIso = combineDateTime(
          dataFim,
          diaInteiro ? "23:59" : horaFim || horaInicio,
        );
      } else if (horaFim && horaInicio) {
        endIso = combineDateTime(dataInicio, horaFim);
      }
      occurrences = [{ data_hora: startIso, data_hora_fim: endIso }];
    }

    setSaving(true);
    const ok = await onSave({
      titulo: capitalizeTitle(titulo),
      descricao: descricao.trim() || null,
      participantes: todos ? [] : participantes,
      todos,
      dia_inteiro: diaInteiro,
      occurrences,
      recorrencia: baseRec,
      recorrencia_grupo: grupo,
      hora_inicio: diaInteiro ? null : horaInicio,
      hora_fim: diaInteiro ? null : horaFim || null,
      local: local.trim() || null,
      link_reuniao: linkRes.value,
      lembrete_minutos: lembrete,
    });
    setSaving(false);
    if (ok) onClose();
  }

  const fimDateInvalid = !!dataFim && !!dataInicio && dataFim < dataInicio;

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isSerie
              ? `Editar série · ${serieCount} ocorrência${serieCount === 1 ? "" : "s"}`
              : editing
                ? "Editar compromisso"
                : "Novo compromisso"}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>Título</Label>
            <Input
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              maxLength={120}
              placeholder="Reunião, lembrete..."
            />
          </div>
          <div>
            <Label>Descrição</Label>
            <Textarea
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              maxLength={2000}
              rows={3}
            />
          </div>
          <div>
            <Label htmlFor="ap-local">Local (opcional)</Label>
            <Input
              id="ap-local"
              value={local}
              onChange={(e) => setLocal(e.target.value)}
              maxLength={200}
            />
          </div>
          <div>
            <Label htmlFor="ap-link">Link da reunião (opcional)</Label>
            <Input
              id="ap-link"
              value={link}
              onChange={(e) => {
                setLink(e.target.value);
                setLinkError(null);
              }}
              maxLength={500}
              inputMode="url"
              className={linkError ? "border-destructive" : ""}
            />
            {linkError && <p className="text-xs text-destructive mt-1">{linkError}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Data início</Label>
              <Input
                type="date"
                value={dataInicio}
                onChange={(e) => setDataInicio(e.target.value)}
                disabled={isSerie}
              />
            </div>
            <div>
              <Label>Hora início <span className="text-muted-foreground text-xs">(opcional)</span></Label>
              <Input
                type="time"
                value={horaInicio}
                onChange={(e) => {
                  const v = e.target.value;
                  // Switching between timed and all-day resets the reminder to that type's default.
                  if (!!v !== !!horaInicio) {
                    setLembrete(v ? LEMBRETE_PADRAO_COM_HORA : LEMBRETE_PADRAO_DIA_INTEIRO);
                  }
                  setHoraInicio(v);
                }}
              />
            </div>
          </div>
          {!horaInicio && (
            <p className="text-xs text-muted-foreground -mt-2">
              Sem hora de início → compromisso de dia inteiro.
            </p>
          )}

          <div>
            <Label htmlFor="ap-lembrete">Lembrete</Label>
            <select
              id="ap-lembrete"
              value={lembrete === null ? "" : String(lembrete)}
              onChange={(e) => setLembrete(e.target.value === "" ? null : Number(e.target.value))}
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm"
            >
              {(horaInicio ? LEMBRETE_COM_HORA : LEMBRETE_DIA_INTEIRO).map((o) => (
                <option key={o.label} value={o.value === null ? "" : String(o.value)}>
                  {o.label}
                </option>
              ))}
              {lembrete !== null &&
                !(horaInicio ? LEMBRETE_COM_HORA : LEMBRETE_DIA_INTEIRO).some((o) => o.value === lembrete) && (
                  <option value={String(lembrete)}>{lembrete} min</option>
                )}
            </select>
          </div>

          {isSerie && (
            <p className="text-xs text-muted-foreground">
              Cada ocorrência mantém a sua data. Aqui você muda horário, título, descrição e participantes.
            </p>
          )}

          {!recorrente && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Data fim <span className="text-muted-foreground text-xs">(opcional)</span></Label>
                <Input
                  type="date"
                  value={dataFim}
                  onChange={(e) => setDataFim(e.target.value)}
                  onFocus={() => {
                    if (!dataFim && dataInicio) setDataFim(dataInicio);
                  }}
                  className={fimDateInvalid ? "border-destructive" : ""}
                  disabled={isSerie}
                />
                {fimDateInvalid && (
                  <p className="text-xs text-destructive mt-1">
                    Deve ser igual ou posterior à data início.
                  </p>
                )}
              </div>
              <div>
                <Label>Hora fim {dataFim && horaInicio ? "" : <span className="text-muted-foreground text-xs">(opcional)</span>}</Label>
                <Input
                  type="time"
                  value={horaFim}
                  onChange={(e) => setHoraFim(e.target.value)}
                  onFocus={() => {
                    if (!horaFim && horaInicio) {
                      const [h, m] = horaInicio.split(":").map(Number);
                      if (!Number.isNaN(h) && !Number.isNaN(m)) {
                        const nh = String((h + 1) % 24).padStart(2, "0");
                        const nm = String(m).padStart(2, "0");
                        setHoraFim(`${nh}:${nm}`);
                      }
                    }
                  }}
                  disabled={!horaInicio}
                />
              </div>
            </div>
          )}

          <ConflictNotice results={conflicts} team={emails} series={isSerie || recorrente} loading={suggesting} {...(!isSerie && !recorrente && horaInicio ? { onSuggest: suggest } : {})} />
          {responses.isError && <p className="text-xs text-warning">Não foi possível conferir as respostas. O aviso pode incluir quem respondeu Não vou.</p>}

          {!editing && (
          <div className="border border-border rounded-md p-3 space-y-3">
            <div className="flex items-center gap-2">
              <Checkbox
                id="rec"
                checked={recorrente}
                onCheckedChange={(v) => setRecorrente(!!v)}
              />
              <Label htmlFor="rec" className="cursor-pointer font-semibold">
                🔁 Compromisso recorrente
              </Label>
            </div>
            {recorrente && (
              <div className="space-y-3">
                <div>
                  <Label className="text-xs">Frequência</Label>
                  <div className="flex gap-1 mt-1">
                    {FREQS.map((f) => (
                      <button
                        key={f.value}
                        type="button"
                        onClick={() => setRecTipo(f.value)}
                        className={`flex-1 text-xs py-1.5 rounded border ${
                          recTipo === f.value
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-card border-border hover:border-primary/40"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>
                {recTipo === "semanal" && (
                  <div>
                    <Label className="text-xs">Dias da semana</Label>
                    <div className="flex gap-1 mt-1 flex-wrap">
                      {WEEKDAYS_SHORT.map((wd, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => toggleDia(idx)}
                          className={`w-10 text-xs py-1 rounded border ${
                            recDias.includes(idx)
                              ? "bg-primary text-primary-foreground border-primary"
                              : "bg-card border-border hover:border-primary/40"
                          }`}
                        >
                          {wd}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <div>
                  <Label className="text-xs">Repetir até</Label>
                  <div className="space-y-2 mt-1">
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="radio"
                        checked={recFimTipo === "semanas"}
                        onChange={() => setRecFimTipo("semanas")}
                      />
                      Por
                      <Input
                        type="number"
                        min={1}
                        max={52}
                        value={recFimTipo === "semanas" ? recFimValor : 4}
                        onChange={(e) => setRecFimValor(Number(e.target.value))}
                        disabled={recFimTipo !== "semanas"}
                        className="w-20 h-7"
                      />
                      semanas
                    </label>
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="radio"
                        checked={recFimTipo === "meses"}
                        onChange={() => setRecFimTipo("meses")}
                      />
                      Por
                      <Input
                        type="number"
                        min={1}
                        max={24}
                        value={recFimTipo === "meses" ? recFimValor : 3}
                        onChange={(e) => setRecFimValor(Number(e.target.value))}
                        disabled={recFimTipo !== "meses"}
                        className="w-20 h-7"
                      />
                      meses
                    </label>
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="radio"
                        checked={recFimTipo === "data"}
                        onChange={() => setRecFimTipo("data")}
                      />
                      Até
                      <Input
                        type="date"
                        value={recFimData}
                        onChange={(e) => setRecFimData(e.target.value)}
                        disabled={recFimTipo !== "data"}
                        className="w-40 h-7"
                      />
                    </label>
                  </div>
                </div>
              </div>
            )}
          </div>
          )}

          <div className="space-y-2 border border-border rounded-md p-3">
            <div className="flex items-center gap-2">
              <Checkbox
                id="todos"
                checked={todos}
                onCheckedChange={(v) => setTodos(!!v)}
              />
              <Label htmlFor="todos" className="cursor-pointer font-semibold">
                TODOS os usuários
              </Label>
            </div>
            <div className="max-h-44 overflow-y-auto space-y-1 pt-1">
              {emails.length === 0 && (
                <p className="text-xs text-muted-foreground">
                  Nenhum usuário aprovado encontrado.
                </p>
              )}
              {emails.map((u) => (
                <div key={u.email} className="flex items-center gap-2">
                  <Checkbox
                    id={`p-${u.email}`}
                    disabled={todos}
                    checked={todos || participantes.includes(u.email)}
                    onCheckedChange={() => toggleParticipante(u.email)}
                  />
                  <StatusDot status={u.user_status} />
                  <Label
                    htmlFor={`p-${u.email}`}
                    className={`cursor-pointer text-sm ${todos ? "opacity-50" : ""}`}
                  >
                    {u.full_name ? `${u.full_name} (${u.email})` : u.email}
                  </Label>
                </div>
              ))}
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? "Salvando..." : hasConflicts ? "Salvar mesmo assim" : "Salvar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}