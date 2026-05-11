
-- 1) Profiles: status + birthday
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS user_status text NOT NULL DEFAULT 'disponivel',
  ADD COLUMN IF NOT EXISTS status_updated_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS data_nascimento date,
  ADD COLUMN IF NOT EXISTS exibir_aniversario boolean NOT NULL DEFAULT true;

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_user_status_check;
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_user_status_check
  CHECK (user_status IN ('disponivel','reuniao','home_office','fora'));

-- Allow users to update their own status/birthday/exibir_aniversario via the
-- existing "Users update own profile" policy; protect_profile_fields trigger
-- already permits non-restricted columns.

-- 2) Comunicados
CREATE TABLE IF NOT EXISTS public.comunicados (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  titulo text NOT NULL CHECK (char_length(btrim(titulo)) BETWEEN 1 AND 100),
  conteudo text NOT NULL CHECK (char_length(btrim(conteudo)) BETWEEN 1 AND 1000),
  criado_por text NOT NULL,
  fixado boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.comunicados ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated view comunicados" ON public.comunicados;
CREATE POLICY "Authenticated view comunicados"
  ON public.comunicados FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Authenticated insert comunicados" ON public.comunicados;
CREATE POLICY "Authenticated insert comunicados"
  ON public.comunicados FOR INSERT TO authenticated
  WITH CHECK (criado_por = (auth.jwt() ->> 'email'));

DROP POLICY IF EXISTS "Creator update comunicados" ON public.comunicados;
CREATE POLICY "Creator update comunicados"
  ON public.comunicados FOR UPDATE TO authenticated
  USING (criado_por = (auth.jwt() ->> 'email'))
  WITH CHECK (criado_por = (auth.jwt() ->> 'email'));

DROP POLICY IF EXISTS "Admin update comunicados" ON public.comunicados;
CREATE POLICY "Admin update comunicados"
  ON public.comunicados FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

DROP POLICY IF EXISTS "Creator delete comunicados" ON public.comunicados;
CREATE POLICY "Creator delete comunicados"
  ON public.comunicados FOR DELETE TO authenticated
  USING (criado_por = (auth.jwt() ->> 'email'));

DROP POLICY IF EXISTS "Admin delete comunicados" ON public.comunicados;
CREATE POLICY "Admin delete comunicados"
  ON public.comunicados FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));

-- Restrict pinning to admins only via trigger (non-admin updates can't change `fixado`)
CREATE OR REPLACE FUNCTION public.protect_comunicado_fixado()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;
  IF NEW.fixado IS DISTINCT FROM OLD.fixado
     AND NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Apenas administradores podem fixar comunicados';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_comunicado_fixado ON public.comunicados;
CREATE TRIGGER protect_comunicado_fixado
BEFORE UPDATE ON public.comunicados
FOR EACH ROW
EXECUTE FUNCTION public.protect_comunicado_fixado();

-- Same for INSERT: non-admins can't create with fixado=true
CREATE OR REPLACE FUNCTION public.protect_comunicado_fixado_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;
  IF NEW.fixado = true
     AND NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
    NEW.fixado := false;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_comunicado_fixado_insert ON public.comunicados;
CREATE TRIGGER protect_comunicado_fixado_insert
BEFORE INSERT ON public.comunicados
FOR EACH ROW
EXECUTE FUNCTION public.protect_comunicado_fixado_insert();

CREATE INDEX IF NOT EXISTS idx_comunicados_fixado_created
  ON public.comunicados (fixado DESC, created_at DESC);

-- 3) Realtime
ALTER TABLE public.comunicados REPLICA IDENTITY FULL;
ALTER TABLE public.profiles REPLICA IDENTITY FULL;

DO $$
BEGIN
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.comunicados;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
END $$;
