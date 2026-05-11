CREATE TABLE public.compromisso_presencas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  compromisso_id uuid NOT NULL REFERENCES public.compromissos(id) ON DELETE CASCADE,
  user_email text NOT NULL,
  confirmado boolean NOT NULL DEFAULT false,
  confirmed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (compromisso_id, user_email)
);

ALTER TABLE public.compromisso_presencas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated view presencas"
ON public.compromisso_presencas FOR SELECT
TO authenticated USING (true);

CREATE POLICY "User insert own presenca"
ON public.compromisso_presencas FOR INSERT
TO authenticated
WITH CHECK (user_email = (auth.jwt() ->> 'email'));

CREATE POLICY "User update own presenca"
ON public.compromisso_presencas FOR UPDATE
TO authenticated
USING (user_email = (auth.jwt() ->> 'email'))
WITH CHECK (user_email = (auth.jwt() ->> 'email'));

CREATE POLICY "User delete own presenca"
ON public.compromisso_presencas FOR DELETE
TO authenticated
USING (user_email = (auth.jwt() ->> 'email'));

CREATE TRIGGER trg_presencas_updated_at
BEFORE UPDATE ON public.compromisso_presencas
FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE INDEX idx_presencas_compromisso ON public.compromisso_presencas(compromisso_id);
CREATE INDEX idx_presencas_user ON public.compromisso_presencas(user_email);

ALTER PUBLICATION supabase_realtime ADD TABLE public.compromisso_presencas;