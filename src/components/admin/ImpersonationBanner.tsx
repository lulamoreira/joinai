import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useSuperAdmin } from "@/lib/superAdmin";
import { Button } from "@/components/ui/button";

/**
 * Persistent banner shown at the top of the hub when a super admin has an
 * active impersonation context. Cannot be dismissed except by clicking
 * "Sair do contexto".
 */
export function ImpersonationBanner() {
  const {
    isSuperAdmin,
    context,
    deactivateContext,
    profileEmpresaId,
    profileSetorId,
  } = useSuperAdmin();
  const [empresaNome, setEmpresaNome] = useState<string>("");
  const [setorNome, setSetorNome] = useState<string | null>(null);

  const ativo = !!context?.ativo;
  const impersonating = isSuperAdmin && ativo;
  // For super admin: show the impersonation context. For everyone else: show
  // their own empresa/setor as a breadcrumb.
  const empresaId = impersonating
    ? context?.empresa_id ?? null
    : profileEmpresaId;
  const setorId = impersonating
    ? context?.setor_id ?? null
    : profileSetorId;

  useEffect(() => {
    if (!empresaId) {
      setEmpresaNome("");
      setSetorNome(null);
      return;
    }
    let cancel = false;
    (async () => {
      const { data: emp } = await supabase
        .from("empresas" as never)
        .select("nome, logo_emoji")
        .eq("id", empresaId)
        .maybeSingle();
      if (!cancel) setEmpresaNome((emp as any)?.nome ?? "—");
      if (setorId) {
        const { data: s } = await supabase
          .from("setores" as never)
          .select("nome")
          .eq("id", setorId)
          .maybeSingle();
        if (!cancel) setSetorNome((s as any)?.nome ?? null);
      } else {
        if (!cancel) setSetorNome(null);
      }
    })();
    return () => {
      cancel = true;
    };
  }, [empresaId, setorId]);

  // Super admin without active context: nothing to show.
  // Regular user without empresa: nothing to show.
  if (isSuperAdmin && !ativo) return null;
  if (!empresaId) return null;

  if (impersonating) {
    return (
      <div className="sticky top-14 z-20 w-full bg-primary text-primary-foreground border-b border-primary/40 shadow-sm">
        <div className="mx-auto max-w-6xl px-3 sm:px-4 py-2.5 flex items-center justify-between gap-3 text-sm">
          <div className="min-w-0 flex items-center gap-2 font-semibold tracking-tight">
            <span aria-hidden className="text-base">👑</span>
            <span className="truncate">{empresaNome || "…"}</span>
            <span aria-hidden className="opacity-60">·</span>
            <span className="truncate opacity-90">
              {setorNome ?? "Todos os setores"}
            </span>
          </div>
          <Button
            variant="secondary"
            size="sm"
            className="shrink-0"
            onClick={() => deactivateContext()}
          >
            Sair da empresa
          </Button>
        </div>
      </div>
    );
  }

  // Regular user / company_admin: subtle breadcrumb of their tenant.
  return (
    <div className="sticky top-14 z-20 w-full bg-muted/60 text-muted-foreground border-b border-border backdrop-blur supports-[backdrop-filter]:bg-muted/40">
      <div className="mx-auto max-w-6xl px-3 sm:px-4 py-1.5 flex items-center gap-2 text-xs">
        <span aria-hidden>🏢</span>
        <span className="truncate font-medium text-foreground">
          {empresaNome || "…"}
        </span>
        <span aria-hidden className="opacity-60">·</span>
        <span className="truncate">
          {setorNome ?? "Todos os setores"}
        </span>
      </div>
    </div>
  );
}
