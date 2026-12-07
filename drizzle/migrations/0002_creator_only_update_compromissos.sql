DROP POLICY IF EXISTS "Participants or creator can update compromissos" ON public.compromissos;
CREATE POLICY "Creator can update compromissos" ON public.compromissos
FOR UPDATE TO authenticated
USING (criado_por = (auth.jwt() ->> 'email'))
WITH CHECK (
  criado_por = (auth.jwt() ->> 'email')
  AND (empresa_id IS NULL OR empresa_id = public.get_effective_empresa_id())
);