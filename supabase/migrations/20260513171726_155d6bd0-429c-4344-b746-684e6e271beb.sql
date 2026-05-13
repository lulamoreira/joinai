DROP POLICY IF EXISTS "Creator can update compromissos" ON public.compromissos;

CREATE POLICY "Participants or creator can update compromissos"
ON public.compromissos
FOR UPDATE
TO authenticated
USING (
  criado_por = (auth.jwt() ->> 'email')
  OR todos = true
  OR (auth.jwt() ->> 'email') = ANY (participantes)
)
WITH CHECK (
  criado_por = (auth.jwt() ->> 'email')
  OR todos = true
  OR (auth.jwt() ->> 'email') = ANY (participantes)
);