
-- 1) Invites: visibility + calendar mode
ALTER TABLE public.invites
  ADD COLUMN IF NOT EXISTS mostrar_agenda boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS mostrar_mural boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS mostrar_links boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS calendar_mode text NOT NULL DEFAULT 'calendario'
    CHECK (calendar_mode IN ('calendario','folhinha'));

-- 2) Profiles: persist calendar_mode
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS calendar_mode text NOT NULL DEFAULT 'calendario'
    CHECK (calendar_mode IN ('calendario','folhinha'));

-- 3) Update handle_new_user to apply invite prefs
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
BEGIN
  is_super := (NEW.email = 'lula1973@gmail.com');
  inv_code := NEW.raw_user_meta_data->>'invite_code';
  meta_full_name := NULLIF(btrim(NEW.raw_user_meta_data->>'full_name'), '');
  meta_phone := NULLIF(btrim(NEW.raw_user_meta_data->>'phone'), '');

  IF NOT is_super AND inv_code IS NOT NULL THEN
    SELECT * INTO inv FROM public.invites WHERE code = inv_code FOR UPDATE;
    IF inv IS NULL OR inv.revoked_at IS NOT NULL OR inv.expires_at < now()
       OR inv.uses_count >= inv.max_uses
       OR (inv.email IS NOT NULL AND lower(inv.email) <> lower(NEW.email)) THEN
      inv := NULL;
    END IF;
  END IF;

  INSERT INTO public.profiles (
    user_id, email, full_name, phone, status, access_mode,
    mostrar_agenda, mostrar_mural, mostrar_links, calendar_mode
  )
  VALUES (
    NEW.id, NEW.email, meta_full_name, meta_phone,
    CASE WHEN is_super THEN 'approved'::profile_status
         WHEN inv.id IS NOT NULL THEN 'approved'::profile_status
         ELSE 'pending'::profile_status END,
    CASE WHEN is_super THEN 'all'::access_mode
         WHEN inv.id IS NOT NULL THEN inv.access_mode
         ELSE 'specific'::access_mode END,
    COALESCE(inv.mostrar_agenda, true),
    COALESCE(inv.mostrar_mural, true),
    COALESCE(inv.mostrar_links, true),
    COALESCE(inv.calendar_mode, 'calendario')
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

-- Allow users to update their own calendar_mode (currently protect_profile_fields blocks it).
-- Update protector to allow calendar_mode changes by the user.
CREATE OR REPLACE FUNCTION public.protect_profile_fields()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;
  IF public.has_role(auth.uid(), 'admin'::app_role) THEN
    RETURN NEW;
  END IF;
  IF NEW.user_id IS DISTINCT FROM OLD.user_id
     OR NEW.email IS DISTINCT FROM OLD.email
     OR NEW.status IS DISTINCT FROM OLD.status
     OR NEW.access_mode IS DISTINCT FROM OLD.access_mode
     OR NEW.permitir_agenda IS DISTINCT FROM OLD.permitir_agenda
     OR NEW.permitir_mural IS DISTINCT FROM OLD.permitir_mural
     OR NEW.permitir_links IS DISTINCT FROM OLD.permitir_links THEN
    RAISE EXCEPTION 'Você só pode alterar nome, telefone e suas preferências de exibição';
  END IF;
  RETURN NEW;
END;
$function$;

-- 4) Personal links table
CREATE TABLE IF NOT EXISTS public.personal_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  nome text NOT NULL,
  url text NOT NULL,
  icone_emoji text NOT NULL DEFAULT '🔗',
  categoria text NOT NULL DEFAULT 'Pessoal',
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.personal_links ENABLE ROW LEVEL SECURITY;

CREATE POLICY "personal_links_select_own"
  ON public.personal_links FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "personal_links_insert_own"
  ON public.personal_links FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "personal_links_update_own"
  ON public.personal_links FOR UPDATE TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "personal_links_delete_own"
  ON public.personal_links FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

CREATE TRIGGER personal_links_touch
  BEFORE UPDATE ON public.personal_links
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- 5) App settings (key/value), e.g. company_name
CREATE TABLE IF NOT EXISTS public.app_settings (
  key text PRIMARY KEY,
  value text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "app_settings_select_all"
  ON public.app_settings FOR SELECT TO authenticated, anon
  USING (true);

CREATE POLICY "app_settings_admin_insert"
  ON public.app_settings FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "app_settings_admin_update"
  ON public.app_settings FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "app_settings_admin_delete"
  ON public.app_settings FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));

INSERT INTO public.app_settings (key, value) VALUES ('company_name', '')
ON CONFLICT (key) DO NOTHING;
