-- Drop existing restrictive INSERT policies
DROP POLICY IF EXISTS "Admins and managers can insert budgets" ON public.budgets;
DROP POLICY IF EXISTS "Admins and managers can update budgets" ON public.budgets;
DROP POLICY IF EXISTS "Admins and managers can insert budget items" ON public.budget_items;
DROP POLICY IF EXISTS "Admins and managers can update budget items" ON public.budget_items;
DROP POLICY IF EXISTS "Admins and managers can insert budget sub items" ON public.budget_sub_items;
DROP POLICY IF EXISTS "Admins and managers can update budget sub items" ON public.budget_sub_items;
DROP POLICY IF EXISTS "Admins and managers can insert revenues" ON public.revenues;
DROP POLICY IF EXISTS "Admins and managers can update revenues" ON public.revenues;
DROP POLICY IF EXISTS "Admins and managers can insert revenue allocations" ON public.revenue_allocations;
DROP POLICY IF EXISTS "Admins and managers can update revenue allocations" ON public.revenue_allocations;
DROP POLICY IF EXISTS "Admins and managers can insert expenses" ON public.expenses;
DROP POLICY IF EXISTS "Admins and managers can update expenses" ON public.expenses;

DROP POLICY IF EXISTS "Admins can delete budgets" ON public.budgets;
DROP POLICY IF EXISTS "Admins can delete budget items" ON public.budget_items;
DROP POLICY IF EXISTS "Admins can delete budget sub items" ON public.budget_sub_items;
DROP POLICY IF EXISTS "Admins can delete revenues" ON public.revenues;
DROP POLICY IF EXISTS "Admins can delete revenue allocations" ON public.revenue_allocations;
DROP POLICY IF EXISTS "Admins can delete expenses" ON public.expenses;

-- Create new policies that allow authenticated users to manage data
CREATE POLICY "Authenticated users can insert budgets" ON public.budgets
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update budgets" ON public.budgets
  FOR UPDATE USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete budgets" ON public.budgets
  FOR DELETE USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can insert budget items" ON public.budget_items
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update budget items" ON public.budget_items
  FOR UPDATE USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete budget items" ON public.budget_items
  FOR DELETE USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can insert budget sub items" ON public.budget_sub_items
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update budget sub items" ON public.budget_sub_items
  FOR UPDATE USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete budget sub items" ON public.budget_sub_items
  FOR DELETE USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can insert revenues" ON public.revenues
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update revenues" ON public.revenues
  FOR UPDATE USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete revenues" ON public.revenues
  FOR DELETE USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can insert revenue allocations" ON public.revenue_allocations
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update revenue allocations" ON public.revenue_allocations
  FOR UPDATE USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete revenue allocations" ON public.revenue_allocations
  FOR DELETE USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can insert expenses" ON public.expenses
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update expenses" ON public.expenses
  FOR UPDATE USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete expenses" ON public.expenses
  FOR DELETE USING (auth.uid() IS NOT NULL);