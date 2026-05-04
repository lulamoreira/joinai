
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.profiles (user_id, email, status, access_mode)
  VALUES (
    NEW.id,
    NEW.email,
    CASE WHEN NEW.email = 'lula1973@gmail.com' THEN 'approved'::profile_status ELSE 'pending'::profile_status END,
    CASE WHEN NEW.email = 'lula1973@gmail.com' THEN 'all'::access_mode ELSE 'specific'::access_mode END
  )
  ON CONFLICT (user_id) DO NOTHING;

  IF NEW.email = 'lula1973@gmail.com' THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'admin'::app_role)
    ON CONFLICT DO NOTHING;
  END IF;

  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
