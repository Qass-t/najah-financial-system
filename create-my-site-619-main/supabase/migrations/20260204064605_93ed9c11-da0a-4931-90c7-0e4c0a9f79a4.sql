-- Create a function to check if user has a specific permission
CREATE OR REPLACE FUNCTION public.has_permission(_user_id uuid, _permission_id text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.role_permissions rp ON ur.role = rp.role
    WHERE ur.user_id = _user_id
      AND rp.permission_id = _permission_id
  )
  OR public.is_admin(_user_id)
$$;

-- Drop existing restrictive SELECT policies and create permission-based ones

-- BUDGETS TABLE
DROP POLICY IF EXISTS "Admins and managers can view budgets" ON public.budgets;
CREATE POLICY "Users with view_budgets permission can view budgets"
ON public.budgets FOR SELECT
USING (public.has_permission(auth.uid(), 'view_budgets'));

-- BUDGET_ITEMS TABLE  
DROP POLICY IF EXISTS "Admins and managers can view budget items" ON public.budget_items;
CREATE POLICY "Users with view_budgets permission can view budget items"
ON public.budget_items FOR SELECT
USING (public.has_permission(auth.uid(), 'view_budgets'));

-- BUDGET_SUB_ITEMS TABLE
DROP POLICY IF EXISTS "Admins and managers can view budget sub items" ON public.budget_sub_items;
CREATE POLICY "Users with view_budgets permission can view budget sub items"
ON public.budget_sub_items FOR SELECT
USING (public.has_permission(auth.uid(), 'view_budgets'));

-- REVENUES TABLE
DROP POLICY IF EXISTS "Admins and managers can view revenues" ON public.revenues;
CREATE POLICY "Users with view_revenues permission can view revenues"
ON public.revenues FOR SELECT
USING (public.has_permission(auth.uid(), 'view_revenues'));

-- REVENUE_ALLOCATIONS TABLE
DROP POLICY IF EXISTS "Admins and managers can view revenue allocations" ON public.revenue_allocations;
CREATE POLICY "Users with view_revenues permission can view revenue allocations"
ON public.revenue_allocations FOR SELECT
USING (public.has_permission(auth.uid(), 'view_revenues'));

-- EXPENSES TABLE
DROP POLICY IF EXISTS "Admins and managers can view expenses" ON public.expenses;
CREATE POLICY "Users with view_expenses permission can view expenses"
ON public.expenses FOR SELECT
USING (public.has_permission(auth.uid(), 'view_expenses'));