-- Fix RLS policies for budget tables: ensure policies are PERMISSIVE (default)
-- so authenticated users can actually read data.

-- Ensure RLS is enabled (safe if already enabled)
ALTER TABLE public.budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budget_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budget_sub_items ENABLE ROW LEVEL SECURITY;

-- Drop existing policies (they appear to be restrictive in current setup)
-- budgets
DROP POLICY IF EXISTS "Authenticated users can view budgets" ON public.budgets;
DROP POLICY IF EXISTS "Authenticated users can insert budgets" ON public.budgets;
DROP POLICY IF EXISTS "Authenticated users can update budgets" ON public.budgets;
DROP POLICY IF EXISTS "Authenticated users can delete budgets" ON public.budgets;

-- budget_items
DROP POLICY IF EXISTS "Authenticated users can view budget items" ON public.budget_items;
DROP POLICY IF EXISTS "Authenticated users can insert budget items" ON public.budget_items;
DROP POLICY IF EXISTS "Authenticated users can update budget items" ON public.budget_items;
DROP POLICY IF EXISTS "Authenticated users can delete budget items" ON public.budget_items;

-- budget_sub_items
DROP POLICY IF EXISTS "Authenticated users can view budget sub items" ON public.budget_sub_items;
DROP POLICY IF EXISTS "Authenticated users can insert budget sub items" ON public.budget_sub_items;
DROP POLICY IF EXISTS "Authenticated users can update budget sub items" ON public.budget_sub_items;
DROP POLICY IF EXISTS "Authenticated users can delete budget sub items" ON public.budget_sub_items;

-- Recreate policies as PERMISSIVE (default) for authenticated users
-- budgets
CREATE POLICY "Authenticated users can view budgets"
ON public.budgets
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can insert budgets"
ON public.budgets
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update budgets"
ON public.budgets
FOR UPDATE
TO authenticated
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete budgets"
ON public.budgets
FOR DELETE
TO authenticated
USING (auth.uid() IS NOT NULL);

-- budget_items
CREATE POLICY "Authenticated users can view budget items"
ON public.budget_items
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can insert budget items"
ON public.budget_items
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update budget items"
ON public.budget_items
FOR UPDATE
TO authenticated
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete budget items"
ON public.budget_items
FOR DELETE
TO authenticated
USING (auth.uid() IS NOT NULL);

-- budget_sub_items
CREATE POLICY "Authenticated users can view budget sub items"
ON public.budget_sub_items
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can insert budget sub items"
ON public.budget_sub_items
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update budget sub items"
ON public.budget_sub_items
FOR UPDATE
TO authenticated
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete budget sub items"
ON public.budget_sub_items
FOR DELETE
TO authenticated
USING (auth.uid() IS NOT NULL);
