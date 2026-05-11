import { useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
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
import { Pencil, Pin, PinOff, Plus, Trash2 } from "lucide-react";
import {
  formatRelative,
  useComunicados,
  type Comunicado,
} from "./useComunicados";
import { ComunicadoDialog } from "./ComunicadoDialog";
import { MuralAllDialog } from "./MuralAllDialog";

type Props = { isAdmin: boolean };

export function MuralSection({ isAdmin }: Props) {
  const { user } = useAuth();
  const email = user?.email ?? "";
  const { items, reload } = useComunicados();
  const [composerOpen, setComposerOpen] = useState(false);
  const [editing, setEditing] = useState<Comunicado | null>(null);
  const [allOpen, setAllOpen] = useState(false);
  const [deleting, setDeleting] = useState<Comunicado | null>(null);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const top5 = useMemo(() => items.slice(0, 5), [items]);

  function toggleExpand(id: string) {
    setExpanded((prev) => {
      const s = new Set(prev);
      if (s.has(id)) s.delete(id);
      else s.add(id);
      return s;
    });
  }

  async function togglePin(c: Comunicado) {
    const { error } = await supabase
      .from("comunicados")
      .update({ fixado: !c.fixado })
      .eq("id", c.id);
    if (error) toast.error(error.message);
    else reload();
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
      reload();
    }
    setDeleting(null);
  }

  return (
    <section className="bg-card border border-border rounded-lg p-4">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
          📌 Mural de Comunicados
        </h2>
        <div className="flex items-center gap-2">
          {items.length > 5 && (
            <Button size="sm" variant="ghost" onClick={() => setAllOpen(true)}>
              Ver todos ({items.length})
            </Button>
          )}
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setEditing(null);
              setComposerOpen(true);
            }}
          >
            <Plus className="w-4 h-4 mr-1" />
            Novo
          </Button>
        </div>
      </div>
      {top5.length === 0 ? (
        <p className="text-sm text-muted-foreground py-6 text-center">
          Nenhum comunicado ainda. Seja o primeiro a publicar.
        </p>
      ) : (
        <ul className="space-y-2">
          {top5.map((c) => {
            const mine = c.criado_por === email;
            const isExpanded = expanded.has(c.id);
            const isLong = c.conteudo.length > 160 || c.conteudo.includes("\n");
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
                  <div className="flex items-center gap-1 shrink-0">
                    {isAdmin && (
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7"
                        title={c.fixado ? "Desafixar" : "Fixar"}
                        onClick={() => togglePin(c)}
                      >
                        {c.fixado ? (
                          <PinOff className="w-3.5 h-3.5" />
                        ) : (
                          <Pin className="w-3.5 h-3.5" />
                        )}
                      </Button>
                    )}
                    {mine && (
                      <>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7"
                          title="Editar"
                          onClick={() => {
                            setEditing(c);
                            setComposerOpen(true);
                          }}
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
                      </>
                    )}
                  </div>
                </div>
                <div
                  className={`text-sm text-muted-foreground mt-1 whitespace-pre-wrap ${
                    isExpanded ? "" : "line-clamp-2"
                  }`}
                >
                  {c.conteudo}
                </div>
                {isLong && (
                  <button
                    type="button"
                    onClick={() => toggleExpand(c.id)}
                    className="text-xs text-primary hover:underline mt-1"
                  >
                    {isExpanded ? "Mostrar menos" : "Mostrar mais"}
                  </button>
                )}
                <div className="text-[11px] text-muted-foreground mt-2">
                  {c.criado_por} · {formatRelative(c.created_at)}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <ComunicadoDialog
        open={composerOpen}
        onClose={() => setComposerOpen(false)}
        editing={editing}
        currentEmail={email}
        onSaved={reload}
      />
      <MuralAllDialog
        open={allOpen}
        onClose={() => setAllOpen(false)}
        items={items}
      />
      <AlertDialog open={!!deleting} onOpenChange={(v) => !v && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir comunicado?</AlertDialogTitle>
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
    </section>
  );
}