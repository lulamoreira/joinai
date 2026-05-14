import { useCallback, useEffect, useMemo, useState } from "react";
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
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useSuperAdmin, type Empresa, type Setor } from "@/lib/superAdmin";

type Props = { open: boolean; onClose: () => void };

type App = {
  id: string;
  name: string;
  category: string;
  icon_emoji: string;
  is_active: boolean;
};

/* -------------------------------------------------------------- */
/* Main panel                                                      */
/* -------------------------------------------------------------- */

export function SuperAdminPanel({ open, onClose }: Props) {
  const [tab, setTab] = useState("empresas");

  return (
      <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>🌐 Painel Super Admin</DialogTitle>
          </DialogHeader>
          <Tabs value={tab} onValueChange={setTab} className="w-full">
            <TabsList className="grid grid-cols-3 w-full">
              <TabsTrigger value="empresas">🏢 Empresas</TabsTrigger>
              <TabsTrigger value="setores">📂 Setores</TabsTrigger>
              <TabsTrigger value="apps">📱 Apps por Empresa</TabsTrigger>
            </TabsList>
            <TabsContent value="empresas" className="mt-4">
              <EmpresasTab onClose={onClose} />
            </TabsContent>
            <TabsContent value="setores" className="mt-4">
              <SetoresTab />
            </TabsContent>
            <TabsContent value="apps" className="mt-4">
              <AppsTab />
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>
  );
}

/* -------------------------------------------------------------- */
/* Empresas tab                                                    */
/* -------------------------------------------------------------- */

function EmpresasTab({ onClose }: { onClose: () => void }) {
  const { activateContext } = useSuperAdmin();
  const [items, setItems] = useState<Empresa[]>([]);
  const [editing, setEditing] = useState<Empresa | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<Empresa | null>(null);
  const [participating, setParticipating] = useState<Empresa | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from("empresas" as never)
      .select("*")
      .order("created_at", { ascending: true });
    if (error) toast.error(error.message);
    else setItems(((data ?? []) as unknown) as Empresa[]);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function toggleActive(e: Empresa) {
    const { error } = await supabase
      .from("empresas" as never)
      .update({ is_active: !e.is_active } as never)
      .eq("id", e.id);
    if (error) toast.error(error.message);
    else load();
  }

  async function handleDelete() {
    if (!deleting) return;
    const { error } = await supabase
      .from("empresas" as never)
      .delete()
      .eq("id", deleting.id);
    if (error) toast.error(error.message);
    else {
      toast.success("Empresa excluída");
      load();
    }
    setDeleting(null);
  }

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <Button size="sm" onClick={() => setCreating(true)}>
          <Plus className="w-4 h-4 mr-1" />
          Nova empresa
        </Button>
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground py-6 text-center">
          Nenhuma empresa cadastrada.
        </p>
      ) : (
        <ul className="space-y-2">
          {items.map((e) => (
            <li
              key={e.id}
              className="flex items-center gap-2 border border-border rounded-md p-2 bg-card"
            >
              <span className="text-2xl">{e.logo_emoji ?? "🏢"}</span>
              <div className="flex-1 min-w-0">
                <div className="font-medium truncate">{e.nome}</div>
                <div className="text-[11px] text-muted-foreground">
                  {e.is_active ? "Ativa" : "Inativa"} ·{" "}
                  {new Date(e.created_at).toLocaleDateString("pt-BR")}
                </div>
              </div>
              <Switch
                checked={e.is_active}
                onCheckedChange={() => toggleActive(e)}
                aria-label="Ativa"
              />
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setParticipating(e)}
                title="Participar desta empresa"
              >
                👑 Participar desta empresa
              </Button>
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8"
                onClick={() => setEditing(e)}
              >
                <Pencil className="w-3.5 h-3.5" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8 text-destructive hover:text-destructive"
                onClick={() => setDeleting(e)}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </li>
          ))}
        </ul>
      )}

      <EmpresaEditor
        open={creating || !!editing}
        editing={editing}
        onClose={() => {
          setCreating(false);
          setEditing(null);
        }}
        onSaved={() => {
          setCreating(false);
          setEditing(null);
          load();
        }}
      />

      <AlertDialog open={!!deleting} onOpenChange={(v) => !v && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir empresa?</AlertDialogTitle>
            <AlertDialogDescription>
              Setores, apps liberados e dados vinculados serão removidos. Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <ParticipateDialog
        empresa={participating}
        onClose={() => setParticipating(null)}
        onConfirmed={() => {
          setParticipating(null);
          onClose();
        }}
      />
    </div>
  );
}

