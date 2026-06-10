-- Create role_permissions table to store permissions for each role
CREATE TABLE IF NOT EXISTS public.role_permissions (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    role public.app_role NOT NULL,
    permission_id TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE(role, permission_id)
);

-- Enable RLS
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;

-- Anyone can view role permissions
CREATE POLICY "Authenticated users can view role permissions"
ON public.role_permissions
FOR SELECT
USING (true);

-- Only admins can manage role permissions
CREATE POLICY "Admins can manage role permissions"
ON public.role_permissions
FOR ALL
USING (is_admin(auth.uid()));

-- Create trigger for updated_at
CREATE TRIGGER update_role_permissions_updated_at
BEFORE UPDATE ON public.role_permissions
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Insert default permissions for all roles
-- Admin gets all permissions
INSERT INTO public.role_permissions (role, permission_id) VALUES
('admin', 'view_dashboard'),
('admin', 'view_budgets'),
('admin', 'create_budgets'),
('admin', 'edit_budgets'),
('admin', 'delete_budgets'),
('admin', 'view_revenues'),
('admin', 'create_revenues'),
('admin', 'view_expenses'),
('admin', 'create_expenses'),
('admin', 'view_reports'),
('admin', 'export_reports'),
('admin', 'manage_users'),
('admin', 'manage_roles'),
('admin', 'manage_settings');

-- Manager permissions
INSERT INTO public.role_permissions (role, permission_id) VALUES
('manager', 'view_dashboard'),
('manager', 'view_budgets'),
('manager', 'create_budgets'),
('manager', 'edit_budgets'),
('manager', 'view_revenues'),
('manager', 'create_revenues'),
('manager', 'view_expenses'),
('manager', 'create_expenses'),
('manager', 'view_reports'),
('manager', 'export_reports');

-- User permissions
INSERT INTO public.role_permissions (role, permission_id) VALUES
('user', 'view_dashboard'),
('user', 'view_budgets'),
('user', 'view_revenues'),
('user', 'view_expenses'),
('user', 'view_reports');

-- Viewer permissions
INSERT INTO public.role_permissions (role, permission_id) VALUES
('viewer', 'view_dashboard'),
('viewer', 'view_budgets'),
('viewer', 'view_revenues'),
('viewer', 'view_expenses');