import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

export interface UserCompanyOption { id: string; nome: string }
export interface UserCompanySelectorProps {
  userId: string;
  email: string;
  empresaId: string | null;
  empresas: readonly UserCompanyOption[];
  onSaved: () => void;
}

export function UserCompanySelector({ userId, email, empresaId, empresas, onSaved }: UserCompanySelectorProps) {
  const [saving, setSaving] = useState(false);
  async function assign(value: string) {
    const empresa_id = value === "__none" ? null : value;
    if (empresa_id === empresaId) return;
    if (empresa_id && !empresas.some((empresa) => empresa.id === empresa_id)) return;
    setSaving(true);
    try {
      // Clear the previous sector whenever company changes; the database validates authorization.
      const { data, error } = await supabase.from("profiles")
        .update({ empresa_id, setor_id: null }).eq("user_id", userId).select("user_id").single();
      if (error) throw error;
      if (!data) throw new Error("Não foi possível confirmar o vínculo");
      toast.success("Empresa do usuário atualizada");
      onSaved();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível atualizar a empresa");
    } finally {
      setSaving(false);
    }
  }
  return (
    <div className="space-y-1.5 border-t border-border pt-3">
      <Label htmlFor={`empresa-${userId}`}>Empresa</Label>
      <Select value={empresaId ?? "__none"} onValueChange={(value) => void assign(value)} disabled={saving}>
        <SelectTrigger id={`empresa-${userId}`} aria-label={`Empresa de ${email}`} className="w-full min-w-0">
          <SelectValue placeholder="Selecionar empresa" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="__none">Sem empresa vinculada</SelectItem>
          {empresas.map((empresa) => <SelectItem key={empresa.id} value={empresa.id}>{empresa.nome}</SelectItem>)}
        </SelectContent>
      </Select>
      {saving && <p className="text-xs text-muted-foreground" role="status">Salvando…</p>}
    </div>
  );
}