
-- 1. Replace INSERT policies with tenant-aware ones (preserving authorship constraints)

-- chat_messages
DROP POLICY IF EXISTS "Authenticated insert as self" ON public.chat_messages;
CREATE POLICY "tenant_chat_insert" ON public.chat_messages
  FOR INSERT TO authenticated
  WITH CHECK (
    criado_por = (auth.jwt() ->> 'email')
    AND (
      channel = 'geral'
      OR dm_from = (auth.jwt() ->> 'email')
      OR (group_id IS NOT NULL AND public.is_group_member(group_id, (auth.jwt() ->> 'email')))
    )
    AND (empresa_id IS NULL OR empresa_id = public.get_effective_empresa_id())
  );

-- compromissos
DROP POLICY IF EXISTS "Creator can insert compromissos" ON public.compromissos;
CREATE POLICY "tenant_compromissos_insert" ON public.compromissos
  FOR INSERT TO authenticated
  WITH CHECK (
    criado_por = (auth.jwt() ->> 'email')
    AND (empresa_id IS NULL OR empresa_id = public.get_effective_empresa_id())
  );

-- comunicados
DROP POLICY IF EXISTS "Authenticated insert comunicados" ON public.comunicados;
CREATE POLICY "tenant_comunicados_insert" ON public.comunicados
  FOR INSERT TO authenticated
  WITH CHECK (
    criado_por = (auth.jwt() ->> 'email')
    AND (empresa_id IS NULL OR empresa_id = public.get_effective_empresa_id())
  );

-- links_rapidos
DROP POLICY IF EXISTS "Admin insert links_rapidos" ON public.links_rapidos;
CREATE POLICY "tenant_links_insert" ON public.links_rapidos
  FOR INSERT TO authenticated
  WITH CHECK (
    (
      public.is_super_admin()
      OR public.is_company_admin()
      OR public.has_role(auth.uid(), 'admin'::app_role)
    )
    AND (empresa_id IS NULL OR empresa_id = public.get_effective_empresa_id())
  );

-- 2. Update redeem_invite to copy empresa_id + setor_id into profile
CREATE OR REPLACE FUNCTION public.redeem_invite(_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  inv public.invites;
  uid uuid := auth.uid();
  user_email text;
  app_id uuid;
BEGIN
  IF uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'Não autenticado');
  END IF;
  SELECT email INTO user_email FROM auth.users WHERE id = uid;

  SELECT * INTO inv FROM public.invites WHERE code = _code FOR UPDATE;
  IF inv IS NULL OR inv.revoked_at IS NOT NULL OR inv.expires_at < now() OR inv.uses_count >= inv.max_uses THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'Convite inválido');
  END IF;
  IF inv.email IS NOT NULL AND lower(inv.email) <> lower(user_email) THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'Email não corresponde');
  END IF;

  UPDATE public.profiles
    SET status = 'approved'::profile_status,
        access_mode = inv.access_mode,
        empresa_id = COALESCE(inv.empresa_id, empresa_id),
        setor_id = COALESCE(inv.setor_id, setor_id)
    WHERE user_id = uid;

  IF inv.access_mode = 'specific' AND array_length(inv.app_ids, 1) > 0 THEN
    FOREACH app_id IN ARRAY inv.app_ids LOOP
      INSERT INTO public.user_app_access (user_id, app_id)
      VALUES (uid, app_id) ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  UPDATE public.invites SET uses_count = uses_count + 1 WHERE id = inv.id;
  INSERT INTO public.invite_redemptions (invite_id, user_id, email)
  VALUES (inv.id, uid, user_email);

  RETURN jsonb_build_object('ok', true);
END;
$function$;

-- 3. Update handle_new_user to also copy empresa_id + setor_id from invite
CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  inv_code text;
  inv public.invites;
  app_id uuid;
  is_super boolean;
  meta_full_name text;
  meta_phone text;
  meta_company text;
BEGIN
  is_super := (NEW.email = 'lula1973@gmail.com');
  inv_code := NEW.raw_user_meta_data->>'invite_code';
  meta_full_name := NULLIF(btrim(NEW.raw_user_meta_data->>'full_name'), '');
  meta_phone := NULLIF(btrim(NEW.raw_user_meta_data->>'phone'), '');
  meta_company := NULLIF(btrim(NEW.raw_user_meta_data->>'company'), '');

  IF NOT is_super AND inv_code IS NOT NULL THEN
    SELECT * INTO inv FROM public.invites WHERE code = inv_code FOR UPDATE;
    IF inv IS NULL OR inv.revoked_at IS NOT NULL OR inv.expires_at < now()
       OR inv.uses_count >= inv.max_uses
       OR (inv.email IS NOT NULL AND lower(inv.email) <> lower(NEW.email)) THEN
      inv := NULL;
    END IF;
  END IF;

  INSERT INTO public.profiles (
    user_id, email, full_name, phone, company, status, access_mode,
    mostrar_agenda, mostrar_mural, mostrar_links, calendar_mode,
    empresa_id, setor_id
  )
  VALUES (
    NEW.id, NEW.email, meta_full_name, meta_phone, meta_company,
    CASE WHEN is_super THEN 'approved'::profile_status
         WHEN inv.id IS NOT NULL THEN 'approved'::profile_status
         ELSE 'pending'::profile_status END,
    CASE WHEN is_super THEN 'all'::access_mode
         WHEN inv.id IS NOT NULL THEN inv.access_mode
         ELSE 'specific'::access_mode END,
    COALESCE(inv.mostrar_agenda, true),
    COALESCE(inv.mostrar_mural, true),
    COALESCE(inv.mostrar_links, true),
    COALESCE(inv.calendar_mode, 'calendario'),
    inv.empresa_id,
    inv.setor_id
  )
  ON CONFLICT (user_id) DO NOTHING;

  IF is_super THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'admin'::app_role) ON CONFLICT DO NOTHING;
  END IF;

  IF inv.id IS NOT NULL THEN
    IF inv.access_mode = 'specific' AND array_length(inv.app_ids, 1) > 0 THEN
      FOREACH app_id IN ARRAY inv.app_ids LOOP
        INSERT INTO public.user_app_access (user_id, app_id)
        VALUES (NEW.id, app_id) ON CONFLICT DO NOTHING;
      END LOOP;
    END IF;
    UPDATE public.invites SET uses_count = uses_count + 1 WHERE id = inv.id;
    INSERT INTO public.invite_redemptions (invite_id, user_id, email)
    VALUES (inv.id, NEW.id, NEW.email);
  END IF;

  RETURN NEW;
END;
$function$;
