import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, Pencil } from "lucide-react";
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
import { AppFavicon } from "@/components/AppFavicon";
import { processIcon, validateIconFile } from "@/lib/iconUpload";
import { usePersonalLinks, type PersonalLink } from "./usePersonalLinks";

const EMOJI_CHOICES: string[] = [
  "📦","🚀","⭐","🔧","⚙️","🛠️","📊","📈","📉","📋",
  "📝","📅","📆","🗓️","📌","📎","📁","📂","🗂️","🗒️",
  "💼","💻","🖥️","⌨️","🖱️","📱","☎️","📞","📧","✉️",
  "💬","💭","🔔","🔕","🔒","🔑","🛡️","✅","☑️","🎯",
  "🏆","🎨","🖼️","📸","🎥","🎬","🎵","🎧","🌐","🌍",
  "🔍","🔎","💡","🔥","⚡","💎","🪙","💰","💳","🧾",
  "🛒","🛍️","🏠","🏢","🏭","🏪","🚗","✈️","📚","📖",
  "🎓","🧠","❤️","🌟","✨","🎉","🎁","☀️","🌙","🌈",
];

export function PersonalLinksSection() {
  const { user } = useAuth();
  const { items, reload } = usePersonalLinks();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<PersonalLink | null>(null);

  if (!user) return null;

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
          ⭐ Meus Cards
        </h2>
        <Button
          size="sm"
          variant="outline"
          onClick={() => { setEditing(null); setOpen(true); }}
        >
          <Plus className="w-4 h-4 mr-1" /> Novo card
        </Button>
      </div>

      {items.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          Nenhum card pessoal ainda. Clique em "Novo card" para adicionar (só você verá).
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {items.map((l) => (
            <Card
              key={l.id}
              className="p-5 flex flex-col gap-3 hover:border-primary/50 transition-colors"
            >
              <div className="flex items-start justify-between">
                <div className="text-4xl leading-none">
                  <AppFavicon
                    url={l.url}
                    emoji={l.icone_emoji}
                    alt={l.nome}
                    iconBase64={l.icon_base64}
                  />
                </div>
                <Badge variant="secondary">{l.categoria}</Badge>
              </div>
              <div className="space-y-1">
                <h3 className="font-semibold">{l.nome}</h3>
                {l.descricao && (
                  <p className="text-sm text-muted-foreground line-clamp-2">{l.descricao}</p>
                )}
              </div>
              <div className="flex items-center gap-2 mt-auto pt-2">
                <Button
                  className="flex-1"
                  onClick={() => window.open(l.url, "_blank", "noopener,noreferrer")}
                >
                  Abrir
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => { setEditing(l); setOpen(true); }}
                  aria-label="Editar"
                  title="Editar"
                >
                  <Pencil className="w-4 h-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={async () => {
                    if (!confirm(`Excluir "${l.nome}"?`)) return;
                    const { error } = await supabase.from("personal_links").delete().eq("id", l.id);
                    if (error) return toast.error(error.message);
                    toast.success("Card excluído");
                    reload();
                  }}
                  aria-label="Excluir"
                  title="Excluir"
                  className="text-destructive hover:text-destructive"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </Card>
          ))}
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

