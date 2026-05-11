
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS mostrar_agenda boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS mostrar_mural boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS mostrar_links boolean NOT NULL DEFAULT true;
