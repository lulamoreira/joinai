
CREATE TABLE public.comunicado_respostas (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  comunicado_id uuid NOT NULL REFERENCES public.comunicados(id) ON DELETE CASCADE,
  autor_email text NOT NULL,
  conteudo text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_comunicado_respostas_comunicado_id
  ON public.comunicado_respostas(comunicado_id, created_at);

ALTER TABLE public.comunicado_respostas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated view respostas"
  ON public.comunicado_respostas FOR SELECT
  TO authenticated USING (true);

CREATE POLICY "Authenticated insert own resposta"
  ON public.comunicado_respostas FOR INSERT
  TO authenticated
  WITH CHECK (autor_email = (auth.jwt() ->> 'email'));

CREATE POLICY "Author update own resposta"
  ON public.comunicado_respostas FOR UPDATE
  TO authenticated
  USING (autor_email = (auth.jwt() ->> 'email'))
  WITH CHECK (autor_email = (auth.jwt() ->> 'email'));

CREATE POLICY "Author delete own resposta"
  ON public.comunicado_respostas FOR DELETE
  TO authenticated
  USING (autor_email = (auth.jwt() ->> 'email'));

CREATE TRIGGER touch_comunicado_respostas_updated_at
  BEFORE UPDATE ON public.comunicado_respostas
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

ALTER PUBLICATION supabase_realtime ADD TABLE public.comunicado_respostas;
