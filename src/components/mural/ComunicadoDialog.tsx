import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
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
import { Textarea } from "@/components/ui/textarea";
import type { Comunicado } from "./useComunicados";
import { useInsertContext, useCanParticipate } from "@/lib/superAdmin";

type Props = {
  open: boolean;
  onClose: () => void;
  editing: Comunicado | null;
  currentEmail: string;
  onSaved: () => void;
};

export function ComunicadoDialog({
  open,
  onClose,
  editing,
  currentEmail,
  onSaved,
}: Props) {
  const [titulo, setTitulo] = useState("");
  const [conteudo, setConteudo] = useState("");
  const [saving, setSaving] = useState(false);
  const insertContext = useInsertContext();
  const { requireParticipation } = useCanParticipate();

  useEffect(() => {
    if (!open) return;
    setTitulo(editing?.titulo ?? "");
    setConteudo(editing?.conteudo ?? "");
  }, [open, editing]);

  async function save() {
    const t = titulo.trim();
    const c = conteudo.trim();
    if (!t || t.length > 100) {
      toast.error("Título de 1 a 100 caracteres");
      return;
    }
    if (!c || c.length > 1000) {
      toast.error("Conteúdo de 1 a 1000 caracteres");
      return;
    }
    if (!editing && !requireParticipation()) return;
    setSaving(true);
    if (editing) {
      const { error } = await supabase
        .from("comunicados")
        .update({ titulo: t, conteudo: c })
        .eq("id", editing.id);
      if (error) toast.error(error.message);
      else {
        toast.success("Comunicado atualizado");
        onSaved();
        onClose();
      }
    } else {
      const { error } = await supabase
        .from("comunicados")
        .insert({ titulo: t, conteudo: c, criado_por: currentEmail, ...insertContext });
      if (error) toast.error(error.message);
      else {
        toast.success("Comunicado publicado");
        onSaved();
        onClose();
      }
    }
    setSaving(false);
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {editing ? "Editar comunicado" : "Novo comunicado"}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>Título</Label>
            <Input
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              maxLength={100}
            />
            <p className="text-[11px] text-muted-foreground mt-1">
              {titulo.length}/100
            </p>
          </div>
          <div>
            <Label>Conteúdo</Label>
            <Textarea
              value={conteudo}
              onChange={(e) => setConteudo(e.target.value)}
              maxLength={1000}
              rows={6}
            />
            <p className="text-[11px] text-muted-foreground mt-1">
              {conteudo.length}/1000
            </p>
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button onClick={save} disabled={saving}>
            {saving ? "Salvando…" : "Salvar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}