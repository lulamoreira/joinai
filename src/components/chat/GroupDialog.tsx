import { useEffect, useMemo, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useTeamPresence } from "@/components/team/useTeamPresence";
import {
  createChatGroup,
  addGroupMember,
  removeGroupMember,
  updateChatGroup,
  deleteChatGroup,
  type ChatGroup,
} from "./useChat";
import { toast } from "sonner";

/**
 * Create-group dialog.
 */
export function CreateGroupDialog({
  open,
  onClose,
  myEmail,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  myEmail: string;
  onCreated: (groupId: string) => void;
}) {
  const { members } = useTeamPresence();
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) {
      setName("");
      setDesc("");
      setPicked(new Set());
      setQ("");
    }
  }, [open]);

  const eligible = useMemo(
    () => members.filter((m) => m.email.toLowerCase() !== myEmail.toLowerCase()),
    [members, myEmail],
  );
  const filtered = eligible.filter(
    (m) =>
      !q.trim() ||
      (m.full_name ?? "").toLowerCase().includes(q.toLowerCase()) ||
      m.email.toLowerCase().includes(q.toLowerCase()),
  );

  function toggle(email: string) {
    setPicked((prev) => {
      const n = new Set(prev);
      if (n.has(email)) n.delete(email);
      else n.add(email);
      return n;
    });
  }

  async function handleCreate() {
    if (!name.trim()) {
      toast.error("Dê um nome ao grupo");
      return;
    }
    setBusy(true);
    try {
      const id = await createChatGroup(myEmail, name, desc, Array.from(picked));
      toast.success("Grupo criado");
      onCreated(id);
      onClose();
    } catch (e: any) {
      toast.error(e?.message ?? "Erro ao criar grupo");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Novo grupo de chat</DialogTitle>
          <DialogDescription>Adicione membros para iniciar a conversa.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <Input
            placeholder="Nome do grupo"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
          />
          <Textarea
            placeholder="Descrição (opcional)"
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            rows={2}
          />
          <div className="text-sm font-medium pt-1">Membros ({picked.size})</div>
          <Input
            placeholder="Buscar contato…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <div className="max-h-56 overflow-y-auto space-y-1 rounded border border-border p-2">
            {filtered.length === 0 && (
              <p className="text-xs text-muted-foreground text-center py-3">
                Nenhum contato.
              </p>
            )}
            {filtered.map((m) => {
              const isOn = picked.has(m.email);
              return (
                <label
                  key={m.user_id}
                  className="flex items-center gap-2 p-1.5 rounded hover:bg-accent cursor-pointer"
                >
                  <Checkbox checked={isOn} onCheckedChange={() => toggle(m.email)} />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm truncate">{m.full_name || m.email}</div>
                    <div className="text-xs text-muted-foreground truncate">{m.email}</div>
                  </div>
                </label>
              );
            })}
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancelar
          </Button>
          <Button onClick={handleCreate} disabled={busy}>
            Criar grupo
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Manage-group dialog (rename/desc, members, leave/delete).
 */
export function ManageGroupDialog({
  open,
  onClose,
  group,
  myEmail,
  onLeftOrDeleted,
}: {
  open: boolean;
  onClose: () => void;
  group: ChatGroup;
  myEmail: string;
  onLeftOrDeleted: () => void;
}) {
  const { members } = useTeamPresence();
  const [name, setName] = useState(group.name);
  const [desc, setDesc] = useState(group.description);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setName(group.name);
    setDesc(group.description);
  }, [group.id, group.name, group.description]);

  const isAdmin = group.members.some(
    (m) => m.user_email.toLowerCase() === myEmail.toLowerCase() && m.role === "admin",
  );

  const memberEmails = new Set(group.members.map((m) => m.user_email.toLowerCase()));
  const candidates = members.filter(
    (m) =>
      !memberEmails.has(m.email.toLowerCase()) &&
      (!q.trim() ||
        (m.full_name ?? "").toLowerCase().includes(q.toLowerCase()) ||
        m.email.toLowerCase().includes(q.toLowerCase())),
  );

  async function save() {
    if (!name.trim()) {
      toast.error("Nome obrigatório");
      return;
    }
    setBusy(true);
    try {
      await updateChatGroup(group.id, { name: name.trim(), description: desc.trim() });
      toast.success("Grupo atualizado");
    } catch (e: any) {
      toast.error(e?.message ?? "Erro ao atualizar");
    } finally {
      setBusy(false);
    }
  }

  async function add(email: string) {
    try {
      await addGroupMember(group.id, email);
    } catch (e: any) {
      toast.error(e?.message ?? "Erro ao adicionar");
    }
  }

  async function remove(email: string) {
    try {
      await removeGroupMember(group.id, email);
    } catch (e: any) {
      toast.error(e?.message ?? "Erro ao remover");
    }
  }

  async function leave() {
    try {
      await removeGroupMember(group.id, myEmail);
      toast.success("Você saiu do grupo");
      onLeftOrDeleted();
    } catch (e: any) {
      toast.error(e?.message ?? "Erro ao sair");
    }
  }

  async function destroy() {
    if (!confirm("Excluir este grupo? Essa ação não pode ser desfeita.")) return;
    try {
      await deleteChatGroup(group.id);
      toast.success("Grupo excluído");
      onLeftOrDeleted();
    } catch (e: any) {
      toast.error(e?.message ?? "Erro ao excluir");
    }
  }

  function nameOf(email: string) {
    const m = members.find((x) => x.email.toLowerCase() === email.toLowerCase());
    return m?.full_name || email;
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Gerenciar grupo</DialogTitle>
          <DialogDescription>
            {isAdmin ? "Você é administrador deste grupo." : "Você é membro deste grupo."}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={!isAdmin}
            maxLength={80}
          />
          <Textarea
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            disabled={!isAdmin}
            rows={2}
          />
          {isAdmin && (
            <Button size="sm" onClick={save} disabled={busy}>
              Salvar alterações
            </Button>
          )}

          <div className="text-sm font-medium pt-2">Membros</div>
          <div className="space-y-1">
            {group.members.map((m) => {
              const me = m.user_email.toLowerCase() === myEmail.toLowerCase();
              return (
                <div
                  key={m.user_email}
                  className="flex items-center justify-between gap-2 text-sm p-1.5 rounded hover:bg-accent"
                >
                  <div className="min-w-0">
                    <span className="truncate">{nameOf(m.user_email)}</span>
                    {m.role === "admin" && (
                      <span className="ml-1 text-[10px] text-muted-foreground">(admin)</span>
                    )}
                  </div>
                  {(isAdmin || me) && !(me && m.role === "admin" && group.members.filter((x) => x.role === "admin").length === 1) && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => (me ? leave() : remove(m.user_email))}
                    >
                      {me ? "Sair" : "Remover"}
                    </Button>
                  )}
                </div>
              );
            })}
          </div>

          {isAdmin && (
            <>
              <div className="text-sm font-medium pt-2">Adicionar membros</div>
              <Input
                placeholder="Buscar contato…"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
              <div className="max-h-40 overflow-y-auto rounded border border-border p-2 space-y-1">
                {candidates.length === 0 && (
                  <p className="text-xs text-muted-foreground text-center py-2">
                    Sem novos contatos.
                  </p>
                )}
                {candidates.map((m) => (
                  <button
                    key={m.user_id}
                    type="button"
                    onClick={() => add(m.email)}
                    className="w-full flex items-center justify-between gap-2 p-1.5 rounded hover:bg-accent text-left"
                  >
                    <div className="min-w-0">
                      <div className="text-sm truncate">{m.full_name || m.email}</div>
                      <div className="text-xs text-muted-foreground truncate">{m.email}</div>
                    </div>
                    <span className="text-xs text-primary">+ Adicionar</span>
                  </button>
                ))}
              </div>
              <div className="pt-2">
                <Button variant="destructive" size="sm" onClick={destroy}>
                  Excluir grupo
                </Button>
              </div>
            </>
          )}
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Fechar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}