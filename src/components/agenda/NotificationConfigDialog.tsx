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

  useEffect(() => {
    if (open) setDays(initialDays);
  }, [open, initialDays]);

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