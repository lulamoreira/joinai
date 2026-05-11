import { useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Pencil, Trash2, MessageCircle } from "lucide-react";
import { formatRelative, type Comunicado } from "./useComunicados";
import { useRespostas, formatDateTimeBR, type Resposta } from "./useRespostas";
import { ComunicadoDialog } from "./ComunicadoDialog";

const PER_PAGE = 10;

type Props = {
  open: boolean;
  onClose: () => void;
  items: Comunicado[];
  onChanged?: () => void;
};

export function MuralAllDialog({ open, onClose, items, onChanged }: Props) {
  const { user } = useAuth();
  const email = user?.email ?? "";
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<Comunicado | null>(null);
  const [deleting, setDeleting] = useState<Comunicado | null>(null);
  const [openReplies, setOpenReplies] = useState<Set<string>>(new Set());

  const totalPages = Math.max(1, Math.ceil(items.length / PER_PAGE));
  const safePage = Math.min(page, totalPages - 1);
  const slice = useMemo(
    () => items.slice(safePage * PER_PAGE, (safePage + 1) * PER_PAGE),
    [items, safePage],
  );

  function toggleReplies(id: string) {
    setOpenReplies((prev) => {
      const s = new Set(prev);
      if (s.has(id)) s.delete(id);
      else s.add(id);
      return s;
    });
  }

  async function handleDelete() {
    if (!deleting) return;
    const { error } = await supabase
      .from("comunicados")
      .delete()
      .eq("id", deleting.id);
    if (error) toast.error(error.message);
    else {
      toast.success("Comunicado excluído");
      onChanged?.();
    }
    setDeleting(null);
  }

  return (
    <>
      <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>📌 Todos os comunicados</DialogTitle>
          </DialogHeader>
          {items.length === 0 ? (
            <p className="text-sm text-muted-foreground py-6 text-center">
              Nenhum comunicado ainda.
            </p>
          ) : (
            <ul className="space-y-3">
              {slice.map((c) => {
                const mine = c.criado_por === email;
                const repliesOpen = openReplies.has(c.id);
                return (
                  <li
                    key={c.id}
                    className={`border rounded-md p-3 ${
                      c.fixado
                        ? "border-primary/60 bg-primary/5"
                        : "border-border bg-card"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {c.fixado && <span title="Fixado">📌</span>}
                        <div className="font-semibold truncate">{c.titulo}</div>
                      </div>
                      {mine && (
                        <div className="flex items-center gap-1 shrink-0">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7"
                            title="Editar"
                            onClick={() => setEditing(c)}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7 text-destructive hover:text-destructive"
                            title="Excluir"
                            onClick={() => setDeleting(c)}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      )}
                    </div>
                    <div className="text-sm text-muted-foreground mt-1 whitespace-pre-wrap">
                      {c.conteudo}
                    </div>
                    <div className="text-[11px] text-muted-foreground mt-2">
                      {c.criado_por} · {formatDateTimeBR(c.created_at)} ({formatRelative(c.created_at)})
                    </div>
                    <div className="mt-2">
                      <button
                        type="button"
                        onClick={() => toggleReplies(c.id)}
                        className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        {repliesOpen ? "Ocultar respostas" : "Respostas"}
                      </button>
                    </div>
                    {repliesOpen && (
                      <RepliesPanel comunicadoId={c.id} currentEmail={email} />
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {totalPages > 1 && (
            <div className="flex items-center justify-between gap-2 mt-3">
              <Button
                size="sm"
                variant="outline"
                disabled={safePage === 0}
                onClick={() => setPage(safePage - 1)}
              >
                ← Anterior
              </Button>
              <span className="text-xs text-muted-foreground">
                Página {safePage + 1} de {totalPages}
              </span>
              <Button
                size="sm"
                variant="outline"
                disabled={safePage >= totalPages - 1}
                onClick={() => setPage(safePage + 1)}
              >
                Próxima →
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <ComunicadoDialog
        open={!!editing}
        onClose={() => setEditing(null)}
        editing={editing}
        currentEmail={email}
        onSaved={() => onChanged?.()}
      />

      <AlertDialog open={!!deleting} onOpenChange={(v) => !v && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir comunicado?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita e removerá também as respostas.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function RepliesPanel({
  comunicadoId,
  currentEmail,
}: {
  comunicadoId: string;
  currentEmail: string;
}) {
  const { items, reload } = useRespostas(comunicadoId);
  const [novo, setNovo] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<Resposta | null>(null);
  const [editText, setEditText] = useState("");
  const [deleting, setDeleting] = useState<Resposta | null>(null);

  async function send() {
    const conteudo = novo.trim();
    if (!conteudo) return;
    if (conteudo.length > 1000) {
      toast.error("Resposta de até 1000 caracteres");
      return;
    }
    setBusy(true);
    const { error } = await supabase.from("comunicado_respostas").insert({
      comunicado_id: comunicadoId,
      autor_email: currentEmail,
      conteudo,
    });
    setBusy(false);
    if (error) toast.error(error.message);
    else {
      setNovo("");
      reload();
    }
  }

  async function saveEdit() {
    if (!editing) return;
    const conteudo = editText.trim();
    if (!conteudo) return;
    const { error } = await supabase
      .from("comunicado_respostas")
      .update({ conteudo })
      .eq("id", editing.id);
    if (error) toast.error(error.message);
    else {
      toast.success("Resposta atualizada");
      reload();
      setEditing(null);
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    const { error } = await supabase
      .from("comunicado_respostas")
      .delete()
      .eq("id", deleting.id);
    if (error) toast.error(error.message);
    else {
      toast.success("Resposta excluída");
      reload();
    }
    setDeleting(null);
  }

  return (
    <div className="mt-3 pl-3 border-l-2 border-border space-y-3">
      {items.length === 0 ? (
        <p className="text-xs text-muted-foreground">Nenhuma resposta ainda.</p>
      ) : (
        <ul className="space-y-2">
          {items.map((r) => {
            const mine = r.autor_email === currentEmail;
            const isEditing = editing?.id === r.id;
            return (
              <li key={r.id} className="bg-muted/40 rounded p-2">
                {isEditing ? (
                  <div className="space-y-2">
                    <Textarea
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      rows={3}
                      maxLength={1000}
                    />
                    <div className="flex gap-2 justify-end">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setEditing(null)}
                      >
                        Cancelar
                      </Button>
                      <Button size="sm" onClick={saveEdit}>
                        Salvar
                      </Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="text-sm whitespace-pre-wrap">
                      {r.conteudo}
                    </div>
                    <div className="flex items-center justify-between mt-1">
                      <div className="text-[11px] text-muted-foreground">
                        {r.autor_email} · {formatDateTimeBR(r.created_at)}
                        {r.updated_at !== r.created_at && " (editado)"}
                      </div>
                      {mine && (
                        <div className="flex gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-6 w-6"
                            title="Editar"
                            onClick={() => {
                              setEditing(r);
                              setEditText(r.conteudo);
                            }}
                          >
                            <Pencil className="w-3 h-3" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-6 w-6 text-destructive hover:text-destructive"
                            title="Excluir"
                            onClick={() => setDeleting(r)}
                          >
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <div className="space-y-2">
        <Textarea
          value={novo}
          onChange={(e) => setNovo(e.target.value)}
          rows={2}
          maxLength={1000}
          placeholder="Escreva uma resposta…"
        />
        <div className="flex justify-end">
          <Button size="sm" onClick={send} disabled={busy || !novo.trim()}>
            Responder
          </Button>
        </div>
      </div>

      <AlertDialog
        open={!!deleting}
        onOpenChange={(v) => !v && setDeleting(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir resposta?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
