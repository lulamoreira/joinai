
CREATE OR REPLACE FUNCTION public.protect_profile_fields()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;
  IF public.has_role(auth.uid(), 'admin'::app_role) THEN
    RETURN NEW;
  END IF;
  IF NEW.user_id IS DISTINCT FROM OLD.user_id
     OR NEW.email IS DISTINCT FROM OLD.email
     OR NEW.status IS DISTINCT FROM OLD.status
     OR NEW.access_mode IS DISTINCT FROM OLD.access_mode
     OR NEW.mostrar_agenda IS DISTINCT FROM OLD.mostrar_agenda
     OR NEW.mostrar_mural IS DISTINCT FROM OLD.mostrar_mural
     OR NEW.mostrar_links IS DISTINCT FROM OLD.mostrar_links THEN
    RAISE EXCEPTION 'Você só pode alterar nome e telefone';
  END IF;
  RETURN NEW;
END;
$function$;
