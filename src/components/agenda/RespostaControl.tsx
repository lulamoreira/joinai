import { useState } from "react";
import { toast } from "sonner";
import { ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Compromisso } from "./utils";
import type { Presenca } from "./usePresencas";
import { canRespond, isInvolved, type Resposta } from "./meeting";

type Member = { email: string; full_name: string | null };

type Props = {
  compromisso: Compromisso;
  currentEmail: string;
  presencas: Presenca[];
  team: Member[];
  onResponder: (c: Compromisso, r: Resposta | null) => Promise<void>;
  /** Hides the summary line (used in the compact bell list). */
  compact?: boolean;
};

const OPCOES: { value: Resposta; label: string; on: string }[] = [
  { value: "vou", label: "Vou", on: "bg-holiday text-holiday-foreground border-holiday-border" },
  { value: "talvez", label: "Talvez", on: "bg-warning/20 text-foreground border-warning" },
  { value: "nao_vou", label: "Não vou", on: "bg-destructive/15 text-destructive border-destructive" },
];

export function RespostaControl({ compromisso: c, currentEmail, presencas, team, onResponder, compact }: Props) {
  const [expanded, setExpanded] = useState(false);
  const [busy, setBusy] = useState(false);
  const aberto = canRespond(c, Date.now());
  const envolvido = isInvolved(c, currentEmail);
  const mine = presencas.find((p) => p.compromisso_id === c.id && p.user_email === currentEmail);
  const minha = mine?.resposta ?? null;

  const nameOf = (email: string) => team.find((m) => m.email === email)?.full_name?.trim() || email;
  const esperados = Array.from(
    new Set([...(c.todos ? team.map((m) => m.email) : c.participantes), c.criado_por].filter(Boolean)),
  );
  const doEvento = presencas.filter((p) => p.compromisso_id === c.id && p.resposta);
  const grupo = (r: Resposta) => doEvento.filter((p) => p.resposta === r).map((p) => p.user_email);
  const vao = grupo("vou");
  const talvez = grupo("talvez");
  const naoVao = grupo("nao_vou");
  const responderam = new Set(doEvento.map((p) => p.user_email));
  const semResposta = esperados.filter((e) => !responderam.has(e));

  async function click(r: Resposta) {
    if (!aberto || busy) return;
    setBusy(true);
    try {
      await onResponder(c, minha === r ? null : r);
    } catch (e) {
      toast.error(`Erro ao responder: ${e instanceof Error ? e.message : "tente novamente"}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-2 space-y-1.5" onClick={(e) => e.stopPropagation()}>
      {envolvido && (
        <div className="flex items-center gap-1 flex-wrap" role="group" aria-label="Sua resposta">
          {OPCOES.map((o) => (
            <button
              key={o.value}
              type="button"
              disabled={!aberto || busy}
              aria-pressed={minha === o.value}
              onClick={() => void click(o.value)}
              className={cn(
                "text-[11px] px-2 py-0.5 rounded border border-border bg-card disabled:cursor-not-allowed",
                minha === o.value ? o.on : aberto ? "hover:border-primary/40" : "opacity-60",
              )}
            >
              {o.label}
            </button>
          ))}
        </div>
      )}
      {!compact && (
        <div>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="text-[11px] text-muted-foreground hover:text-foreground flex items-center gap-1"
          >
            ✔ {vao.length} {vao.length === 1 ? "vai" : "vão"} · ? {talvez.length} talvez · ✖ {naoVao.length}{" "}
            {naoVao.length === 1 ? "não vai" : "não vão"} · {semResposta.length} sem resposta
            {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
          {expanded && (
            <div className="mt-1 pl-2 border-l border-border text-[11px] text-muted-foreground space-y-1">
              {([
                ["✔ Vão", vao],
                ["? Talvez", talvez],
                ["✖ Não vão", naoVao],
                ["Sem resposta", semResposta],
              ] as const).map(([t, list]) => (
                <div key={t}>
                  <span className="font-medium">{t}:</span> {list.length ? list.map(nameOf).join(", ") : "—"}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
