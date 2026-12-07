import { Button } from "@/components/ui/button";
import type { Compromisso } from "./utils";
import { isJoinHighlighted } from "./meeting";

type Props = { compromisso: Pick<Compromisso, "local" | "link_reuniao" | "data_hora" | "data_hora_fim"> };

/** "📍 local" + "Entrar" button (highlighted near/during the meeting). */
export function MeetingInfo({ compromisso: c }: Props) {
  if (!c.local && !c.link_reuniao) return null;
  const highlighted = isJoinHighlighted(c, Date.now());
  return (
    <div className="flex items-center gap-2 flex-wrap mt-1">
      {c.local && <span className="text-xs text-muted-foreground">📍 {c.local}</span>}
      {c.link_reuniao && (
        <Button asChild size="sm" variant={highlighted ? "default" : "outline"} className="h-6 px-2 text-xs">
          <a href={c.link_reuniao} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>
            Entrar
          </a>
        </Button>
      )}
    </div>
  );
}
