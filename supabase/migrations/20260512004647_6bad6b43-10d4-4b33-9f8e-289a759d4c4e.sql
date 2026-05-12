
-- Ensure full row payloads on realtime events
ALTER TABLE public.links_rapidos REPLICA IDENTITY FULL;
ALTER TABLE public.personal_links REPLICA IDENTITY FULL;
ALTER TABLE public.invites REPLICA IDENTITY FULL;
ALTER TABLE public.invite_redemptions REPLICA IDENTITY FULL;
ALTER TABLE public.invite_requests REPLICA IDENTITY FULL;
ALTER TABLE public.app_settings REPLICA IDENTITY FULL;
ALTER TABLE public.notificacao_config REPLICA IDENTITY FULL;
ALTER TABLE public.user_roles REPLICA IDENTITY FULL;

-- Add tables to the supabase_realtime publication (skip if already present)
DO $$
DECLARE
  t text;
  tables text[] := ARRAY[
    'links_rapidos',
    'personal_links',
    'invites',
    'invite_redemptions',
    'invite_requests',
    'app_settings',
    'notificacao_config',
    'user_roles'
  ];
BEGIN
  FOREACH t IN ARRAY tables LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime'
        AND schemaname = 'public'
        AND tablename = t
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', t);
    END IF;
  END LOOP;
END $$;
