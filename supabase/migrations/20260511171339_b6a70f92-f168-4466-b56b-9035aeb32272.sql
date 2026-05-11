CREATE TABLE public.recados (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  de_email text NOT NULL,
  de_nome text,
  para_user_id uuid NOT NULL,
  para_email text NOT NULL,
  conteudo text NOT NULL CHECK (length(conteudo) BETWEEN 1 AND 1000),
  resposta_de uuid REFERENCES public.recados(id) ON DELETE SET NULL,
  lido_em timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE INDEX idx_recados_para_user ON public.recados(para_user_id, created_at DESC);
CREATE INDEX idx_recados_de_email ON public.recados(de_email, created_at DESC);

ALTER TABLE public.recados ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Recipient or sender can view recados"
ON public.recados FOR SELECT TO authenticated
USING (
  para_user_id = auth.uid()
  OR de_email = (auth.jwt() ->> 'email')
);

CREATE POLICY "Authenticated can send recados"
ON public.recados FOR INSERT TO authenticated
WITH CHECK (de_email = (auth.jwt() ->> 'email'));

CREATE POLICY "Recipient can mark as read"
ON public.recados FOR UPDATE TO authenticated
USING (para_user_id = auth.uid())
WITH CHECK (para_user_id = auth.uid());

CREATE POLICY "Sender can delete own recado"
ON public.recados FOR DELETE TO authenticated
USING (de_email = (auth.jwt() ->> 'email'));

ALTER PUBLICATION supabase_realtime ADD TABLE public.recados;