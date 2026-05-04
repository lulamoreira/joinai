
CREATE TABLE public.apps (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  url TEXT NOT NULL,
  icon_emoji TEXT NOT NULL DEFAULT '📦',
  category TEXT NOT NULL DEFAULT 'Geral',
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.apps ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can select apps"
  ON public.apps FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert apps"
  ON public.apps FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update apps"
  ON public.apps FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated users can delete apps"
  ON public.apps FOR DELETE TO authenticated USING (true);