function ParticipateDialog({
  empresa,
  onClose,
  onConfirmed,
}: {
  empresa: Empresa | null;
  onClose: () => void;
  onConfirmed: () => void;
}) {
  const { activateContext } = useSuperAdmin();
  const [setores, setSetores] = useState<Setor[]>([]);
  const [setorId, setSetorId] = useState<string>("__all__");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!empresa) return;
    setSetorId("__all__");
    (async () => {
      const { data, error } = await supabase
        .from("setores" as never)
        .select("*")
        .eq("empresa_id", empresa.id)
        .eq("is_active", true)
        .order("nome", { ascending: true });
      if (error) toast.error(error.message);
      else setSetores(((data ?? []) as unknown) as Setor[]);
    })();
  }, [empresa]);

  async function confirm() {
    if (!empresa) return;
    setBusy(true);
    const sid = setorId === "__all__" ? null : setorId;
    const ok = await activateContext(empresa.id, sid);
    setBusy(false);
    if (ok) {
      const setorNome =
        sid ? setores.find((s) => s.id === sid)?.nome ?? "" : "Todos os setores";
      toast.success(`Participando como admin: ${empresa.nome} · ${setorNome}`);
      onConfirmed();
    } else {
      toast.error("Não foi possível ativar o contexto");
    }
  }

  return (
    <Dialog open={!!empresa} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>👑 Participar desta empresa</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>Empresa</Label>
            <div className="mt-1 px-3 py-2 rounded-md border border-border bg-muted text-sm">
              {empresa?.logo_emoji ?? "🏢"} {empresa?.nome}
            </div>
          </div>
          <div>
            <Label>Setor</Label>
            <Select value={setorId} onValueChange={setSetorId}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">🌐 Todos os setores</SelectItem>
                {setores.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancelar
          </Button>
          <Button onClick={confirm} disabled={busy}>
            {busy ? "Ativando…" : "Confirmar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function EmpresaEditor({
  open,
  editing,
  onClose,
  onSaved,
}: {
  open: boolean;
  editing: Empresa | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [nome, setNome] = useState("");
  const [emoji, setEmoji] = useState("🏢");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setNome(editing?.nome ?? "");
    setEmoji(editing?.logo_emoji ?? "🏢");
  }, [open, editing]);

  async function save() {
    const n = nome.trim();
    if (!n) {
      toast.error("Informe o nome da empresa");
      return;
    }
    setBusy(true);
    if (editing) {
      const { error } = await supabase
        .from("empresas" as never)
        .update({ nome: n, logo_emoji: emoji || "🏢" } as never)
        .eq("id", editing.id);
      if (error) toast.error(error.message);
      else {
        toast.success("Empresa atualizada");
        onSaved();
      }
    } else {
      const { error } = await supabase
        .from("empresas" as never)
        .insert({ nome: n, logo_emoji: emoji || "🏢" } as never);
      if (error) toast.error(error.message);
      else {
        toast.success("Empresa criada");
        onSaved();
      }
    }
    setBusy(false);
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{editing ? "Editar empresa" : "Nova empresa"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>Nome</Label>
            <Input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={120} />
          </div>
          <div>
            <Label>Emoji do logo</Label>
            <Input
              value={emoji}
              onChange={(e) => setEmoji(e.target.value)}
              maxLength={4}
              placeholder="🏢"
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

/* -------------------------------------------------------------- */
/* Setores tab                                                     */
/* -------------------------------------------------------------- */

function SetoresTab() {
  const [empresas, setEmpresas] = useState<Empresa[]>([]);
  const [empresaId, setEmpresaId] = useState<string>("");
  const [setores, setSetores] = useState<Setor[]>([]);
  const [editing, setEditing] = useState<Setor | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<Setor | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("empresas" as never)
        .select("*")
        .order("nome", { ascending: true });
      const list = ((data ?? []) as unknown) as Empresa[];
      setEmpresas(list);
      if (!empresaId && list.length > 0) setEmpresaId(list[0].id);
    })();
  }, []);

  const loadSetores = useCallback(async () => {
    if (!empresaId) {
      setSetores([]);
      return;
    }
    const { data, error } = await supabase
      .from("setores" as never)
      .select("*")
      .eq("empresa_id", empresaId)
      .order("nome", { ascending: true });
    if (error) toast.error(error.message);
    else setSetores(((data ?? []) as unknown) as Setor[]);
  }, [empresaId]);

  useEffect(() => {
    loadSetores();
  }, [loadSetores]);

  async function toggleActive(s: Setor) {
    const { error } = await supabase
      .from("setores" as never)
      .update({ is_active: !s.is_active } as never)
      .eq("id", s.id);
    if (error) toast.error(error.message);
    else loadSetores();
  }

  async function handleDelete() {
    if (!deleting) return;
    const { error } = await supabase
      .from("setores" as never)
      .delete()
      .eq("id", deleting.id);
    if (error) toast.error(error.message);
    else {
      toast.success("Setor excluído");
      loadSetores();
    }
    setDeleting(null);
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Label className="shrink-0">Empresa</Label>
        <Select value={empresaId} onValueChange={setEmpresaId}>
          <SelectTrigger className="flex-1">
            <SelectValue placeholder="Selecione uma empresa" />
          </SelectTrigger>
          <SelectContent>
            {empresas.map((e) => (
              <SelectItem key={e.id} value={e.id}>
                {e.logo_emoji ?? "🏢"} {e.nome}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button size="sm" onClick={() => setCreating(true)} disabled={!empresaId}>
          <Plus className="w-4 h-4 mr-1" />
          Novo setor
        </Button>
      </div>

      {setores.length === 0 ? (
        <p className="text-sm text-muted-foreground py-6 text-center">
          Nenhum setor cadastrado.
        </p>
      ) : (
        <ul className="space-y-2">
          {setores.map((s) => (
            <li
              key={s.id}
              className="flex items-center gap-2 border border-border rounded-md p-2 bg-card"
            >
              <div className="flex-1 min-w-0">
                <div className="font-medium truncate">{s.nome}</div>
                <div className="text-[11px] text-muted-foreground">
                  {s.is_active ? "Ativo" : "Inativo"}
                </div>
              </div>
              <Switch checked={s.is_active} onCheckedChange={() => toggleActive(s)} />
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8"
                onClick={() => setEditing(s)}
              >
                <Pencil className="w-3.5 h-3.5" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8 text-destructive hover:text-destructive"
                onClick={() => setDeleting(s)}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </li>
          ))}
        </ul>
      )}

      <SetorEditor
        open={creating || !!editing}
        editing={editing}
        empresaId={empresaId}
        onClose={() => {
          setCreating(false);
          setEditing(null);
        }}
        onSaved={() => {
          setCreating(false);
          setEditing(null);
          loadSetores();
        }}
      />

      <AlertDialog open={!!deleting} onOpenChange={(v) => !v && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir setor?</AlertDialogTitle>
            <AlertDialogDescription>Esta ação não pode ser desfeita.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function SetorEditor({
  open,
  editing,
  empresaId,
  onClose,
  onSaved,
}: {
  open: boolean;
  editing: Setor | null;
  empresaId: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [nome, setNome] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setNome(editing?.nome ?? "");
  }, [open, editing]);

  async function save() {
    const n = nome.trim();
    if (!n) {
      toast.error("Informe o nome do setor");
      return;
    }
    setBusy(true);
    if (editing) {
      const { error } = await supabase
        .from("setores" as never)
        .update({ nome: n } as never)
        .eq("id", editing.id);
      if (error) toast.error(error.message);
      else {
        toast.success("Setor atualizado");
        onSaved();
      }
    } else {
      const { error } = await supabase
        .from("setores" as never)
        .insert({ nome: n, empresa_id: empresaId } as never);
      if (error) toast.error(error.message);
      else {
        toast.success("Setor criado");
        onSaved();
      }
    }
    setBusy(false);
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{editing ? "Editar setor" : "Novo setor"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>Nome</Label>
            <Input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={120} />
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

/* -------------------------------------------------------------- */
/* Apps por Empresa tab                                            */
/* -------------------------------------------------------------- */

function AppsTab() {
  const [empresas, setEmpresas] = useState<Empresa[]>([]);
  const [empresaId, setEmpresaId] = useState<string>("");
  const [apps, setApps] = useState<App[]>([]);
  const [allowed, setAllowed] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("empresas" as never)
        .select("*")
        .order("nome", { ascending: true });
      const list = ((data ?? []) as unknown) as Empresa[];
      setEmpresas(list);
      if (!empresaId && list.length > 0) setEmpresaId(list[0].id);
    })();
  }, []);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("apps")
        .select("id, name, category, icon_emoji, is_active")
        .order("name", { ascending: true });
      setApps(((data ?? []) as any[]) as App[]);
    })();
  }, []);

  const loadAllowed = useCallback(async () => {
    if (!empresaId) {
      setAllowed(new Set());
      return;
    }
    const { data } = await supabase
      .from("empresa_apps" as never)
      .select("app_id")
      .eq("empresa_id", empresaId);
    setAllowed(new Set(((data ?? []) as any[]).map((r) => r.app_id)));
  }, [empresaId]);

  useEffect(() => {
    loadAllowed();
  }, [loadAllowed]);

  async function toggle(appId: string, enabled: boolean) {
    if (!empresaId) return;
    const { error } = enabled
      ? await supabase
          .from("empresa_apps" as never)
          .insert({ empresa_id: empresaId, app_id: appId } as never)
      : await supabase
          .from("empresa_apps" as never)
          .delete()
          .eq("empresa_id", empresaId)
          .eq("app_id", appId);
    if (error) toast.error(error.message);
    else {
      setAllowed((s) => {
        const n = new Set(s);
        if (enabled) n.add(appId);
        else n.delete(appId);
        return n;
      });
    }
  }

  async function bulk(enable: boolean) {
    if (!empresaId) return;
    setBusy(true);
    if (enable) {
      const rows = apps.map((a) => ({ empresa_id: empresaId, app_id: a.id }));
      const { error } = await supabase
        .from("empresa_apps" as never)
        .upsert(rows as never, { onConflict: "empresa_id,app_id" } as never);
      if (error) toast.error(error.message);
    } else {
      const { error } = await supabase
        .from("empresa_apps" as never)
        .delete()
        .eq("empresa_id", empresaId);
      if (error) toast.error(error.message);
    }
    setBusy(false);
    loadAllowed();
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Label className="shrink-0">Empresa</Label>
        <Select value={empresaId} onValueChange={setEmpresaId}>
          <SelectTrigger className="flex-1">
            <SelectValue placeholder="Selecione uma empresa" />
          </SelectTrigger>
          <SelectContent>
            {empresas.map((e) => (
              <SelectItem key={e.id} value={e.id}>
                {e.logo_emoji ?? "🏢"} {e.nome}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex items-center justify-end gap-2">
        <Button variant="secondary" size="sm" onClick={() => bulk(true)} disabled={busy || !empresaId}>
          Liberar todos
        </Button>
        <Button variant="secondary" size="sm" onClick={() => bulk(false)} disabled={busy || !empresaId}>
          Revogar todos
        </Button>
      </div>
      {apps.length === 0 ? (
        <p className="text-sm text-muted-foreground py-6 text-center">Nenhum app cadastrado.</p>
      ) : (
        <ul className="space-y-1.5 max-h-[50vh] overflow-y-auto pr-1">
          {apps.map((a) => {
            const checked = allowed.has(a.id);
            return (
              <li
                key={a.id}
                className="flex items-center gap-2 border border-border rounded-md p-2 bg-card"
              >
                <Checkbox
                  checked={checked}
                  onCheckedChange={(v) => toggle(a.id, !!v)}
                  aria-label={a.name}
                />
                <span className="text-lg">{a.icon_emoji}</span>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-sm truncate">{a.name}</div>
                  <div className="text-[11px] text-muted-foreground truncate">{a.category}</div>
                </div>
                {!a.is_active && (
                  <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
                    Inativo
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}


