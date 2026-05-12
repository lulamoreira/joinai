
CREATE TABLE public.chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  channel text,
  dm_from text,
  dm_to text,
  content text,
  gif_url text,
  gif_preview text,
  reply_to uuid REFERENCES public.chat_messages(id) ON DELETE SET NULL,
  reply_preview text,
  edited boolean NOT NULL DEFAULT false,
  edited_at timestamptz,
  reactions jsonb NOT NULL DEFAULT '{}'::jsonb,
  criado_por text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_chat_messages_channel_created ON public.chat_messages (channel, created_at DESC) WHERE channel IS NOT NULL;
CREATE INDEX idx_chat_messages_dm_pair ON public.chat_messages (dm_from, dm_to, created_at DESC) WHERE dm_from IS NOT NULL;
CREATE INDEX idx_chat_messages_dm_to ON public.chat_messages (dm_to, created_at DESC) WHERE dm_to IS NOT NULL;

ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Read general or own DMs"
ON public.chat_messages FOR SELECT
TO authenticated
USING (
  channel = 'geral'
  OR dm_from = (auth.jwt() ->> 'email')
  OR dm_to = (auth.jwt() ->> 'email')
);

CREATE POLICY "Authenticated insert as self"
ON public.chat_messages FOR INSERT
TO authenticated
WITH CHECK (criado_por = (auth.jwt() ->> 'email'));

-- Author can update content/edit fields; collaborative reactions handled at app level
-- (any authenticated user can update the row to toggle reactions on visible messages)
CREATE POLICY "Authenticated can update visible messages"
ON public.chat_messages FOR UPDATE
TO authenticated
USING (
  channel = 'geral'
  OR dm_from = (auth.jwt() ->> 'email')
  OR dm_to = (auth.jwt() ->> 'email')
)
WITH CHECK (
  channel = 'geral'
  OR dm_from = (auth.jwt() ->> 'email')
  OR dm_to = (auth.jwt() ->> 'email')
);

CREATE POLICY "Author deletes own messages"
ON public.chat_messages FOR DELETE
TO authenticated
USING (criado_por = (auth.jwt() ->> 'email'));

-- Trigger to prevent non-authors from changing anything other than reactions
CREATE OR REPLACE FUNCTION public.protect_chat_message_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN RETURN NEW; END IF;
  IF (auth.jwt() ->> 'email') = OLD.criado_por THEN
    RETURN NEW;
  END IF;
  -- Non-author: only reactions may change
  IF NEW.content IS DISTINCT FROM OLD.content
     OR NEW.gif_url IS DISTINCT FROM OLD.gif_url
     OR NEW.gif_preview IS DISTINCT FROM OLD.gif_preview
     OR NEW.reply_to IS DISTINCT FROM OLD.reply_to
     OR NEW.reply_preview IS DISTINCT FROM OLD.reply_preview
     OR NEW.edited IS DISTINCT FROM OLD.edited
     OR NEW.edited_at IS DISTINCT FROM OLD.edited_at
     OR NEW.channel IS DISTINCT FROM OLD.channel
     OR NEW.dm_from IS DISTINCT FROM OLD.dm_from
     OR NEW.dm_to IS DISTINCT FROM OLD.dm_to
     OR NEW.criado_por IS DISTINCT FROM OLD.criado_por
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'Apenas o autor pode editar a mensagem; outros usuários só podem alterar reações';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER protect_chat_message_fields_trg
BEFORE UPDATE ON public.chat_messages
FOR EACH ROW EXECUTE FUNCTION public.protect_chat_message_fields();

ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_messages;
ALTER TABLE public.chat_messages REPLICA IDENTITY FULL;
