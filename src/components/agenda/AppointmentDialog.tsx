import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { z } from "zod";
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
import { Checkbox } from "@/components/ui/checkbox";
import {
  combineDateTime,
  toLocalDateInput,
  toLocalTimeInput,
  type Compromisso,
} from "./utils";

const Schema = z.object({
  titulo: z.string().trim().min(1, "Título obrigatório").max(120),
  descricao: z.string().trim().max(2000).optional(),
  data: z.string().min(1, "Data obrigatória"),
  hora: z.string().min(1, "Hora obrigatória"),
});

type Props = {
  open: boolean;
  onClose: () => void;
  initialDate?: Date | null;
  editing?: Compromisso | null;
  onSave: (input: {
    titulo: string;
    descricao: string | null;
    data_hora: string;
    participantes: string[];
    todos: boolean;
  }) => Promise<boolean>;
};

export function AppointmentDialog({
  open,
  onClose,
  initialDate,
  editing,
  onSave,
}: Props) {
  const [titulo, setTitulo] = useState("");
  const [descricao, setDescricao] = useState("");
  const [data, setData] = useState("");
  const [hora, setHora] = useState("09:00");
  const [todos, setTodos] = useState(false);
  const [participantes, setParticipantes] = useState<string[]>([]);
  const [emails, setEmails] = useState<{ email: string; full_name: string | null }[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    (async () => {
      const { data } = await supabase
        .from("profiles")
        .select("email, full_name")
        .eq("status", "approved")
        .order("full_name", { ascending: true });
      setEmails((data ?? []) as any);
    })();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    if (editing) {
      const d = new Date(editing.data_hora);
      setTitulo(editing.titulo);
      setDescricao(editing.descricao ?? "");
      setData(toLocalDateInput(d));
      setHora(toLocalTimeInput(d));
      setTodos(editing.todos);
      setParticipantes(editing.participantes ?? []);
    } else {
      setTitulo("");
      setDescricao("");
      setData(initialDate ? toLocalDateInput(initialDate) : "");
      setHora("09:00");
      setTodos(false);
      setParticipantes([]);
    }
  }, [open, editing, initialDate]);

  function toggleParticipante(email: string) {
    setParticipantes((prev) =>
      prev.includes(email) ? prev.filter((e) => e !== email) : [...prev, email],
    );
  }

  async function handleSave() {
    const parsed = Schema.safeParse({ titulo, descricao, data, hora });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Dados inválidos");
      return;
    }
    let iso: string;
    try {
      iso = combineDateTime(data, hora);
    } catch {
      toast.error("Data/hora inválida");
      return;
    }
    setSaving(true);
    const ok = await onSave({
      titulo: titulo.trim(),
      descricao: descricao.trim() || null,
      data_hora: iso,
      participantes: todos ? [] : participantes,
      todos,
    });
    setSaving(false);
    if (ok) onClose();
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {editing ? "Editar compromisso" : "Novo compromisso"}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>Título</Label>
            <Input
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              maxLength={120}
              placeholder="Reunião, lembrete..."
            />
          </div>
          <div>
            <Label>Descrição</Label>
            <Textarea
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              maxLength={2000}
              rows={3}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Data</Label>
              <Input
                type="date"
                value={data}
                onChange={(e) => setData(e.target.value)}
              />
            </div>
            <div>
              <Label>Hora</Label>
              <Input
                type="time"
                value={hora}
                onChange={(e) => setHora(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-2 border border-border rounded-md p-3">
            <div className="flex items-center gap-2">
              <Checkbox
                id="todos"
                checked={todos}
                onCheckedChange={(v) => setTodos(!!v)}
              />
              <Label htmlFor="todos" className="cursor-pointer font-semibold">
                TODOS os usuários
              </Label>
            </div>
            <div className="max-h-44 overflow-y-auto space-y-1 pt-1">
              {emails.length === 0 && (
                <p className="text-xs text-muted-foreground">
                  Nenhum usuário aprovado encontrado.
                </p>
              )}
              {emails.map((u) => (
                <div key={u.email} className="flex items-center gap-2">
                  <Checkbox
                    id={`p-${u.email}`}
                    disabled={todos}
                    checked={todos || participantes.includes(u.email)}
                    onCheckedChange={() => toggleParticipante(u.email)}
                  />
                  <Label
                    htmlFor={`p-${u.email}`}
                    className={`cursor-pointer text-sm ${todos ? "opacity-50" : ""}`}
                  >
                    {u.full_name ? `${u.full_name} (${u.email})` : u.email}
                  </Label>
                </div>
              ))}
            </div>
          </div>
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