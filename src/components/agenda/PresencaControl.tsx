import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import {
  type Presenca,
  getPresenca,
  getConfirmados,
} from "./usePresencas";
import type { Compromisso } from "./utils";
import { isUserConcerned } from "./utils";
import { canConfirm } from "./usePresencas";

type Props = {
  compromisso: Compromisso;
  currentEmail: string;
  presencas: Presenca[];
  onToggle: (c: Compromisso) => void | Promise<void>;
  totalParticipantes: number;
  compact?: boolean;
};

export function PresencaControl({
  compromisso,
  currentEmail,
  presencas,
  onToggle,
  totalParticipantes,
  compact,
}: Props) {
  const [expanded, setExpanded] = useState(false);
  if (!canConfirm(compromisso.data_hora)) return null;
  const isParticipant = isUserConcerned(compromisso, currentEmail);
  const mine = getPresenca(presencas, compromisso.id, currentEmail);
  const confirmados = getConfirmados(presencas, compromisso.id);
  const total = totalParticipantes;

  if (compact) {
    if (!isParticipant) return null;
    const confirmed = !!mine?.confirmado;
    return (
      <Button
        size="icon"
        variant={confirmed ? "default" : "outline"}
        className={confirmed ? "h-7 w-7 bg-holiday text-holiday-foreground hover:bg-holiday/80" : "h-7 w-7"}
        title={confirmed ? "Você confirmou presença" : "Confirmar presença"}
        onClick={(e) => {
          e.stopPropagation();
          onToggle(compromisso);
        }}
      >
        <Check className="w-3.5 h-3.5" />
      </Button>
    );
  }

  return (
    <div className="mt-2 space-y-1.5">
      {isParticipant && (
        <div className="flex items-center gap-2 flex-wrap">
          {mine?.confirmado ? (
            <>
              <Button
                size="sm"
                className="bg-holiday text-holiday-foreground hover:bg-holiday/80 h-7"
                onClick={() => onToggle(compromisso)}
              >
                ✅ Participei
              </Button>
              {mine.confirmed_at && (
                <span className="text-[11px] text-muted-foreground">
                  confirmado às{" "}
                  {new Date(mine.confirmed_at).toLocaleTimeString("pt-BR", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              )}
            </>
          ) : (
            <Button
              size="sm"
              variant="outline"
              className="h-7"
              onClick={() => onToggle(compromisso)}
            >
              Confirmar presença
            </Button>
          )}
        </div>
      )}
      <div>
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="text-[11px] text-muted-foreground hover:text-foreground flex items-center gap-1"
        >
          {confirmados.length} de {total} participante
          {total === 1 ? "" : "s"} confirmaram
          {expanded ? (
            <ChevronUp className="w-3 h-3" />
          ) : (
            <ChevronDown className="w-3 h-3" />
          )}
        </button>
        {expanded && (
          <ul className="mt-1 pl-2 border-l border-border text-[11px] text-muted-foreground space-y-0.5">
            {confirmados.length === 0 ? (
              <li>Ninguém confirmou ainda.</li>
            ) : (
              confirmados.map((p) => <li key={p.id}>{p.user_email}</li>)
            )}
          </ul>
        )}
      </div>
    </div>
  );
}