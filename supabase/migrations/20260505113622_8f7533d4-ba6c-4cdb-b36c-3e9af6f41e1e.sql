
CREATE TABLE IF NOT EXISTS public.invite_redemptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invite_id uuid NOT NULL REFERENCES public.invites(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  email text NOT NULL,
  redeemed_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_invite_redemptions_invite ON public.invite_redemptions(invite_id);

ALTER TABLE public.invite_redemptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins view redemptions"
ON public.invite_redemptions FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users view own redemptions"
ON public.invite_redemptions FOR SELECT TO authenticated
USING (auth.uid() = user_id);

-- Update handle_new_user to log redemption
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
    NEW.id, NEW.email,
    CASE WHEN is_super THEN 'approved'::profile_status
         WHEN inv.id IS NOT NULL THEN 'approved'::profile_status
         ELSE 'pending'::profile_status END,
    CASE WHEN is_super THEN 'all'::access_mode
         WHEN inv.id IS NOT NULL THEN inv.access_mode
         ELSE 'specific'::access_mode END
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

-- Update redeem_invite to log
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
    SET status = 'approved'::profile_status, access_mode = inv.access_mode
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

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.redeem_invite(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.redeem_invite(text) TO authenticated;
