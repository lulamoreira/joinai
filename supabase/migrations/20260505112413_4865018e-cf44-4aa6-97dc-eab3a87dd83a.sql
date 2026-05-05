CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  inv_code text;
  inv public.invites;
  app_id uuid;
  is_super boolean;
BEGIN
  is_super := (NEW.email = 'lula1973@gmail.com');
  inv_code := NEW.raw_user_meta_data->>'invite_code';

  IF NOT is_super AND inv_code IS NOT NULL THEN
    SELECT * INTO inv FROM public.invites WHERE code = inv_code FOR UPDATE;
    IF inv IS NULL OR inv.revoked_at IS NOT NULL OR inv.expires_at < now()
       OR inv.uses_count >= inv.max_uses
       OR (inv.email IS NOT NULL AND lower(inv.email) <> lower(NEW.email)) THEN
      inv := NULL;
    END IF;
  END IF;

  INSERT INTO public.profiles (user_id, email, status, access_mode)
  VALUES (
    NEW.id,
    NEW.email,
    CASE
      WHEN is_super THEN 'approved'::profile_status
      WHEN inv.id IS NOT NULL THEN 'approved'::profile_status
      ELSE 'pending'::profile_status
    END,
    CASE
      WHEN is_super THEN 'all'::access_mode
      WHEN inv.id IS NOT NULL THEN inv.access_mode
      ELSE 'specific'::access_mode
    END
  )
  ON CONFLICT (user_id) DO NOTHING;

  IF is_super THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'admin'::app_role)
    ON CONFLICT DO NOTHING;
  END IF;

  IF inv.id IS NOT NULL THEN
    IF inv.access_mode = 'specific' AND array_length(inv.app_ids, 1) > 0 THEN
      FOREACH app_id IN ARRAY inv.app_ids LOOP
        INSERT INTO public.user_app_access (user_id, app_id)
        VALUES (NEW.id, app_id)
        ON CONFLICT DO NOTHING;
      END LOOP;
    END IF;
    UPDATE public.invites SET uses_count = uses_count + 1 WHERE id = inv.id;
  END IF;

  RETURN NEW;
END;
$function$;

-- Garante que o trigger existe (no schema atual nenhum trigger está listado)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();