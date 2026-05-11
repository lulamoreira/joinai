
ALTER TABLE public.compromissos
  ADD COLUMN IF NOT EXISTS data_hora_fim timestamptz,
  ADD COLUMN IF NOT EXISTS recorrencia jsonb,
  ADD COLUMN IF NOT EXISTS recorrencia_grupo uuid,
  ADD COLUMN IF NOT EXISTS dia_inteiro boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_compromissos_grupo ON public.compromissos(recorrencia_grupo);
