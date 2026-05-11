import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Pencil, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { usePersonalLinks, type PersonalLink } from "./usePersonalLinks";

export function PersonalLinksSection() {
  const { user } = useAuth();
  const { items, reload } = usePersonalLinks();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<PersonalLink | null>(null);

  const grouped = useMemo(() => {
    const m = new Map<string, PersonalLink[]>();
    for (const l of items) {
      const arr = m.get(l.categoria) ?? [];
      arr.push(l);
      m.set(l.categoria, arr);
    }
    return Array.from(m.entries());
  }, [items]);

  if (!user) return null;

  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
          ⭐ Meus Links
        </h2>
        <Button
          size="icon"
          variant="ghost"
          className="h-7 w-7"
          title="Adicionar link pessoal"
          onClick={() => { setEditing(null); setOpen(true); }}
        >
          <Plus className="w-4 h-4" />
        </Button>
      </div>
      {items.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          Nenhum link pessoal ainda. Clique em + para adicionar (só você verá).
        </p>
      ) : (
        <div className="overflow-x-auto max-h-[7.5rem]">
          <div className="flex flex-wrap gap-x-4 gap-y-2 min-w-fit">
            {grouped.map(([cat, list]) => (
              <div key={cat} className="flex items-center gap-2 shrink-0">
                <span className="text-[11px] uppercase tracking-wide text-muted-foreground shrink-0">
                  {cat}
                </span>
                <div className="flex gap-1.5 flex-wrap">
                  {list.map((l) => (
                    <span key={l.id} className="inline-flex items-center gap-1 group">
                      <a
                        href={l.url}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card hover:bg-accent hover:text-accent-foreground px-3 py-1 text-xs shadow-sm transition-colors"
                        title={l.url}
                      >
                        <span>{l.icone_emoji}</span>
                        <span>{l.nome}</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => { setEditing(l); setOpen(true); }}
                        className="opacity-0 group-hover:opacity-100 transition text-muted-foreground hover:text-foreground"
                        title="Editar"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      <PersonalLinkDialog
        open={open}
        editing={editing}
        onClose={() => { setOpen(false); setEditing(null); }}
        onSaved={() => { setOpen(false); setEditing(null); reload(); }}
      />
    </section>
  );
}

function PersonalLinkDialog({
  open,
  editing,
  onClose,
  onSaved,
}: {
  open: boolean;
  editing: PersonalLink | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { user } = useAuth();
  const [nome, setNome] = useState("");
  const [url, setUrl] = useState("");
  const [emoji, setEmoji] = useState("🔗");
  const [categoria, setCategoria] = useState("Pessoal");
  const [busy, setBusy] = useState(false);

  // reset when opens
  useState(() => {
    if (open) {
      setNome(editing?.nome ?? "");
      setUrl(editing?.url ?? "");
      setEmoji(editing?.icone_emoji ?? "🔗");
      setCategoria(editing?.categoria ?? "Pessoal");
    }
  });

  // Sync state on open/editing change
  if (open) {
    // noop; effect-equivalent pattern for dialogs handled below
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    if (!nome.trim() || !url.trim()) { toast.error("Preencha nome e URL"); return; }
    setBusy(true);
    if (editing) {
      const { error } = await supabase
        .from("personal_links")
        .update({ nome: nome.trim(), url: url.trim(), icone_emoji: emoji.trim() || "🔗", categoria: categoria.trim() || "Pessoal" })
        .eq("id", editing.id);
      setBusy(false);
      if (error) return toast.error(error.message);
      toast.success("Link atualizado");
    } else {
      const { error } = await supabase
        .from("personal_links")
        .insert({
          user_id: user.id,
          nome: nome.trim(),
          url: url.trim(),
          icone_emoji: emoji.trim() || "🔗",
          categoria: categoria.trim() || "Pessoal",
        });
      setBusy(false);
      if (error) return toast.error(error.message);
      toast.success("Link adicionado");
    }
    onSaved();
  }

  async function remove() {
    if (!editing) return;
    if (!confirm(`Excluir "${editing.nome}"?`)) return;
    const { error } = await supabase.from("personal_links").delete().eq("id", editing.id);
    if (error) return toast.error(error.message);
    toast.success("Link excluído");
    onSaved();
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (v) {
          setNome(editing?.nome ?? "");
          setUrl(editing?.url ?? "");
          setEmoji(editing?.icone_emoji ?? "🔗");
          setCategoria(editing?.categoria ?? "Pessoal");
        } else onClose();
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{editing ? "Editar link" : "Novo link pessoal"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={save} className="space-y-3">
          <div className="grid grid-cols-[80px_1fr] gap-2">
            <div className="space-y-1.5">
              <Label className="text-xs">Ícone</Label>
              <Input value={emoji} onChange={(e) => setEmoji(e.target.value)} maxLength={4} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Nome</Label>
              <Input value={nome} onChange={(e) => setNome(e.target.value)} required />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">URL</Label>
            <Input type="url" value={url} onChange={(e) => setUrl(e.target.value)} required placeholder="https://..." />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Categoria</Label>
            <Input value={categoria} onChange={(e) => setCategoria(e.target.value)} placeholder="Pessoal" />
          </div>
          <DialogFooter className="flex-wrap gap-2">
            {editing && (
              <Button type="button" variant="destructive" onClick={remove}>
                <Trash2 className="w-4 h-4 mr-1" /> Excluir
              </Button>
            )}
            <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
            <Button type="submit" disabled={busy}>{editing ? "Salvar" : "Adicionar"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
