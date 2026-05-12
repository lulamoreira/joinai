import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Prioridade, Tarefa, TarefaInput } from "./useTarefas";
import type { TeamMember } from "@/components/team/useTeamPresence";

type Props = {
  open: boolean;
  onClose: () => void;
  editing: Tarefa | null;
  team: TeamMember[];
  initialDate?: Date | null;
  onSave: (input: TarefaInput) => Promise<boolean>;
  onUpdate: (id: string, patch: Partial<Tarefa>) => Promise<boolean>;
};

function toLocalDateInput(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${dd}`;
}
function toLocalTimeInput(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}
function combine(date: string, time: string): string | null {
  if (!date) return null;
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = (time || "09:00").split(":").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1, hh ?? 9, mm ?? 0, 0, 0).toISOString();
}

export function TarefaDialog({
  open,
  onClose,
  editing,
  team,
  initialDate,
  onSave,
  onUpdate,
}: Props) {
  const [titulo, setTitulo] = useState("");
  const [descricao, setDescricao] = useState("");
  const [prazoData, setPrazoData] = useState("");
  const [prazoHora, setPrazoHora] = useState("");
  const [prioridade, setPrioridade] = useState<Prioridade>("media");
  const [responsavel, setResponsavel] = useState<string>("none");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setTitulo(editing.titulo);
      setDescricao(editing.descricao ?? "");
      setPrazoData(toLocalDateInput(editing.prazo));
      setPrazoHora(toLocalTimeInput(editing.prazo));
      setPrioridade(editing.prioridade);
      setResponsavel(editing.responsavel_email ?? "none");
    } else {
      setTitulo("");
      setDescricao("");
      setPrazoData(initialDate ? toLocalDateInput(initialDate.toISOString()) : "");
      setPrazoHora("");
      setPrioridade("media");
      setResponsavel("none");
    }
  }, [open, editing, initialDate]);

  async function handleSubmit() {
    if (!titulo.trim()) return;
    setSaving(true);
    const payload: TarefaInput = {
      titulo: titulo.trim(),
      descricao: descricao.trim() || null,
      prazo: combine(prazoData, prazoHora),
      prioridade,
      responsavel_email: responsavel === "none" ? null : responsavel,
    };
    let ok = false;
    if (editing) {
      ok = await onUpdate(editing.id, payload);
    } else {
      ok = await onSave(payload);
    }
    setSaving(false);
    if (ok) onClose();
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            {editing ? "Editar tarefa" : "Nova tarefa"}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>Título</Label>
            <Input
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder="O que precisa ser feito?"
              autoFocus
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label>Prazo (data)</Label>
              <Input
                type="date"
                value={prazoData}
                onChange={(e) => setPrazoData(e.target.value)}
              />
            </div>
            <div>
              <Label>Hora</Label>
              <Input
                type="time"
                value={prazoHora}
                onChange={(e) => setPrazoHora(e.target.value)}
                disabled={!prazoData}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label>Prioridade</Label>
              <Select
                value={prioridade}
                onValueChange={(v) => setPrioridade(v as Prioridade)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="alta">🔴 Alta</SelectItem>
                  <SelectItem value="media">🟡 Média</SelectItem>
                  <SelectItem value="baixa">🟢 Baixa</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Responsável</Label>
              <Select value={responsavel} onValueChange={setResponsavel}>
                <SelectTrigger>
                  <SelectValue placeholder="Ninguém" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">— Sem responsável —</SelectItem>
                  {team.map((m) => (
                    <SelectItem key={m.email} value={m.email}>
                      {m.full_name?.trim() || m.email}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <Label>Notas</Label>
            <Textarea
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              rows={3}
              placeholder="Detalhes opcionais"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={handleSubmit} disabled={!titulo.trim() || saving}>
            {saving ? "Salvando..." : editing ? "Salvar" : "Criar tarefa"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}