
-- ========== Tables ==========
CREATE TABLE IF NOT EXISTS public.empresas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome text NOT NULL,
  logo_emoji text DEFAULT '🏢',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.empresas ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.setores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.empresas(id) ON DELETE CASCADE,
  nome text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.setores ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.empresa_apps (
  empresa_id uuid NOT NULL REFERENCES public.empresas(id) ON DELETE CASCADE,
  app_id uuid NOT NULL REFERENCES public.apps(id) ON DELETE CASCADE,
  PRIMARY KEY (empresa_id, app_id)
);
ALTER TABLE public.empresa_apps ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.superadmin_context (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  empresa_id uuid REFERENCES public.empresas(id) ON DELETE SET NULL,
  setor_id uuid REFERENCES public.setores(id) ON DELETE SET NULL,
  ativo boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.superadmin_context ENABLE ROW LEVEL SECURITY;

-- ========== Add columns ==========
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS empresa_id uuid REFERENCES public.empresas(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS setor_id uuid REFERENCES public.setores(id) ON DELETE SET NULL;

ALTER TABLE public.chat_messages
  ADD COLUMN IF NOT EXISTS empresa_id uuid REFERENCES public.empresas(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS setor_id uuid REFERENCES public.setores(id) ON DELETE SET NULL;

ALTER TABLE public.compromissos
  ADD COLUMN IF NOT EXISTS empresa_id uuid REFERENCES public.empresas(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS setor_id uuid REFERENCES public.setores(id) ON DELETE SET NULL;

ALTER TABLE public.comunicados
  ADD COLUMN IF NOT EXISTS empresa_id uuid REFERENCES public.empresas(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS setor_id uuid REFERENCES public.setores(id) ON DELETE SET NULL;

ALTER TABLE public.links_rapidos
  ADD COLUMN IF NOT EXISTS empresa_id uuid REFERENCES public.empresas(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS setor_id uuid REFERENCES public.setores(id) ON DELETE SET NULL;

ALTER TABLE public.invites
  ADD COLUMN IF NOT EXISTS empresa_id uuid REFERENCES public.empresas(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS setor_id uuid REFERENCES public.setores(id) ON DELETE SET NULL;

-- ========== Helper functions ==========
CREATE OR REPLACE FUNCTION public.get_my_empresa_id()
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT empresa_id FROM public.profiles WHERE user_id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.get_my_setor_id()
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT setor_id FROM public.profiles WHERE user_id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid() AND role = 'admin'::app_role
  );
$$;

CREATE OR REPLACE FUNCTION public.is_company_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid() AND role = 'company_admin'::app_role
  );
$$;

CREATE OR REPLACE FUNCTION public.get_effective_empresa_id()
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT CASE
    WHEN public.is_super_admin() THEN (
      SELECT CASE WHEN ativo THEN empresa_id ELSE NULL END
      FROM public.superadmin_context WHERE user_id = auth.uid()
    )
    ELSE public.get_my_empresa_id()
  END;
$$;

CREATE OR REPLACE FUNCTION public.get_effective_setor_id()
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT CASE
    WHEN public.is_super_admin() THEN (
      SELECT CASE WHEN ativo THEN setor_id ELSE NULL END
      FROM public.superadmin_context WHERE user_id = auth.uid()
    )
    ELSE public.get_my_setor_id()
  END;
$$;

-- ========== RLS: empresas ==========
CREATE POLICY "super_admin_all_empresas" ON public.empresas
  FOR ALL TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

CREATE POLICY "users_see_own_empresa" ON public.empresas
  FOR SELECT TO authenticated
  USING (id = public.get_my_empresa_id());

-- ========== RLS: setores ==========
CREATE POLICY "super_admin_all_setores" ON public.setores
  FOR ALL TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

CREATE POLICY "company_admin_manage_setores" ON public.setores
  FOR ALL TO authenticated
  USING (empresa_id = public.get_my_empresa_id() AND public.is_company_admin())
  WITH CHECK (empresa_id = public.get_my_empresa_id() AND public.is_company_admin());

CREATE POLICY "users_see_own_setores" ON public.setores
  FOR SELECT TO authenticated
  USING (empresa_id = public.get_my_empresa_id());

-- ========== RLS: empresa_apps ==========
CREATE POLICY "super_admin_all_empresa_apps" ON public.empresa_apps
  FOR ALL TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

CREATE POLICY "users_see_own_empresa_apps" ON public.empresa_apps
  FOR SELECT TO authenticated
  USING (empresa_id = public.get_my_empresa_id());

-- ========== RLS: superadmin_context ==========
CREATE POLICY "superadmin_own_context" ON public.superadmin_context
  FOR ALL TO authenticated
  USING (user_id = auth.uid() AND public.is_super_admin())
  WITH CHECK (user_id = auth.uid() AND public.is_super_admin());

-- ========== RLS: profiles ==========
DROP POLICY IF EXISTS "Authenticated users can view profiles" ON public.profiles;
CREATE POLICY "users_see_same_empresa_profiles" ON public.profiles
  FOR SELECT TO authenticated
  USING (
    public.is_super_admin()
    OR empresa_id IS NULL
    OR empresa_id = public.get_my_empresa_id()
  );

-- ========== RLS: chat_messages ==========
DROP POLICY IF EXISTS "Read general, own DMs, or group messages" ON public.chat_messages;
CREATE POLICY "isolated_chat_messages_select" ON public.chat_messages
  FOR SELECT TO authenticated
  USING (
    public.is_super_admin()
    OR (
      (empresa_id IS NULL OR empresa_id = public.get_effective_empresa_id())
      AND (setor_id IS NULL OR setor_id = public.get_effective_setor_id())
      AND (
        channel = 'geral'
        OR dm_from = (auth.jwt() ->> 'email')
        OR dm_to = (auth.jwt() ->> 'email')
        OR (group_id IS NOT NULL AND public.is_group_member(group_id, (auth.jwt() ->> 'email')))
      )
    )
  );

-- ========== RLS: compromissos ==========
DROP POLICY IF EXISTS "Authenticated can view compromissos" ON public.compromissos;
CREATE POLICY "isolated_compromissos_select" ON public.compromissos
  FOR SELECT TO authenticated
  USING (
    public.is_super_admin()
    OR empresa_id IS NULL
    OR (
      empresa_id = public.get_effective_empresa_id()
      AND (setor_id IS NULL OR setor_id = public.get_effective_setor_id())
    )
  );

-- ========== RLS: comunicados ==========
DROP POLICY IF EXISTS "Authenticated view comunicados" ON public.comunicados;
CREATE POLICY "isolated_comunicados_select" ON public.comunicados
  FOR SELECT TO authenticated
  USING (
    public.is_super_admin()
    OR empresa_id IS NULL
    OR (
      empresa_id = public.get_effective_empresa_id()
      AND (setor_id IS NULL OR setor_id = public.get_effective_setor_id())
    )
  );

-- ========== RLS: links_rapidos ==========
DROP POLICY IF EXISTS "Authenticated view links_rapidos" ON public.links_rapidos;
CREATE POLICY "isolated_links_select" ON public.links_rapidos
  FOR SELECT TO authenticated
  USING (
    public.is_super_admin()
    OR empresa_id IS NULL
    OR (
      empresa_id = public.get_effective_empresa_id()
      AND (setor_id IS NULL OR setor_id = public.get_effective_setor_id())
    )
  );

-- ========== Realtime ==========
ALTER PUBLICATION supabase_realtime ADD TABLE public.empresas;
ALTER PUBLICATION supabase_realtime ADD TABLE public.setores;
ALTER PUBLICATION supabase_realtime ADD TABLE public.empresa_apps;
ALTER PUBLICATION supabase_realtime ADD TABLE public.superadmin_context;

-- ========== Seed ==========
INSERT INTO public.empresas (id, nome, logo_emoji)
VALUES ('00000000-0000-0000-0000-000000000001', 'Vimer', '🎯')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.setores (empresa_id, nome)
SELECT '00000000-0000-0000-0000-000000000001', s.nome
FROM (VALUES ('Produção'), ('Comercial')) AS s(nome)
WHERE NOT EXISTS (
  SELECT 1 FROM public.setores
  WHERE empresa_id = '00000000-0000-0000-0000-000000000001' AND nome = s.nome
);