export function PersonalLinkDialog({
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
  const [descricao, setDescricao] = useState("");
  const [busy, setBusy] = useState(false);
  const [iconBase64, setIconBase64] = useState<string | null>(null);
  const [iconBusy, setIconBusy] = useState(false);
  const [iconDragOver, setIconDragOver] = useState(false);

  useEffect(() => {
    if (open) {
      setNome(editing?.nome ?? "");
      setUrl(editing?.url ?? "");
      setEmoji(editing?.icone_emoji ?? "🔗");
      setCategoria(editing?.categoria ?? "Pessoal");
      setDescricao(editing?.descricao ?? "");
      setIconBase64(editing?.icon_base64 ?? null);
    }
  }, [open, editing]);

  async function handleIconFile(file: File) {
    if (!validateIconFile(file)) return;
    setIconBusy(true);
    try {
      const dataUrl = await processIcon(file);
      setIconBase64(dataUrl);
    } catch (e) {
      toast.error((e as Error).message ?? "Falha ao processar imagem");
    } finally {
      setIconBusy(false);
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    if (!nome.trim() || !url.trim()) { toast.error("Preencha nome e URL"); return; }
    setBusy(true);
    const payload = {
      nome: nome.trim(),
      url: url.trim(),
      icone_emoji: emoji.trim() || "🔗",
      categoria: categoria.trim() || "Pessoal",
      descricao: descricao.trim(),
      icon_base64: iconBase64,
    };
    if (editing) {
      const { error } = await supabase.from("personal_links").update(payload).eq("id", editing.id);
      setBusy(false);
      if (error) return toast.error(error.message);
      toast.success("Card atualizado");
    } else {
      const { error } = await supabase
        .from("personal_links")
        .insert({ user_id: user.id, ...payload });
      setBusy(false);
      if (error) return toast.error(error.message);
      toast.success("Card adicionado");
    }
    onSaved();
  }

  async function remove() {
    if (!editing) return;
    if (!confirm(`Excluir "${editing.nome}"?`)) return;
    const { error } = await supabase.from("personal_links").delete().eq("id", editing.id);
    if (error) return toast.error(error.message);
    toast.success("Card excluído");
    onSaved();
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{editing ? "Editar card" : "Novo card pessoal"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={save} className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-16 h-16 rounded-md border border-border flex items-center justify-center bg-muted/30 overflow-hidden shrink-0">
              {iconBase64 ? (
                <img src={iconBase64} alt="" className="w-full h-full object-cover" />
              ) : (
                <span className="text-3xl">{emoji || "🔗"}</span>
              )}
            </div>
            <div className="flex-1 space-y-2">
              <div
                className={`text-xs rounded-md border-2 border-dashed p-3 text-center cursor-pointer transition-colors ${
                  iconDragOver ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
                }`}
                onDragOver={(e) => { e.preventDefault(); setIconDragOver(true); }}
                onDragLeave={() => setIconDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIconDragOver(false);
                  const f = e.dataTransfer.files?.[0];
                  if (f) handleIconFile(f);
                }}
                onClick={() => document.getElementById("personal-link-icon-file")?.click()}
              >
                {iconBusy ? "Processando…" : "Arraste uma imagem ou clique"}
              </div>
              <input
                id="personal-link-icon-file"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleIconFile(f);
                  e.target.value = "";
                }}
              />
              {iconBase64 && (
                <button
                  type="button"
                  className="text-xs text-destructive hover:underline"
                  onClick={() => setIconBase64(null)}
                >
                  Remover imagem
                </button>
              )}
            </div>
          </div>
          <div className="grid grid-cols-[80px_1fr] gap-2">
            <div className="space-y-1.5">
              <Label className="text-xs">Emoji</Label>
              <Input value={emoji} onChange={(e) => setEmoji(e.target.value)} maxLength={4} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Nome</Label>
              <Input value={nome} onChange={(e) => setNome(e.target.value)} required />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">
              Ou escolha um emoji da lista (usado se nenhuma imagem for enviada)
            </Label>
            <div className="grid grid-cols-10 gap-1 p-2 rounded-md border border-border bg-muted/20 max-h-40 overflow-y-auto">
              {EMOJI_CHOICES.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setEmoji(em)}
                  className={`text-xl rounded hover:bg-accent aspect-square flex items-center justify-center transition-colors ${
                    emoji === em ? "bg-primary/20 ring-2 ring-primary" : ""
                  }`}
                  aria-label={`Escolher ${em}`}
                >
                  {em}
                </button>
              ))}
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
          <div className="space-y-1.5">
            <Label className="text-xs">Descrição</Label>
            <Textarea
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              placeholder="Curta descrição do card"
              rows={2}
            />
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
