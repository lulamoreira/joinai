-- =========================================================
-- Chat groups: tables, helpers, RLS, realtime
-- =========================================================

-- 1. chat_groups
CREATE TABLE IF NOT EXISTS public.chat_groups (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name        text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 80),
  description text NOT NULL DEFAULT '',
  created_by  text NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

-- 2. chat_group_members
CREATE TABLE IF NOT EXISTS public.chat_group_members (
  group_id   uuid NOT NULL REFERENCES public.chat_groups(id) ON DELETE CASCADE,
  user_email text NOT NULL,
  role       text NOT NULL DEFAULT 'member' CHECK (role IN ('admin','member')),
  joined_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (group_id, user_email)
);

CREATE INDEX IF NOT EXISTS idx_chat_group_members_user
  ON public.chat_group_members (user_email);

-- 3. group_id on chat_messages
ALTER TABLE public.chat_messages
  ADD COLUMN IF NOT EXISTS group_id uuid REFERENCES public.chat_groups(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_chat_messages_group
  ON public.chat_messages (group_id, created_at);

-- 4. SECURITY DEFINER helpers (avoid RLS recursion)
CREATE OR REPLACE FUNCTION public.is_group_member(_group_id uuid, _email text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.chat_group_members
    WHERE group_id = _group_id AND lower(user_email) = lower(_email)
  );
$$;

CREATE OR REPLACE FUNCTION public.is_group_admin(_group_id uuid, _email text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.chat_group_members
    WHERE group_id = _group_id
      AND lower(user_email) = lower(_email)
      AND role = 'admin'
  );
$$;

-- 5. Trigger: creator becomes admin on chat_groups insert
CREATE OR REPLACE FUNCTION public.chat_groups_add_creator()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.chat_group_members (group_id, user_email, role)
  VALUES (NEW.id, NEW.created_by, 'admin')
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_chat_groups_add_creator ON public.chat_groups;
CREATE TRIGGER trg_chat_groups_add_creator
AFTER INSERT ON public.chat_groups
FOR EACH ROW EXECUTE FUNCTION public.chat_groups_add_creator();

-- updated_at trigger on chat_groups
DROP TRIGGER IF EXISTS trg_chat_groups_touch ON public.chat_groups;
CREATE TRIGGER trg_chat_groups_touch
BEFORE UPDATE ON public.chat_groups
FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- 6. Enable RLS
ALTER TABLE public.chat_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_group_members ENABLE ROW LEVEL SECURITY;

-- 7. RLS policies for chat_groups
DROP POLICY IF EXISTS "Members view own groups" ON public.chat_groups;
CREATE POLICY "Members view own groups"
ON public.chat_groups FOR SELECT
TO authenticated
USING (public.is_group_member(id, (auth.jwt() ->> 'email')));

DROP POLICY IF EXISTS "Authenticated create groups" ON public.chat_groups;
CREATE POLICY "Authenticated create groups"
ON public.chat_groups FOR INSERT
TO authenticated
WITH CHECK (created_by = (auth.jwt() ->> 'email'));

DROP POLICY IF EXISTS "Group admins update groups" ON public.chat_groups;
CREATE POLICY "Group admins update groups"
ON public.chat_groups FOR UPDATE
TO authenticated
USING (public.is_group_admin(id, (auth.jwt() ->> 'email')))
WITH CHECK (public.is_group_admin(id, (auth.jwt() ->> 'email')));

DROP POLICY IF EXISTS "Group admins delete groups" ON public.chat_groups;
CREATE POLICY "Group admins delete groups"
ON public.chat_groups FOR DELETE
TO authenticated
USING (public.is_group_admin(id, (auth.jwt() ->> 'email')));

-- 8. RLS policies for chat_group_members
DROP POLICY IF EXISTS "Members view group roster" ON public.chat_group_members;
CREATE POLICY "Members view group roster"
ON public.chat_group_members FOR SELECT
TO authenticated
USING (public.is_group_member(group_id, (auth.jwt() ->> 'email')));

-- Admins can add members; the creator-add trigger runs as SECURITY DEFINER
-- so it bypasses RLS for the very first row.
DROP POLICY IF EXISTS "Group admins add members" ON public.chat_group_members;
CREATE POLICY "Group admins add members"
ON public.chat_group_members FOR INSERT
TO authenticated
WITH CHECK (public.is_group_admin(group_id, (auth.jwt() ->> 'email')));

DROP POLICY IF EXISTS "Group admins update members" ON public.chat_group_members;
CREATE POLICY "Group admins update members"
ON public.chat_group_members FOR UPDATE
TO authenticated
USING (public.is_group_admin(group_id, (auth.jwt() ->> 'email')))
WITH CHECK (public.is_group_admin(group_id, (auth.jwt() ->> 'email')));

-- A user can always remove themselves; admins can remove anyone in the group.
DROP POLICY IF EXISTS "Members can leave or admins remove" ON public.chat_group_members;
CREATE POLICY "Members can leave or admins remove"
ON public.chat_group_members FOR DELETE
TO authenticated
USING (
  lower(user_email) = lower((auth.jwt() ->> 'email'))
  OR public.is_group_admin(group_id, (auth.jwt() ->> 'email'))
);

-- 9. Extend chat_messages RLS for groups
DROP POLICY IF EXISTS "Read general or own DMs" ON public.chat_messages;
CREATE POLICY "Read general, own DMs, or group messages"
ON public.chat_messages FOR SELECT
TO authenticated
USING (
  channel = 'geral'
  OR dm_from = (auth.jwt() ->> 'email')
  OR dm_to   = (auth.jwt() ->> 'email')
  OR (group_id IS NOT NULL AND public.is_group_member(group_id, (auth.jwt() ->> 'email')))
);

DROP POLICY IF EXISTS "Authenticated insert as self" ON public.chat_messages;
CREATE POLICY "Authenticated insert as self"
ON public.chat_messages FOR INSERT
TO authenticated
WITH CHECK (
  criado_por = (auth.jwt() ->> 'email')
  AND (
    channel = 'geral'
    OR dm_from = (auth.jwt() ->> 'email')
    OR (group_id IS NOT NULL AND public.is_group_member(group_id, (auth.jwt() ->> 'email')))
  )
);

DROP POLICY IF EXISTS "Authenticated can update visible messages" ON public.chat_messages;
CREATE POLICY "Authenticated can update visible messages"
ON public.chat_messages FOR UPDATE
TO authenticated
USING (
  channel = 'geral'
  OR dm_from = (auth.jwt() ->> 'email')
  OR dm_to   = (auth.jwt() ->> 'email')
  OR (group_id IS NOT NULL AND public.is_group_member(group_id, (auth.jwt() ->> 'email')))
)
WITH CHECK (
  channel = 'geral'
  OR dm_from = (auth.jwt() ->> 'email')
  OR dm_to   = (auth.jwt() ->> 'email')
  OR (group_id IS NOT NULL AND public.is_group_member(group_id, (auth.jwt() ->> 'email')))
);

-- 10. Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_groups;
ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_group_members;
