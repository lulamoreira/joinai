import { useCallback, useEffect, useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useRecados, type Recado } from "./useRecados";
import { RecadoSendDialog } from "./RecadoSendDialog";
import { useAuth } from "@/lib/auth";
import { useTeamPresence } from "@/components/team/useTeamPresence";
import { toast } from "sonner";
import { useRecadoSettings, recadoCounts } from "./useRecadoSettings";

function fmt(ts: string) {
  try {
    return new Date(ts).toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return ts;
  }
}

export function RecadosHost() {
  const { user } = useAuth();
  const { items, marcarLido } = useRecados();
  const { settings } = useRecadoSettings();
  const seenRef = useRef<Set<string>>(new Set());
  const [queue, setQueue] = useState<Recado[]>([]);
  const [sendOpen, setSendOpen] = useState(false);
  const [sendTo, setSendTo] = useState<{
    user_id: string;
    email: string;
    full_name: string | null;
  } | null>(null);
  const [respostaDe, setRespostaDe] = useState<string | null>(null);
  const initializedRef = useRef(false);

  // Auto-popup + toast on new unread recados (after first load)
  useEffect(() => {
    if (!user) return;
    const unread = items.filter((r) => !r.lido_em);
    if (!initializedRef.current) {
      // First load: seed seen so we don't bombard old unread on mount
      unread.forEach((r) => seenRef.current.add(r.id));
      initializedRef.current = true;
      return;
    }
    const novos = unread.filter((r) => !seenRef.current.has(r.id));
    if (novos.length > 0) {
      novos.forEach((r) => seenRef.current.add(r.id));
      if (settings.toastNovoRecado) {
        novos.filter((r) => recadoCounts(r, settings)).forEach((r) => {
          toast(`💬 Novo recado de ${r.de_nome ?? r.de_email}`, {
            description:
              r.conteudo.length > 90
                ? r.conteudo.slice(0, 90) + "…"
                : r.conteudo,
            action: {
              label: "Abrir",
              onClick: () =>
                window.dispatchEvent(
                  new CustomEvent("hub:recado-open-inbox"),
                ),
            },
          });
        });
      }
    }
  }, [items, user, settings]);

  // Listen to global event to open send dialog and read dialog
  useEffect(() => {
    function openSend(e: Event) {
      const detail = (e as CustomEvent).detail as {
        to?: { user_id: string; email: string; full_name: string | null };
        respostaDe?: string;
      } | undefined;
      setSendTo(detail?.to ?? null);
      setRespostaDe(detail?.respostaDe ?? null);
      setSendOpen(true);
    }
    function openRead(e: Event) {
      const detail = (e as CustomEvent).detail as { id?: string } | undefined;
      if (!detail?.id) return;
      const recado = items.find((r) => r.id === detail.id);
      if (recado) setQueue((q) => [recado, ...q.filter((x) => x.id !== recado.id)]);
    }
    window.addEventListener("hub:recado-send", openSend);
    window.addEventListener("hub:recado-open", openRead);
    return () => {
      window.removeEventListener("hub:recado-send", openSend);
      window.removeEventListener("hub:recado-open", openRead);
    };
  }, [items]);

  const current = queue[0] ?? null;

  const close = useCallback(async () => {
    if (!current) return;
    if (!current.lido_em) await marcarLido(current.id);
    setQueue((q) => q.slice(1));
  }, [current, marcarLido]);

  const responder = useCallback(async () => {
    if (!current) return;
    if (!current.lido_em) await marcarLido(current.id);
    setSendTo({
      user_id: "", // unknown, we only have email/nome
      email: current.de_email,
      full_name: current.de_nome,
    });
    setRespostaDe(current.id);
    // Need user_id — fetch it from team members via event payload pattern.
    // We dispatch the open-send event so the host (this) can resolve later if needed.
    // For correctness we open send dialog with email; but RecadoSendDialog requires user_id.
    // We resolve user_id via a window helper event.
    window.dispatchEvent(
      new CustomEvent("hub:recado-resolve-recipient", {
        detail: { email: current.de_email, respostaDe: current.id },
      }),
    );
    setQueue((q) => q.slice(1));
  }, [current, marcarLido]);

  return (
    <>
      <Dialog open={!!current} onOpenChange={(v) => !v && close()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>💬 Recado de {current?.de_nome ?? current?.de_email}</DialogTitle>
          </DialogHeader>
          {current && (
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">
                {current.de_email} · {fmt(current.created_at)}
              </p>
              <div className="rounded-md border border-border bg-muted/40 p-3 whitespace-pre-wrap text-sm">
                {current.conteudo}
              </div>
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={close}>
              Fechar
            </Button>
            <Button onClick={responder}>Responder</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <RecipientResolverBridge
        onResolved={(to, rid) => {
          setSendTo(to);
          setRespostaDe(rid);
          setSendOpen(true);
        }}
      />

      <RecadoSendDialog
        open={sendOpen}
        onClose={() => {
          setSendOpen(false);
          setSendTo(null);
          setRespostaDe(null);
        }}
        fixedRecipient={sendTo && sendTo.user_id ? sendTo : null}
        respostaDe={respostaDe}
      />
    </>
  );
}

function RecipientResolverBridge({
  onResolved,
}: {
  onResolved: (
    to: { user_id: string; email: string; full_name: string | null },
    respostaDe: string | null,
  ) => void;
}) {
  const { members } = useTeamPresence();
  const membersRef = useRef(members);
  membersRef.current = members;

  useEffect(() => {
    function handler(e: Event) {
      const detail = (e as CustomEvent).detail as {
        email?: string;
        respostaDe?: string | null;
      };
      if (!detail?.email) return;
      const m = membersRef.current.find(
        (x) => x.email.toLowerCase() === detail.email!.toLowerCase(),
      );
      if (m) {
        onResolved(
          { user_id: m.user_id, email: m.email, full_name: m.full_name },
          detail.respostaDe ?? null,
        );
      }
    }
    window.addEventListener("hub:recado-resolve-recipient", handler);
    return () =>
      window.removeEventListener("hub:recado-resolve-recipient", handler);
  }, [onResolved]);

  return null;
}