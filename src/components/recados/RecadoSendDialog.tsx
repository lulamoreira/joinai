import { useEffect, useMemo, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { useTeamPresence } from "@/components/team/useTeamPresence";
import { enviarRecado } from "./useRecados";

type Props = {
  open: boolean;
  onClose: () => void;
  fixedRecipient?: {
    user_id: string;
    email: string;
    full_name: string | null;
  } | null;
  respostaDe?: string | null;
};

export function RecadoSendDialog({
  open,
  onClose,
  fixedRecipient,
  respostaDe,
}: Props) {
  const { user } = useAuth();
  const { members } = useTeamPresence();
  const [paraId, setParaId] = useState<string>("");
  const [busca, setBusca] = useState("");
  const [conteudo, setConteudo] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setConteudo("");
    setBusca("");
    setParaId(fixedRecipient?.user_id ?? "");
  }, [open, fixedRecipient]);

  const opcoes = useMemo(() => {
    const q = busca.trim().toLowerCase();
    const list = members.filter((m) => m.email !== user?.email);
    if (!q) return list;
    return list.filter(
      (m) =>
        (m.full_name ?? "").toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q),
    );
  }, [members, busca, user?.email]);

  const destinatario =
    fixedRecipient ??
    members.find((m) => m.user_id === paraId) ??
    null;

  async function send() {
    if (!user) return;
    if (!destinatario) {
      toast.error("Escolha um destinatário");
      return;
    }
    const txt = conteudo.trim();
    if (txt.length < 1) {
      toast.error("Digite o recado");
      return;
    }
    if (txt.length > 1000) {
      toast.error("Máximo de 1000 caracteres");
      return;
    }
    setBusy(true);
    const { error } = await enviarRecado({
      de_email: user.email!,
      de_nome:
        (user.user_metadata as { full_name?: string } | null)?.full_name ??
        null,
      para_user_id: destinatario.user_id,
      para_email: destinatario.email,
      conteudo: txt,
      resposta_de: respostaDe ?? null,
    });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(
      `Recado enviado para ${destinatario.full_name ?? destinatario.email}`,
    );
    onClose();
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {respostaDe ? "💬 Responder recado" : "💬 Recado rápido"}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          {fixedRecipient ? (
            <div className="text-sm">
              Para:{" "}
              <span className="font-medium">
                {fixedRecipient.full_name ?? fixedRecipient.email}
              </span>
            </div>
          ) : (
            <div className="space-y-1.5">
              <Label>Destinatário</Label>
              <Input
                placeholder="Buscar por nome ou email…"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
              />
              <div className="max-h-40 overflow-y-auto border border-border rounded-md divide-y divide-border">
                {opcoes.length === 0 ? (
                  <p className="text-xs text-muted-foreground p-2 text-center">
                    Nenhum membro encontrado
                  </p>
                ) : (
                  opcoes.map((m) => (
                    <button
                      key={m.user_id}
                      type="button"
                      onClick={() => setParaId(m.user_id)}
                      className={`w-full text-left px-2 py-1.5 text-sm hover:bg-accent ${
                        paraId === m.user_id ? "bg-accent" : ""
                      }`}
                    >
                      <div className="font-medium">
                        {m.full_name ?? m.email}
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        {m.email}
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
          <div className="space-y-1.5">
            <Label>Recado</Label>
            <Textarea
              value={conteudo}
              onChange={(e) => setConteudo(e.target.value)}
              placeholder="Escreva uma mensagem rápida…"
              rows={4}
              maxLength={1000}
            />
            <p className="text-[11px] text-muted-foreground text-right">
              {conteudo.length}/1000
            </p>
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancelar
          </Button>
          <Button onClick={send} disabled={busy}>
            {busy ? "Enviando…" : "Enviar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}