import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

type Row = {
  id: string;
  name: string;
  url: string;
  is_active: boolean;
  _origName: string;
  _origUrl: string;
};

export function BulkEditAppsDialog({
  open,
  onClose,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  onSaved?: () => void;
}) {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState("");

  useEffect(() => {
    if (!open) return;
    (async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from("apps")
        .select("id, name, url, is_active")
        .order("sort_order", { ascending: true });
      setLoading(false);
      if (error) {
        toast.error(error.message);
        return;
      }
      setRows(
        (data ?? []).map((a) => ({
          id: a.id,
          name: a.name,
          url: a.url,
          is_active: a.is_active,
          _origName: a.name,
          _origUrl: a.url,
        })),
      );
    })();
  }, [open]);

  const dirty = rows.filter(
    (r) => r.name.trim() !== r._origName || r.url.trim() !== r._origUrl,
  );

  const filtered = filter.trim()
    ? rows.filter(
        (r) =>
          r.name.toLowerCase().includes(filter.toLowerCase()) ||
          r.url.toLowerCase().includes(filter.toLowerCase()),
      )
    : rows;

  function update(id: string, field: "name" | "url", value: string) {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
  }

  function reset(id: string) {
    setRows((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, name: r._origName, url: r._origUrl } : r,
      ),
    );
  }

  async function save() {
    if (dirty.length === 0) {
      toast.info("Nada para salvar");
      return;
    }
    for (const r of dirty) {
      if (!r.name.trim() || !r.url.trim()) {
        toast.error("Nome e URL não podem ficar vazios");
        return;
      }
    }
    setSaving(true);
    let ok = 0;
    let fail = 0;
    for (const r of dirty) {
      const { error } = await supabase
        .from("apps")
        .update({ name: r.name.trim(), url: r.url.trim() })
        .eq("id", r.id);
      if (error) {
        fail++;
        toast.error(`${r.name}: ${error.message}`);
      } else {
        ok++;
      }
    }
    setSaving(false);
    if (ok > 0) toast.success(`${ok} app(s) atualizado(s)`);
    if (fail === 0) {
      onSaved?.();
      onClose();
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>✏️ Editar apps em massa</DialogTitle>
          <DialogDescription>
            Atualize nome e URL de todos os apps cadastrados. Linhas alteradas
            ficam destacadas.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center gap-2 py-2">
          <Input
            placeholder="Filtrar por nome ou URL..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="h-9"
          />
          <span className="text-xs text-muted-foreground whitespace-nowrap">
            {dirty.length} alterado(s)
          </span>
        </div>

        <div className="flex-1 overflow-y-auto -mx-6 px-6">
          {loading ? (
            <p className="text-sm text-muted-foreground py-8 text-center">
              Carregando...
            </p>
          ) : filtered.length === 0 ? (
            <p className="text-sm text-muted-foreground py-8 text-center">
              Nenhum app encontrado.
            </p>
          ) : (
            <div className="space-y-3">
              {filtered.map((r) => {
                const changed =
                  r.name.trim() !== r._origName || r.url.trim() !== r._origUrl;
                return (
                  <div
                    key={r.id}
                    className={`grid grid-cols-1 md:grid-cols-[1fr_2fr_auto] gap-2 p-3 rounded-md border ${
                      changed ? "border-primary bg-primary/5" : "border-border"
                    }`}
                  >
                    <div>
                      <Label className="text-xs text-muted-foreground">
                        Nome
                      </Label>
                      <Input
                        value={r.name}
                        onChange={(e) => update(r.id, "name", e.target.value)}
                        className="h-9"
                      />
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">URL</Label>
                      <Input
                        value={r.url}
                        onChange={(e) => update(r.id, "url", e.target.value)}
                        className="h-9"
                        placeholder="https://..."
                      />
                    </div>
                    <div className="flex items-end">
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={!changed}
                        onClick={() => reset(r.id)}
                      >
                        Desfazer
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <DialogFooter className="pt-2">
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button onClick={save} disabled={saving || dirty.length === 0}>
            {saving ? "Salvando..." : `Salvar ${dirty.length} alteração(ões)`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}