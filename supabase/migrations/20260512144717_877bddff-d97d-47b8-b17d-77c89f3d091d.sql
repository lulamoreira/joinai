DROP POLICY IF EXISTS "Authenticated create groups" ON public.chat_groups;

CREATE POLICY "Authenticated create groups"
ON public.chat_groups
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() IS NOT NULL);

-- Ensure created_by is always set to the actual JWT email, ignoring client input
CREATE OR REPLACE FUNCTION public.chat_groups_set_created_by()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.created_by := COALESCE(NULLIF(auth.jwt() ->> 'email', ''), NEW.created_by);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_chat_groups_set_created_by ON public.chat_groups;
CREATE TRIGGER trg_chat_groups_set_created_by
BEFORE INSERT ON public.chat_groups
FOR EACH ROW EXECUTE FUNCTION public.chat_groups_set_created_by();