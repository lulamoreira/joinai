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
import {
  Settings2,
  MailPlus,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
} from "lucide-react";
import { useRecados, type Recado } from "./useRecados";
import { useRecadoSettings, recadoCounts } from "./useRecadoSettings";
import { useAuth } from "@/lib/auth";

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
  const { items, sent, marcarLido, reload } = useRecados();
  const { user } = useAuth();
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [page, setPage] = useState(0);
  const [showSettings, setShowSettings] = useState(false);
  const [view, setView] = useState<"recebidos" | "enviados" | "conversas">(
    "recebidos",
  );
  const [openConversa, setOpenConversa] = useState<string | null>(null);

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

  const baseList = view === "enviados" ? sent : items;
  const filtered = useMemo(() => {
    if (view === "recebidos" && filter === "unread")
      return baseList.filter((r) => !r.lido_em);
    return baseList;
  }, [baseList, filter, view]);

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

  // Build conversations grouped by counterpart email
  const conversas = useMemo(() => {
    const myEmail = (user?.email ?? "").toLowerCase();
    const map = new Map<
      string,
      { email: string; nome: string | null; messages: Recado[] }
    >();
    function add(r: Recado, counterpartEmail: string, counterpartNome: string | null) {
      const key = counterpartEmail.toLowerCase();
      const cur = map.get(key) ?? {
        email: counterpartEmail,
        nome: counterpartNome,
        messages: [],
      };
      cur.messages.push(r);
      if (!cur.nome && counterpartNome) cur.nome = counterpartNome;
      map.set(key, cur);
    }
    items.forEach((r) => add(r, r.de_email, r.de_nome));
    sent.forEach((r) => add(r, r.para_email, null));
    const list = Array.from(map.values()).map((c) => {
      c.messages.sort(
        (a, b) =>
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
      );
      const naoLidos = c.messages.filter(
        (m) => m.de_email.toLowerCase() !== myEmail && !m.lido_em,
      ).length;
      const last = c.messages[c.messages.length - 1];
      return { ...c, naoLidos, last };
    });
    list.sort(
      (a, b) =>
        new Date(b.last.created_at).getTime() -
        new Date(a.last.created_at).getTime(),
    );
    return list;
  }, [items, sent, user?.email]);

  const conversaAtiva =
    openConversa != null
      ? conversas.find((c) => c.email.toLowerCase() === openConversa.toLowerCase())
      : null;

  function responderConversa(email: string) {
    onClose();
    setTimeout(() => {
      window.dispatchEvent(
        new CustomEvent("hub:recado-resolve-recipient", {
          detail: { email, respostaDe: null },
        }),
      );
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
        ) : conversaAtiva ? (
          <ConversaThread
            conversa={conversaAtiva}
            myEmail={(user?.email ?? "").toLowerCase()}
            onBack={() => setOpenConversa(null)}
            onResponder={() => responderConversa(conversaAtiva.email)}
          />
        ) : (
          <>
            <div className="flex items-center gap-1 mb-3 border-b border-border">
              {(["recebidos", "enviados", "conversas"] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => {
                    setView(v);
                    setPage(0);
                  }}
                  className={`px-3 py-1.5 text-xs font-medium capitalize border-b-2 -mb-px transition-colors ${
                    view === v
                      ? "border-primary text-foreground"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {v === "recebidos"
                    ? `Recebidos (${items.length})`
                    : v === "enviados"
                      ? `Enviados (${sent.length})`
                      : `Conversas (${conversas.length})`}
                </button>
              ))}
            </div>

            {view === "recebidos" && (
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
            )}

            {view === "conversas" ? (
              conversas.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  Nenhuma conversa ainda.
                </p>
              ) : (
                <ul className="space-y-1">
                  {conversas.map((c) => (
                    <li key={c.email}>
                      <button
                        type="button"
                        onClick={() => setOpenConversa(c.email)}
                        className="w-full text-left rounded-md border border-border p-3 hover:bg-accent transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium truncate">
                            {c.nome ?? c.email}
                          </span>
                          <span className="text-[10px] text-muted-foreground shrink-0">
                            {fmt(c.last.created_at)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 mt-1">
                          <p className="text-xs text-muted-foreground truncate flex-1">
                            {c.last.de_email.toLowerCase() ===
                            (user?.email ?? "").toLowerCase()
                              ? "Você: "
                              : ""}
                            {c.last.conteudo}
                          </p>
                          {c.naoLidos > 0 && (
                            <Badge className="text-[10px] py-0 px-1.5 shrink-0">
                              {c.naoLidos}
                            </Badge>
                          )}
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )
            ) : filtered.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                {view === "enviados"
                  ? "Você ainda não enviou nenhum recado."
                  : "Nenhum recado."}
              </p>
            ) : (
              <ul className="space-y-2">
                {pageItems.map((r) => (
                  <RecadoRow
                    key={r.id}
                    recado={r}
                    direction={view === "enviados" ? "sent" : "received"}
                  />
                ))}
              </ul>
            )}

            {view !== "conversas" && totalPages > 1 && (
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

function RecadoRow({
  recado,
  direction,
}: {
  recado: Recado;
  direction: "sent" | "received";
}) {
  const isUnread = !recado.lido_em;
  const isResposta = !!recado.resposta_de;
  const isSent = direction === "sent";
  return (
    <li
      className={`rounded-md border p-3 text-sm ${
        isUnread && !isSent
          ? "border-primary/40 bg-primary/5"
          : "border-border bg-card"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-medium truncate">
              {isSent
                ? `Para: ${recado.para_email}`
                : (recado.de_nome ?? recado.de_email)}
            </span>
            {isResposta && (
              <Badge variant="outline" className="text-[10px] py-0 px-1.5">
                resposta
              </Badge>
            )}
            {isSent ? (
              <Badge
                variant={recado.lido_em ? "secondary" : "outline"}
                className="text-[10px] py-0 px-1.5"
              >
                {recado.lido_em ? "lido pelo destinatário" : "não lido"}
              </Badge>
            ) : (
              <Badge
                variant={isUnread ? "default" : "secondary"}
                className="text-[10px] py-0 px-1.5"
              >
                {isUnread ? "não lido" : "lido"}
              </Badge>
            )}
          </div>
          <p className="text-[11px] text-muted-foreground">
            {isSent ? recado.para_email : recado.de_email} ·{" "}
            {fmt(recado.created_at)}
          </p>
        </div>
      </div>
      <p className="mt-2 whitespace-pre-wrap text-sm text-foreground/90">
        {recado.conteudo}
      </p>
    </li>
  );
}

function ConversaThread({
  conversa,
  myEmail,
  onBack,
  onResponder,
}: {
  conversa: { email: string; nome: string | null; messages: Recado[] };
  myEmail: string;
  onBack: () => void;
  onResponder: () => void;
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <Button size="sm" variant="ghost" onClick={onBack}>
          <ArrowLeft className="w-4 h-4 mr-1" />
          Voltar
        </Button>
        <div className="text-sm font-medium truncate">
          {conversa.nome ?? conversa.email}
        </div>
        <Button size="sm" onClick={onResponder}>
          <MailPlus className="w-4 h-4 mr-1" />
          Responder
        </Button>
      </div>
      <div className="space-y-2 max-h-[55vh] overflow-y-auto pr-1">
        {conversa.messages.map((m) => {
          const mine = m.de_email.toLowerCase() === myEmail;
          return (
            <div
              key={m.id}
              className={`flex ${mine ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${
                  mine
                    ? "bg-primary text-primary-foreground rounded-br-sm"
                    : "bg-muted text-foreground rounded-bl-sm"
                }`}
              >
                <p className="whitespace-pre-wrap">{m.conteudo}</p>
                <p
                  className={`text-[10px] mt-1 ${
                    mine
                      ? "text-primary-foreground/70"
                      : "text-muted-foreground"
                  }`}
                >
                  {fmt(m.created_at)}
                  {mine && (m.lido_em ? " · lido" : " · enviado")}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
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
