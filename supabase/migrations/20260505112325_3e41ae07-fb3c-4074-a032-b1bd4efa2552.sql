-- Tabela de convites
CREATE TABLE public.invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  email text,
  access_mode access_mode NOT NULL DEFAULT 'specific',
  app_ids uuid[] NOT NULL DEFAULT '{}',
  expires_at timestamptz NOT NULL,
  max_uses int NOT NULL DEFAULT 1,
  uses_count int NOT NULL DEFAULT 0,
  revoked_at timestamptz,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.invites ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage invites"
  ON public.invites FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Tabela de solicitações de convite (públicas)
CREATE TABLE public.invite_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  name text NOT NULL,
  reason text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.invite_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can request invite"
  ON public.invite_requests FOR INSERT TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Admins view requests"
  ON public.invite_requests FOR SELECT TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins update requests"
  ON public.invite_requests FOR UPDATE TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins delete requests"
  ON public.invite_requests FOR DELETE TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Função para validar código (pública, segura)
CREATE OR REPLACE FUNCTION public.validate_invite_code(_code text, _email text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  inv public.invites;
BEGIN
  SELECT * INTO inv FROM public.invites WHERE code = _code;
  IF inv IS NULL THEN
    RETURN jsonb_build_object('valid', false, 'reason', 'Código inválido');
  END IF;
  IF inv.revoked_at IS NOT NULL THEN
    RETURN jsonb_build_object('valid', false, 'reason', 'Convite revogado');
  END IF;
  IF inv.expires_at < now() THEN
    RETURN jsonb_build_object('valid', false, 'reason', 'Convite expirado');
  END IF;
  IF inv.uses_count >= inv.max_uses THEN
    RETURN jsonb_build_object('valid', false, 'reason', 'Convite já utilizado');
  END IF;
  IF inv.email IS NOT NULL AND lower(inv.email) <> lower(_email) THEN
    RETURN jsonb_build_object('valid', false, 'reason', 'Convite não corresponde ao email');
  END IF;
  RETURN jsonb_build_object('valid', true, 'invite_id', inv.id);
END;
$$;

-- Função para consumir convite após signup (chamada autenticada)
CREATE OR REPLACE FUNCTION public.redeem_invite(_code text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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

  -- Aprovar perfil e definir modo
  UPDATE public.profiles
    SET status = 'approved'::profile_status,
        access_mode = inv.access_mode
    WHERE user_id = uid;

  -- Conceder apps específicos
  IF inv.access_mode = 'specific' AND array_length(inv.app_ids, 1) > 0 THEN
    FOREACH app_id IN ARRAY inv.app_ids LOOP
      INSERT INTO public.user_app_access (user_id, app_id)
      VALUES (uid, app_id)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  UPDATE public.invites SET uses_count = uses_count + 1 WHERE id = inv.id;

  RETURN jsonb_build_object('ok', true);
END;
$$;