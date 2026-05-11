import { useMemo, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { formatRelative, type Comunicado } from "./useComunicados";

const PER_PAGE = 10;

type Props = {
  open: boolean;
  onClose: () => void;
  items: Comunicado[];
};

export function MuralAllDialog({ open, onClose, items }: Props) {
  const [page, setPage] = useState(0);
  const totalPages = Math.max(1, Math.ceil(items.length / PER_PAGE));
  const safePage = Math.min(page, totalPages - 1);
  const slice = useMemo(
    () => items.slice(safePage * PER_PAGE, (safePage + 1) * PER_PAGE),
    [items, safePage],
  );

  return (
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
            {slice.map((c) => (
              <li key={c.id} className="border border-border rounded-md p-3 bg-card">
                <div className="flex items-center gap-2">
                  {c.fixado && <span title="Fixado">📌</span>}
                  <div className="font-semibold">{c.titulo}</div>
                </div>
                <div className="text-sm text-muted-foreground mt-1 whitespace-pre-wrap">
                  {c.conteudo}
                </div>
                <div className="text-[11px] text-muted-foreground mt-2">
                  {c.criado_por} · {formatRelative(c.created_at)}
                </div>
              </li>
            ))}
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
  );
}