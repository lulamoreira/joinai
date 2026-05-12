-- Tarefas (To-Do list) integradas à agenda
CREATE TABLE public.tarefas (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  titulo text NOT NULL,
  descricao text,
  prazo timestamptz,
  prioridade text NOT NULL DEFAULT 'media' CHECK (prioridade IN ('alta','media','baixa')),
  responsavel_email text,
  criado_por text NOT NULL,
  concluida boolean NOT NULL DEFAULT false,
  concluida_em timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_tarefas_prazo ON public.tarefas(prazo);
CREATE INDEX idx_tarefas_responsavel ON public.tarefas(responsavel_email);

ALTER TABLE public.tarefas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated view tarefas"
  ON public.tarefas FOR SELECT TO authenticated USING (true);

CREATE POLICY "Creator insert tarefas"
  ON public.tarefas FOR INSERT TO authenticated
  WITH CHECK (criado_por = (auth.jwt() ->> 'email'));

CREATE POLICY "Creator or responsible update tarefas"
  ON public.tarefas FOR UPDATE TO authenticated
  USING (criado_por = (auth.jwt() ->> 'email') OR responsavel_email = (auth.jwt() ->> 'email'))
  WITH CHECK (criado_por = (auth.jwt() ->> 'email') OR responsavel_email = (auth.jwt() ->> 'email'));

CREATE POLICY "Creator delete tarefas"
  ON public.tarefas FOR DELETE TO authenticated
  USING (criado_por = (auth.jwt() ->> 'email'));

CREATE TRIGGER tarefas_touch_updated_at
  BEFORE UPDATE ON public.tarefas
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

ALTER PUBLICATION supabase_realtime ADD TABLE public.tarefas;