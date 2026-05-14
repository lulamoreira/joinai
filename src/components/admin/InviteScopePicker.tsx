import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useSuperAdmin } from "@/lib/superAdmin";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type Empresa = { id: string; nome: string };
type Setor = { id: string; nome: string; empresa_id: string };

/**
 * Empresa/setor picker for invite create/edit. Behavior depends on role:
 * - Super admin without active context: free choice of empresa + setor.
 * - Super admin with active context: locked to context, hidden.
 * - Company admin: empresa locked to their own, setor selectable.
 * - Regular admin (no tenant role): renders nothing (legacy behavior).
 */
export function InviteScopePicker({
  empresaId,
  setorId,
  onChange,
}: {
  empresaId: string | null;
  setorId: string | null;
  onChange: (empresaId: string | null, setorId: string | null) => void;
}) {
  const {
    isSuperAdmin,
    isCompanyAdmin,
    context,
    profileEmpresaId,
  } = useSuperAdmin();

  const [empresas, setEmpresas] = useState<Empresa[]>([]);
  const [setores, setSetores] = useState<Setor[]>([]);

  const impersonating = isSuperAdmin && !!context?.ativo;

  // Auto-sync defaults from role/context
  useEffect(() => {
    if (impersonating) {
      const e = context?.empresa_id ?? null;
      const s = context?.setor_id ?? null;
      if (empresaId !== e || setorId !== s) onChange(e, s);
      return;
    }
    if (isCompanyAdmin && !isSuperAdmin) {
      if (empresaId !== profileEmpresaId) onChange(profileEmpresaId, setorId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [impersonating, isCompanyAdmin, isSuperAdmin, profileEmpresaId, context?.empresa_id, context?.setor_id]);

  // Load empresas (RLS scopes them)
  useEffect(() => {
    if (!isSuperAdmin && !isCompanyAdmin) return;
    if (impersonating) return;
    (async () => {
      const { data } = await supabase
        .from("empresas" as never)
        .select("id, nome")
        .eq("is_active", true)
        .order("nome");
      setEmpresas(((data ?? []) as any[]) as Empresa[]);
    })();
  }, [isSuperAdmin, isCompanyAdmin, impersonating]);

  // Load setores for current empresa
  useEffect(() => {
    const eid = empresaId;
    if (!eid) {
      setSetores([]);
      return;
    }
    (async () => {
      const { data } = await supabase
        .from("setores" as never)
        .select("id, nome, empresa_id")
        .eq("empresa_id", eid)
        .eq("is_active", true)
        .order("nome");
      setSetores(((data ?? []) as any[]) as Setor[]);
    })();
  }, [empresaId]);

  // Hidden when impersonating or when user has no tenant role
  if (impersonating) return null;
  if (!isSuperAdmin && !isCompanyAdmin) return null;

  const showEmpresa = isSuperAdmin && !isCompanyAdmin; // company admin sees only setor

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-border">
      {showEmpresa && (
        <div className="space-y-1.5">
          <Label className="text-xs">Empresa</Label>
          <Select
            value={empresaId ?? ""}
            onValueChange={(v) => onChange(v || null, null)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Selecionar empresa" />
            </SelectTrigger>
            <SelectContent>
              {empresas.map((e) => (
                <SelectItem key={e.id} value={e.id}>
                  {e.nome}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
      <div className="space-y-1.5">
        <Label className="text-xs">
          Setor {empresaId ? "" : "(escolha empresa primeiro)"}
        </Label>
        <Select
          value={setorId ?? "__none"}
          onValueChange={(v) => onChange(empresaId, v === "__none" ? null : v)}
          disabled={!empresaId}
        >
          <SelectTrigger>
            <SelectValue placeholder="Todos os setores" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__none">Todos os setores</SelectItem>
            {setores.map((s) => (
              <SelectItem key={s.id} value={s.id}>
                {s.nome}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}