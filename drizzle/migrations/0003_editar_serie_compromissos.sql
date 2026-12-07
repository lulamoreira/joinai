CREATE OR REPLACE FUNCTION public.editar_serie_compromissos(
  p_grupo uuid,
  p_a_partir timestamptz,
  p_titulo text,
  p_descricao text,
  p_participantes text[],
  p_todos boolean,
  p_dia_inteiro boolean,
  p_hora_inicio time,
  p_hora_fim time,
  p_fuso text
) RETURNS integer
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_count integer;
  v_email text := auth.jwt() ->> 'email';
BEGIN
  IF p_fuso IS NULL OR NOT EXISTS (SELECT 1 FROM pg_timezone_names WHERE name = p_fuso) THEN
    RAISE EXCEPTION 'Fuso horário inválido';
  END IF;
  IF p_titulo IS NULL OR btrim(p_titulo) = '' THEN
    RAISE EXCEPTION 'Título obrigatório';
  END IF;
  IF NOT p_dia_inteiro AND p_hora_inicio IS NULL THEN
    RAISE EXCEPTION 'Hora início obrigatória quando não é dia inteiro';
  END IF;
  IF NOT p_dia_inteiro AND p_hora_fim IS NOT NULL AND p_hora_fim <= p_hora_inicio THEN
    RAISE EXCEPTION 'Hora fim deve ser depois da hora início';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.compromissos
    WHERE recorrencia_grupo = p_grupo
      AND (p_a_partir IS NULL OR data_hora >= p_a_partir)
      AND criado_por IS DISTINCT FROM v_email
  ) THEN
    RAISE EXCEPTION 'Só quem criou o compromisso pode editá-lo';
  END IF;

  UPDATE public.compromissos SET
    titulo = btrim(p_titulo),
    descricao = p_descricao,
    participantes = COALESCE(p_participantes, '{}'::text[]),
    todos = p_todos,
    dia_inteiro = p_dia_inteiro,
    data_hora = CASE WHEN p_dia_inteiro
      THEN ((data_hora AT TIME ZONE p_fuso)::date)::timestamp AT TIME ZONE p_fuso
      ELSE (((data_hora AT TIME ZONE p_fuso)::date) + p_hora_inicio) AT TIME ZONE p_fuso END,
    data_hora_fim = CASE WHEN p_dia_inteiro OR p_hora_fim IS NULL THEN NULL
      ELSE (((data_hora AT TIME ZONE p_fuso)::date) + p_hora_fim) AT TIME ZONE p_fuso END
  WHERE recorrencia_grupo = p_grupo
    AND (p_a_partir IS NULL OR data_hora >= p_a_partir);

  GET DIAGNOSTICS v_count = ROW_COUNT;
  IF v_count = 0 THEN
    RAISE EXCEPTION 'Nenhuma ocorrência encontrada para editar';
  END IF;
  RETURN v_count;
END;
$$;

GRANT EXECUTE ON FUNCTION public.editar_serie_compromissos(uuid, timestamptz, text, text, text[], boolean, boolean, time, time, text) TO authenticated;