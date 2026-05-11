
-- compromissos table
CREATE TABLE public.compromissos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  titulo text NOT NULL,
  descricao text,
  data_hora timestamptz NOT NULL,
  participantes text[] NOT NULL DEFAULT '{}',
  todos boolean NOT NULL DEFAULT false,
  criado_por text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_compromissos_data_hora ON public.compromissos(data_hora);

ALTER TABLE public.compromissos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view compromissos"
ON public.compromissos FOR SELECT TO authenticated USING (true);

CREATE POLICY "Creator can insert compromissos"
ON public.compromissos FOR INSERT TO authenticated
WITH CHECK (criado_por = (auth.jwt() ->> 'email'));

CREATE POLICY "Creator can update compromissos"
ON public.compromissos FOR UPDATE TO authenticated
USING (criado_por = (auth.jwt() ->> 'email'))
WITH CHECK (criado_por = (auth.jwt() ->> 'email'));

CREATE POLICY "Creator can delete compromissos"
ON public.compromissos FOR DELETE TO authenticated
USING (criado_por = (auth.jwt() ->> 'email'));

-- Realtime
ALTER TABLE public.compromissos REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.compromissos;

-- notificacao_config table
CREATE TABLE public.notificacao_config (
  user_email text PRIMARY KEY,
  dias_antecedencia integer NOT NULL DEFAULT 5
);

ALTER TABLE public.notificacao_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own notif config"
ON public.notificacao_config FOR SELECT TO authenticated
USING (user_email = (auth.jwt() ->> 'email'));

CREATE POLICY "Users insert own notif config"
ON public.notificacao_config FOR INSERT TO authenticated
WITH CHECK (user_email = (auth.jwt() ->> 'email'));

CREATE POLICY "Users update own notif config"
ON public.notificacao_config FOR UPDATE TO authenticated
USING (user_email = (auth.jwt() ->> 'email'))
WITH CHECK (user_email = (auth.jwt() ->> 'email'));

-- Allow approved users to see other approved profiles' emails (for participantes selector)
CREATE POLICY "Approved users view emails"
ON public.profiles FOR SELECT TO authenticated
USING (
  status = 'approved'::profile_status
  AND EXISTS (
    SELECT 1 FROM public.profiles me
    WHERE me.user_id = auth.uid() AND me.status = 'approved'::profile_status
  )
);
