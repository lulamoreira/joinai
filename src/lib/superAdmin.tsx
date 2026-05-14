import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";

/* -------------------------------------------------------------- */
/* Types                                                          */
/* -------------------------------------------------------------- */

export type SuperAdminContext = {
  empresa_id: string | null;
  setor_id: string | null;
  ativo: boolean;
};

export type Empresa = {
  id: string;
  nome: string;
  logo_emoji: string | null;
  is_active: boolean;
  created_at: string;
};

export type Setor = {
  id: string;
  empresa_id: string;
  nome: string;
  is_active: boolean;
};

type Ctx = {
  isSuperAdmin: boolean;
  isCompanyAdmin: boolean;
  context: SuperAdminContext | null;
  isLoadingContext: boolean;
  activateContext: (empresaId: string, setorId?: string | null) => Promise<boolean>;
  deactivateContext: () => Promise<boolean>;

  /** Empresa/setor effective for inserts (impersonation > profile). */
  effectiveEmpresaId: string | null;
  effectiveSetorId: string | null;

  /** Profile-resolved values (raw, not impersonated). */
  profileEmpresaId: string | null;
  profileSetorId: string | null;

  /** Set of super admin user_ids (used to filter listings). */
  superAdminUserIds: Set<string>;
  /** Set of super admin emails (used to filter listings keyed by email). */
  superAdminEmails: Set<string>;

  reload: () => Promise<void>;
};

const SuperAdminCtx = createContext<Ctx | undefined>(undefined);

/* -------------------------------------------------------------- */
/* Provider                                                       */
/* -------------------------------------------------------------- */

