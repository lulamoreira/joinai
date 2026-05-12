-- Function to safely change a user's role (admin only, cannot change own role)
CREATE OR REPLACE FUNCTION public.set_user_role(target_user_id uuid, new_role app_role)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'Não autenticado');
  END IF;
  IF NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'Apenas administradores');
  END IF;
  IF target_user_id = auth.uid() THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'Você não pode alterar seu próprio papel');
  END IF;

  -- Replace any existing roles for this user with the single new role
  DELETE FROM public.user_roles WHERE user_id = target_user_id;
  INSERT INTO public.user_roles (user_id, role) VALUES (target_user_id, new_role);

  RETURN jsonb_build_object('ok', true);
END;
$$;

-- Allow admins to view all roles (for the admin panel UI)
CREATE POLICY "Admins view all roles"
  ON public.user_roles
  FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));