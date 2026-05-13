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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Pencil, Plus, Trash2 } from "lucide-react";
import type { LinkRapido } from "./useLinksRapidos";
import { useInsertContext } from "@/lib/superAdmin";

type Props = {
  open: boolean;
  onClose: () => void;
  items: LinkRapido[];
  onChanged: () => void;
};

export function LinkRapidoDialog({ open, onClose, items, onChanged }: Props) {
  const [editing, setEditing] = useState<LinkRapido | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<LinkRapido | null>(null);

  async function handleDelete() {
    if (!deleting) return;
    const { error } = await supabase
      .from("links_rapidos")
      .delete()
      .eq("id", deleting.id);
    if (error) toast.error(error.message);
    else {
      toast.success("Link excluído");
      onChanged();
    }
    setDeleting(null);
  }

  return (
    <>
      <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
        <DialogContent className="max-w-xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>⚡ Gerenciar Links Rápidos</DialogTitle>
          </DialogHeader>
          <div className="flex justify-end mb-2">
            <Button size="sm" onClick={() => setCreating(true)}>
              <Plus className="w-4 h-4 mr-1" />
              Novo link
            </Button>
          </div>
          {items.length === 0 ? (
            <p className="text-sm text-muted-foreground py-6 text-center">
              Nenhum link cadastrado.
            </p>
          ) : (
            <ul className="space-y-2">
              {items.map((l) => (
                <li
                  key={l.id}
                  className="flex items-center gap-2 border border-border rounded-md p-2 bg-card"
                >
                  <span className="text-lg">{l.icone_emoji}</span>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm truncate">{l.nome}</div>
                    <div className="text-[11px] text-muted-foreground truncate">
                      {l.categoria} · {l.url}
                    </div>
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7"
                    onClick={() => setEditing(l)}
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7 text-destructive hover:text-destructive"
                    onClick={() => setDeleting(l)}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </DialogContent>
      </Dialog>

      <LinkEditor
        open={creating || !!editing}
        onClose={() => {
          setCreating(false);
          setEditing(null);
        }}
        editing={editing}
        onSaved={() => {
          onChanged();
          setCreating(false);
          setEditing(null);
        }}
      />

      <AlertDialog
        open={!!deleting}
        onOpenChange={(v) => !v && setDeleting(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir link?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita.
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

function LinkEditor({
  open,
  onClose,
  editing,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  editing: LinkRapido | null;
  onSaved: () => void;
}) {
  const [nome, setNome] = useState("");
  const [url, setUrl] = useState("");
  const [emoji, setEmoji] = useState("🔗");
  const [categoria, setCategoria] = useState("");
  const [sortOrder, setSortOrder] = useState(0);
  const [busy, setBusy] = useState(false);
  const insertContext = useInsertContext();

  useEffect(() => {
    if (!open) return;
    setNome(editing?.nome ?? "");
    setUrl(editing?.url ?? "");
    setEmoji(editing?.icone_emoji ?? "🔗");
    setCategoria(editing?.categoria ?? "");
    setSortOrder(editing?.sort_order ?? 0);
  }, [open, editing]);

  async function save() {
    const n = nome.trim();
    const u = url.trim();
    const c = categoria.trim();
    if (!n || !u || !c) {
      toast.error("Preencha nome, URL e categoria");
      return;
    }
    setBusy(true);
    if (editing) {
      const { error } = await supabase
        .from("links_rapidos")
        .update({
          nome: n,
          url: u,
          icone_emoji: emoji || "🔗",
          categoria: c,
          sort_order: sortOrder,
        })
        .eq("id", editing.id);
      if (error) toast.error(error.message);
      else {
        toast.success("Link atualizado");
        onSaved();
      }
    } else {
      const { error } = await supabase.from("links_rapidos").insert({
        nome: n,
        url: u,
        icone_emoji: emoji || "🔗",
        categoria: c,
        sort_order: sortOrder,
        ...insertContext,
      });
      if (error) toast.error(error.message);
      else {
        toast.success("Link criado");
        onSaved();
      }
    }
    setBusy(false);
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? "Editar link" : "Novo link"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>Nome</Label>
            <Input value={nome} onChange={(e) => setNome(e.target.value)} />
          </div>
          <div>
            <Label>URL</Label>
            <Input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://…"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label>Emoji</Label>
              <Input
                value={emoji}
                onChange={(e) => setEmoji(e.target.value)}
                maxLength={4}
              />
            </div>
            <div>
              <Label>Ordem</Label>
              <Input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value) || 0)}
              />
            </div>
          </div>
          <div>
            <Label>Categoria</Label>
            <Input
              value={categoria}
              onChange={(e) => setCategoria(e.target.value)}
              placeholder="Dev, Ferramentas, Comunicação…"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancelar
          </Button>
          <Button onClick={save} disabled={busy}>
            {busy ? "Salvando…" : "Salvar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
