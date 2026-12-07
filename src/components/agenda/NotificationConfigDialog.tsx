import { useEffect, useState } from "react";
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

type Props = {
  open: boolean;
  onClose: () => void;
  initialDays: number;
  onSave: (days: number) => Promise<boolean>;
};

export function NotificationConfigDialog({
  open,
  onClose,
  initialDays,
  onSave,
}: Props) {
  const [days, setDays] = useState<number>(initialDays);
  const [saving, setSaving] = useState(false);
  // "unsupported" | NotificationPermission; read only in the browser.
  const [perm, setPerm] = useState<NotificationPermission | "unsupported" | null>(null);

  useEffect(() => {
    if (open) setDays(initialDays);
  }, [open, initialDays]);

  useEffect(() => {
    if (!open || typeof window === "undefined") return;
    setPerm("Notification" in window ? Notification.permission : "unsupported");
  }, [open]);

  async function ativar() {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    try {
      const r = await Notification.requestPermission();
      setPerm(r);
    } catch {
      setPerm(Notification.permission);
    }
  }

  async function handleSave() {
    setSaving(true);
    const ok = await onSave(days);
    setSaving(false);
    if (ok) onClose();
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Configurar avisos</DialogTitle>
        </DialogHeader>
        <div className="space-y-2">
          <Label>Avisar com quantos dias de antecedência?</Label>
          <Input
            type="number"
            min={1}
            max={30}
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
          />
        </div>
        <div className="space-y-2 border-t border-border pt-3">
          <Label>Lembretes no navegador</Label>
          {perm === "unsupported" ? (
            <p className="text-xs text-muted-foreground">
              Seu navegador não suporta notificações; os lembretes aparecem só dentro do app
            </p>
          ) : perm ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm">
                  {perm === "granted" ? "Ativado" : perm === "denied" ? "Bloqueado" : "Não ativado"}
                </span>
                {perm === "default" && (
                  <Button size="sm" variant="outline" onClick={() => void ativar()}>
                    Ativar
                  </Button>
                )}
              </div>
              {perm === "denied" && (
                <p className="text-xs text-muted-foreground">
                  Libere as notificações deste site nas configurações do navegador (ícone do cadeado ao lado do endereço)
                </p>
              )}
            </>
          ) : null}
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? "Salvando..." : "Salvar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}