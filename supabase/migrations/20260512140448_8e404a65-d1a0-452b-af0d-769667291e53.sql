DROP POLICY IF EXISTS "Authenticated create groups" ON public.chat_groups;
CREATE POLICY "Authenticated create groups"
ON public.chat_groups
FOR INSERT
TO authenticated
WITH CHECK (lower(created_by) = lower(auth.jwt() ->> 'email'));