import { AgendaExportMenu } from "../AgendaExportMenu";
import { ConflictIndicator } from "../ConflictIndicator";
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { MeetingInfo } from "../MeetingInfo";
import { RespostaControl } from "../RespostaControl";
import { PresencaControl } from "../PresencaControl";
import { formatRangeBR, type Compromisso } from "../utils";
import { itemStatus } from "../todayPanel";
import type { DetailsContext } from "./types";
export interface AppointmentDetailsProps extends DetailsContext {
  item: Compromisso;
  highlighted?: boolean;
  compact?: boolean;
}
export function AppointmentDetails({
  item: c,
  allItems = [],
  currentEmail,
  team,
  presence,
  onEdit,
  onDelete,
  highlighted,
  compact,
}: AppointmentDetailsProps) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (highlighted) ref.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [highlighted]);
  const names = c.participantes.map((e) => team.find((m) => m.email === e)?.full_name?.trim() || e);
  return (
    <article
      ref={ref}
      className={cn(
        "py-3 border-b border-border min-w-0",
        highlighted && "bg-primary/10 ring-1 ring-inset ring-primary px-2",
        itemStatus(c, Date.now()) === "ended" && "opacity-60",
      )}
    >
      <div className="flex items-start gap-2 justify-between">
        <div className="min-w-0">
          <div className="text-xs text-muted-foreground">{formatRangeBR(c)}<ConflictIndicator item={c} items={allItems} email={currentEmail} teamEmails={team.map(m => m.email)} presencas={presence.items} /></div>
          <h4 className="font-semibold text-sm break-words">
            {c.recorrencia_grupo && <span title="Recorrente">🔁 </span>}
            {c.titulo}
          </h4>
        </div>
        {c.criado_por === currentEmail && (
          <div className="flex gap-1 shrink-0">
            <Button
              size="sm"
              variant="ghost"
              className="h-7 px-2 text-xs"
              onClick={() => onEdit(c)}
            >
              Editar
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-7 px-2 text-xs text-destructive"
              onClick={() => onDelete(c)}
            >
              Excluir
            </Button>
          </div>
        )}
      </div>
      {!compact && c.descricao && (
        <p className="text-xs text-muted-foreground whitespace-pre-wrap mt-1">{c.descricao}</p>
      )}
      {!compact && (
        <p className="text-xs text-muted-foreground mt-1">
          {c.todos
            ? "Todos"
            : `${names.slice(0, 2).join(", ")}${names.length > 2 ? ` +${names.length - 2}` : ""}` ||
              "—"}
        </p>
      )}
      <MeetingInfo compromisso={c} />
      <AgendaExportMenu item={c} items={allItems} team={team} />
      <RespostaControl
        compromisso={c}
        currentEmail={currentEmail}
        presencas={presence.items}
        team={team}
        compact={compact}
        onResponder={(cc, r) => presence.responder(cc.id, currentEmail, r)}
      />
      {!compact && (
        <PresencaControl
          compromisso={c}
          currentEmail={currentEmail}
          presencas={presence.items}
          totalParticipantes={c.todos ? team.length : c.participantes.length}
          onToggle={async (cc) => {
            try {
              await presence.toggle(
                cc.id,
                currentEmail,
                presence.items.find(
                  (p) => p.compromisso_id === cc.id && p.user_email === currentEmail,
                ),
              );
            } catch {
              toast.error("Não foi possível confirmar presença");
            }
          }}
        />
      )}
    </article>
  );
}