export function SuperAdminProvider({ children }: { children: ReactNode }) {
  const { user, isAdmin } = useAuth();
  const myUserId = user?.id ?? "";
  const myEmail = (user?.email ?? "").toLowerCase();

  const [context, setContext] = useState<SuperAdminContext | null>(null);
  const [isLoadingContext, setLoading] = useState(true);
  const [profileEmpresaId, setProfileEmpresaId] = useState<string | null>(null);
  const [profileSetorId, setProfileSetorId] = useState<string | null>(null);
  const [superAdminUserIds, setSuperAdminUserIds] = useState<Set<string>>(new Set());
  const [superAdminEmails, setSuperAdminEmails] = useState<Set<string>>(new Set());
  const [isCompanyAdmin, setIsCompanyAdmin] = useState(false);

  const isSuperAdmin = isAdmin;

  const loadContext = useCallback(async () => {
    if (!myUserId) {
      setContext(null);
      setProfileEmpresaId(null);
      setProfileSetorId(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    const [{ data: prof }, ctxRes, { data: roles }, { data: myRoles }] = await Promise.all([
      supabase
        .from("profiles")
        .select("empresa_id, setor_id")
        .eq("user_id", myUserId)
        .maybeSingle(),
      isSuperAdmin
        ? supabase
            .from("superadmin_context" as never)
            .select("empresa_id, setor_id, ativo")
            .eq("user_id", myUserId)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      supabase
        .from("user_roles")
        .select("user_id")
        .eq("role", "admin"),
      supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", myUserId),
    ]);
    setProfileEmpresaId((prof as any)?.empresa_id ?? null);
    setProfileSetorId((prof as any)?.setor_id ?? null);
    setIsCompanyAdmin(((myRoles ?? []) as any[]).some((r) => r.role === "company_admin"));
    if (isSuperAdmin) {
      const c = (ctxRes as { data: SuperAdminContext | null }).data;
      setContext(c ?? { empresa_id: null, setor_id: null, ativo: false });
    } else {
      setContext(null);
    }

    // Build admin filter sets. Look up emails for admin user_ids.
    const ids = new Set<string>(((roles ?? []) as any[]).map((r) => r.user_id));
    setSuperAdminUserIds(ids);
    if (ids.size > 0) {
      const { data: adminProfs } = await supabase
        .from("profiles")
        .select("user_id, email")
        .in("user_id", Array.from(ids));
      const emails = new Set<string>();
      ((adminProfs ?? []) as any[]).forEach((p) => {
        if (p.email) emails.add((p.email as string).toLowerCase());
      });
      setSuperAdminEmails(emails);
    } else {
      setSuperAdminEmails(new Set());
    }
    setLoading(false);
  }, [myUserId, isSuperAdmin]);

  useEffect(() => {
    loadContext();
  }, [loadContext]);

  // Realtime: react to context flips and admin role changes.
  useEffect(() => {
    if (!myUserId) return;
    const ch = supabase
      .channel(`superadmin-ctx-${myUserId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "superadmin_context", filter: `user_id=eq.${myUserId}` },
        () => loadContext(),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "user_roles" },
        () => loadContext(),
      )
      .subscribe();
    return () => {
      try { supabase.removeChannel(ch); } catch { /* noop */ }
    };
  }, [myUserId, loadContext]);

  const activateContext = useCallback(
    async (empresaId: string, setorId?: string | null) => {
      if (!isSuperAdmin || !myUserId) return false;
      const { error } = await supabase
        .from("superadmin_context" as never)
        .upsert(
          {
            user_id: myUserId,
            empresa_id: empresaId,
            setor_id: setorId ?? null,
            ativo: true,
            updated_at: new Date().toISOString(),
          } as never,
          { onConflict: "user_id" } as never,
        );
      if (error) return false;
      setContext({ empresa_id: empresaId, setor_id: setorId ?? null, ativo: true });
      return true;
    },
    [isSuperAdmin, myUserId],
  );

  const deactivateContext = useCallback(async () => {
    if (!isSuperAdmin || !myUserId) return false;
    const { error } = await supabase
      .from("superadmin_context" as never)
      .upsert(
        {
          user_id: myUserId,
          ativo: false,
          updated_at: new Date().toISOString(),
        } as never,
        { onConflict: "user_id" } as never,
      );
    if (error) return false;
    setContext((c) => ({ empresa_id: c?.empresa_id ?? null, setor_id: c?.setor_id ?? null, ativo: false }));
    return true;
  }, [isSuperAdmin, myUserId]);

  const effectiveEmpresaId = useMemo(() => {
    if (isSuperAdmin && context?.ativo) return context.empresa_id ?? null;
    return profileEmpresaId;
  }, [isSuperAdmin, context, profileEmpresaId]);

  const effectiveSetorId = useMemo(() => {
    if (isSuperAdmin && context?.ativo) return context.setor_id ?? null;
    return profileSetorId;
  }, [isSuperAdmin, context, profileSetorId]);

  const value = useMemo<Ctx>(
    () => ({
      isSuperAdmin,
      isCompanyAdmin,
      context,
      isLoadingContext,
      activateContext,
      deactivateContext,
      effectiveEmpresaId,
      effectiveSetorId,
      profileEmpresaId,
      profileSetorId,
      superAdminUserIds,
      superAdminEmails,
      reload: loadContext,
    }),
    [
      isSuperAdmin,
      isCompanyAdmin,
      context,
      isLoadingContext,
      activateContext,
      deactivateContext,
      effectiveEmpresaId,
      effectiveSetorId,
      profileEmpresaId,
      profileSetorId,
      superAdminUserIds,
      superAdminEmails,
      loadContext,
    ],
  );

  // Filter helpers exclude super admins UNLESS the current user is themselves
  // a super admin in active context (then they should see themselves normally).
  // Returning the raw sets here keeps consumers in control; they apply the
  // self-exemption per call.

  return <SuperAdminCtx.Provider value={value}>{children}</SuperAdminCtx.Provider>;
}

export function useSuperAdmin(): Ctx {
  const ctx = useContext(SuperAdminCtx);
  if (!ctx) {
    // Safe defaults if used outside provider (e.g. login screen).
    return {
      isSuperAdmin: false,
      isCompanyAdmin: false,
      context: null,
      isLoadingContext: false,
      activateContext: async () => false,
      deactivateContext: async () => false,
      effectiveEmpresaId: null,
      effectiveSetorId: null,
      profileEmpresaId: null,
      profileSetorId: null,
      superAdminUserIds: new Set(),
      superAdminEmails: new Set(),
      reload: async () => {},
    };
  }
  return ctx;
}

/**
 * Returns the empresa_id/setor_id to inject into row inserts so the row is
 * scoped to the current effective tenant. When values are null, omit them
 * (the underlying tables allow NULL until rows are tenant-assigned).
 */
export function useInsertContext(): { empresa_id?: string; setor_id?: string } {
  const { isSuperAdmin, context, profileEmpresaId, profileSetorId } = useSuperAdmin();
  return useMemo(() => {
    const out: { empresa_id?: string; setor_id?: string } = {};
    if (isSuperAdmin) {
      // Super admin: stamp empresa from active context, never a setor.
      if (context?.ativo && context.empresa_id) out.empresa_id = context.empresa_id;
    } else {
      if (profileEmpresaId) out.empresa_id = profileEmpresaId;
      if (profileSetorId) out.setor_id = profileSetorId;
    }
    return out;
  }, [isSuperAdmin, context, profileEmpresaId, profileSetorId]);
}

/**
 * Gate for participation actions (sending messages, creating compromissos,
 * posting comunicados). Super admins must have an active empresa context
 * before participating. Regular users always pass.
 */
export function useCanParticipate() {
  const { isSuperAdmin, context } = useSuperAdmin();
  const canParticipate = !isSuperAdmin || !!context?.ativo;
  const requireParticipation = useCallback(() => {
    if (canParticipate) return true;
    toast.error("Selecione uma empresa para participar primeiro");
    return false;
  }, [canParticipate]);
  return { canParticipate, requireParticipation };
}

/**
 * Returns a predicate that, given a profile-like row, tells whether it should
 * be hidden (i.e. it belongs to a super admin who is not currently
 * impersonating into this empresa).
 *
 * Self-exception: if the current user IS a super admin AND has an active
 * impersonation context, they should appear normally to themselves.
 */
export function useHideSuperAdmins() {
  const { superAdminUserIds, superAdminEmails, isSuperAdmin, context } = useSuperAdmin();
  const { user } = useAuth();
  const myUserId = user?.id ?? "";
  const myEmail = (user?.email ?? "").toLowerCase();
  const selfExempt = isSuperAdmin && !!context?.ativo;
  return useMemo(
    () => ({
      shouldHideUserId: (userId: string | null | undefined) => {
        if (!userId) return false;
        if (selfExempt && userId === myUserId) return false;
        return superAdminUserIds.has(userId);
      },
      shouldHideEmail: (email: string | null | undefined) => {
        if (!email) return false;
        const e = email.toLowerCase();
        if (selfExempt && e === myEmail) return false;
        return superAdminEmails.has(e);
      },
    }),
    [superAdminUserIds, superAdminEmails, selfExempt, myUserId, myEmail],
  );
}
