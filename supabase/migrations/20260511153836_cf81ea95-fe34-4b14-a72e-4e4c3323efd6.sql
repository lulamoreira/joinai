
CREATE TABLE public.links_rapidos (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  nome text NOT NULL,
  url text NOT NULL,
  icone_emoji text NOT NULL DEFAULT '🔗',
  categoria text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.links_rapidos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated view links_rapidos"
  ON public.links_rapidos FOR SELECT
  TO authenticated USING (true);

CREATE POLICY "Admin insert links_rapidos"
  ON public.links_rapidos FOR INSERT
  TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admin update links_rapidos"
  ON public.links_rapidos FOR UPDATE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admin delete links_rapidos"
  ON public.links_rapidos FOR DELETE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));

INSERT INTO public.links_rapidos (nome, url, icone_emoji, categoria, sort_order) VALUES
  ('Supabase', 'https://supabase.com', '🗄️', 'Dev', 0),
  ('Lovable', 'https://lovable.dev', '💜', 'Dev', 1),
  ('Google Drive', 'https://drive.google.com', '📁', 'Ferramentas', 2);
