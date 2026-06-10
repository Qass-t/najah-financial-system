
-- Update has_permission function to allow anonymous viewers to access view_reports
CREATE OR REPLACE FUNCTION public.has_permission(_user_id uuid, _permission_id text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT 
    -- Admin has all permissions
    public.is_admin(_user_id)
    OR
    -- Check if user has the permission through their role
    EXISTS (
      SELECT 1
      FROM public.user_roles ur
      JOIN public.role_permissions rp ON ur.role = rp.role
      WHERE ur.user_id = _user_id
        AND rp.permission_id = _permission_id
    )
    OR
    -- Anonymous users (no role assigned) get view-only permissions
    (
      NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id)
      AND _permission_id IN ('view_dashboard', 'view_budgets', 'view_revenues', 'view_expenses', 'view_reports')
    )
$function$;
