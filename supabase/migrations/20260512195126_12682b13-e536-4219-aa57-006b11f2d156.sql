DROP TRIGGER IF EXISTS trg_chat_groups_set_created_by ON public.chat_groups;
DROP TRIGGER IF EXISTS trg_chat_groups_add_creator ON public.chat_groups;
DROP TRIGGER IF EXISTS chat_groups_set_created_by_trg ON public.chat_groups;
DROP TRIGGER IF EXISTS chat_groups_add_creator_trg ON public.chat_groups;

CREATE OR REPLACE FUNCTION public.chat_groups_set_created_by()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.created_by := lower(COALESCE(NULLIF(auth.jwt() ->> 'email', ''), NEW.created_by));
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.chat_groups_add_creator()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.chat_group_members (group_id, user_email, role)
  VALUES (NEW.id, lower(NEW.created_by), 'admin')
  ON CONFLICT (group_id, user_email) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER chat_groups_set_created_by_trg
BEFORE INSERT ON public.chat_groups
FOR EACH ROW
EXECUTE FUNCTION public.chat_groups_set_created_by();

CREATE TRIGGER chat_groups_add_creator_trg
AFTER INSERT ON public.chat_groups
FOR EACH ROW
EXECUTE FUNCTION public.chat_groups_add_creator();

DROP POLICY IF EXISTS "Authenticated create groups" ON public.chat_groups;
CREATE POLICY "Authenticated create groups"
ON public.chat_groups FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() IS NOT NULL
  AND lower(COALESCE(created_by, auth.jwt() ->> 'email')) = lower(auth.jwt() ->> 'email')
);