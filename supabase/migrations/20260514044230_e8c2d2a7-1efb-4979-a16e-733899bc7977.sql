
-- Allow company admins to manage invites for their own empresa
CREATE POLICY "company_admin_manage_invites" ON public.invites
  FOR ALL TO authenticated
  USING (public.is_company_admin() AND empresa_id = public.get_my_empresa_id())
  WITH CHECK (public.is_company_admin() AND empresa_id = public.get_my_empresa_id());

-- Allow company admins to read invite_redemptions to render the redemptions list
CREATE POLICY "company_admin_view_redemptions" ON public.invite_redemptions
  FOR SELECT TO authenticated
  USING (
    public.is_company_admin()
    AND EXISTS (
      SELECT 1 FROM public.invites i
      WHERE i.id = invite_redemptions.invite_id
        AND i.empresa_id = public.get_my_empresa_id()
    )
  );

-- Allow company admins to view invite_requests (all pending; UI handles which they act on)
CREATE POLICY "company_admin_view_requests" ON public.invite_requests
  FOR SELECT TO authenticated
  USING (public.is_company_admin());

CREATE POLICY "company_admin_update_requests" ON public.invite_requests
  FOR UPDATE TO authenticated
  USING (public.is_company_admin());

-- Allow company admins to update profiles of their own empresa (status, access_mode, etc.)
CREATE POLICY "company_admin_update_profiles" ON public.profiles
  FOR UPDATE TO authenticated
  USING (public.is_company_admin() AND empresa_id = public.get_my_empresa_id())
  WITH CHECK (public.is_company_admin() AND empresa_id = public.get_my_empresa_id());

-- Allow company admins to manage user_app_access for users in their empresa
CREATE POLICY "company_admin_manage_app_access" ON public.user_app_access
  FOR ALL TO authenticated
  USING (
    public.is_company_admin()
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.user_id = user_app_access.user_id
        AND p.empresa_id = public.get_my_empresa_id()
    )
  )
  WITH CHECK (
    public.is_company_admin()
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.user_id = user_app_access.user_id
        AND p.empresa_id = public.get_my_empresa_id()
    )
  );
