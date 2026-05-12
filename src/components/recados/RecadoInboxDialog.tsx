import { useEffect, useMemo, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Settings2, MailPlus, ChevronLeft, ChevronRight } from "lucide-react";
import { useRecados, type Recado } from "./useRecados";
import { useRecadoSettings, recadoCounts } from "./useRecadoSettings";

type Props = { open: boolean; onClose: () => void };

const PAGE_SIZE = 8;

function fmt(ts: string) {
  try {
    const d = new Date(ts);
    const today = new Date();
    const sameDay =
      d.getFullYear() === today.getFullYear() &&
      d.getMonth() === today.getMonth() &&
      d.getDate() === today.getDate();
    return sameDay
      ? d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
      : d.toLocaleString("pt-BR", {
          day: "2-digit",
          month: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
        });
  } catch {
    return ts;
  }
}

export function RecadoInboxDialog({ open, onClose }: Props) {
  const { items, marcarLido, reload } = useRecados();
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [page, setPage] = useState(0);
  const [showSettings, setShowSettings] = useState(false);

  // On open: mark all currently unread recados as read (zera o badge)
  useEffect(() => {
    if (!open) return;
    const unread = items.filter((r) => !r.lido_em);
    if (unread.length === 0) return;
    (async () => {
      await Promise.all(unread.map((r) => marcarLido(r.id)));
      reload();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const filtered = useMemo(() => {
    if (filter === "unread") return items.filter((r) => !r.lido_em);
    return items;
  }, [items, filter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const pageItems = filtered.slice(
    safePage * PAGE_SIZE,
    safePage * PAGE_SIZE + PAGE_SIZE,
  );

  function novoRecado() {
    onClose();
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent("hub:recado-send"));
    }, 50);
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between gap-2 pr-6">
            <span>💬 Recados</span>
            <div className="flex items-center gap-1">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setShowSettings((v) => !v)}
                title="Configurações"
              >
                <Settings2 className="w-4 h-4" />
              </Button>
              <Button size="sm" onClick={novoRecado}>
                <MailPlus className="w-4 h-4 mr-1" />
                Novo
              </Button>
            </div>
          </DialogTitle>
        </DialogHeader>

        {showSettings ? (
          <RecadoSettingsPanel onClose={() => setShowSettings(false)} />
        ) : (
          <>
            <div className="flex items-center gap-2 mb-3">
              <Button
                size="sm"
                variant={filter === "all" ? "default" : "outline"}
                onClick={() => {
                  setFilter("all");
                  setPage(0);
                }}
              >
                Todos ({items.length})
              </Button>
              <Button
                size="sm"
                variant={filter === "unread" ? "default" : "outline"}
                onClick={() => {
                  setFilter("unread");
                  setPage(0);
                }}
              >
                Não lidos ({items.filter((r) => !r.lido_em).length})
              </Button>
            </div>

            {filtered.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                Nenhum recado.
              </p>
            ) : (
              <ul className="space-y-2">
                {pageItems.map((r) => (
                  <RecadoRow key={r.id} recado={r} />
                ))}
              </ul>
            )}

            {totalPages > 1 && (
              <div className="flex items-center justify-between mt-3 text-xs text-muted-foreground">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  disabled={safePage === 0}
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <span>
                  Página {safePage + 1} de {totalPages}
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                  disabled={safePage >= totalPages - 1}
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function RecadoRow({ recado }: { recado: Recado }) {
  const isUnread = !recado.lido_em;
  const isResposta = !!recado.resposta_de;
  return (
    <li
      className={`rounded-md border p-3 text-sm ${
        isUnread
          ? "border-primary/40 bg-primary/5"
          : "border-border bg-card"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-medium truncate">
              {recado.de_nome ?? recado.de_email}
            </span>
            {isResposta && (
              <Badge variant="outline" className="text-[10px] py-0 px-1.5">
                resposta
              </Badge>
            )}
            <Badge
              variant={isUnread ? "default" : "secondary"}
              className="text-[10px] py-0 px-1.5"
            >
              {isUnread ? "não lido" : "lido"}
            </Badge>
          </div>
          <p className="text-[11px] text-muted-foreground">
            {recado.de_email} · {fmt(recado.created_at)}
          </p>
        </div>
      </div>
      <p className="mt-2 whitespace-pre-wrap text-sm text-foreground/90">
        {recado.conteudo}
      </p>
    </li>
  );
}

function RecadoSettingsPanel({ onClose }: { onClose: () => void }) {
  const { settings, update } = useRecadoSettings();
  return (
    <div className="space-y-4 py-2">
      <p className="text-xs text-muted-foreground">
        Configure quais recados aparecem no contador do botão 💬 e como você
        é avisado quando chegam novos.
      </p>
      <div className="space-y-3 rounded-md border border-border p-3">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Tipos contados no badge
        </p>
        <div className="flex items-center justify-between">
          <Label className="text-sm">📬 Recados originais</Label>
          <Switch
            checked={settings.contarOriginais}
            onCheckedChange={(v) => update({ contarOriginais: v })}
          />
        </div>
        <div className="flex items-center justify-between">
          <Label className="text-sm">↩️ Respostas a recados</Label>
          <Switch
            checked={settings.contarRespostas}
            onCheckedChange={(v) => update({ contarRespostas: v })}
          />
        </div>
      </div>

      <div className="space-y-3 rounded-md border border-border p-3">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Notificações
        </p>
        <div className="flex items-center justify-between">
          <Label className="text-sm">🔔 Toast ao chegar novo recado</Label>
          <Switch
            checked={settings.toastNovoRecado}
            onCheckedChange={(v) => update({ toastNovoRecado: v })}
          />
        </div>
      </div>

      <Button variant="outline" className="w-full" onClick={onClose}>
        Voltar para a lista
      </Button>
    </div>
  );
}

export { recadoCounts };
