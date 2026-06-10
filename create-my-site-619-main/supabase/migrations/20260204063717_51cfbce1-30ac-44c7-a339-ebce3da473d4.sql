-- Enable realtime for role_permissions and user_roles tables
-- This allows permissions to update in real-time when changed by admin

ALTER PUBLICATION supabase_realtime ADD TABLE public.role_permissions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.user_roles;