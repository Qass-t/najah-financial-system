-- Create revenues table
CREATE TABLE public.revenues (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  source TEXT NOT NULL,
  amount NUMERIC NOT NULL DEFAULT 0,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create revenue_allocations table for detailed items
CREATE TABLE public.revenue_allocations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  revenue_id UUID NOT NULL REFERENCES public.revenues(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  percentage NUMERIC NOT NULL DEFAULT 0,
  allocated_amount NUMERIC NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create budgets table
CREATE TABLE public.budgets (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  year TEXT NOT NULL,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create budget_items table
CREATE TABLE public.budget_items (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  budget_id UUID NOT NULL REFERENCES public.budgets(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create budget_sub_items table
CREATE TABLE public.budget_sub_items (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  budget_item_id UUID NOT NULL REFERENCES public.budget_items(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 1,
  unit_cost NUMERIC NOT NULL DEFAULT 0,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create expenses table
CREATE TABLE public.expenses (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  amount NUMERIC NOT NULL DEFAULT 0,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  category TEXT,
  budget_item_id UUID REFERENCES public.budget_items(id) ON DELETE SET NULL,
  budget_sub_item_id UUID REFERENCES public.budget_sub_items(id) ON DELETE SET NULL,
  notes TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.revenues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.revenue_allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budget_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budget_sub_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;

-- RLS Policies for revenues
CREATE POLICY "Authenticated users can view revenues" ON public.revenues
  FOR SELECT USING (true);

CREATE POLICY "Admins and managers can insert revenues" ON public.revenues
  FOR INSERT WITH CHECK (is_admin(auth.uid()) OR has_role(auth.uid(), 'manager'::app_role));

CREATE POLICY "Admins and managers can update revenues" ON public.revenues
  FOR UPDATE USING (is_admin(auth.uid()) OR has_role(auth.uid(), 'manager'::app_role));

CREATE POLICY "Admins can delete revenues" ON public.revenues
  FOR DELETE USING (is_admin(auth.uid()));

-- RLS Policies for revenue_allocations
CREATE POLICY "Authenticated users can view revenue allocations" ON public.revenue_allocations
  FOR SELECT USING (true);

CREATE POLICY "Admins and managers can insert revenue allocations" ON public.revenue_allocations
  FOR INSERT WITH CHECK (is_admin(auth.uid()) OR has_role(auth.uid(), 'manager'::app_role));

CREATE POLICY "Admins and managers can update revenue allocations" ON public.revenue_allocations
  FOR UPDATE USING (is_admin(auth.uid()) OR has_role(auth.uid(), 'manager'::app_role));

CREATE POLICY "Admins can delete revenue allocations" ON public.revenue_allocations
  FOR DELETE USING (is_admin(auth.uid()));

-- RLS Policies for budgets
CREATE POLICY "Authenticated users can view budgets" ON public.budgets
  FOR SELECT USING (true);

CREATE POLICY "Admins and managers can insert budgets" ON public.budgets
  FOR INSERT WITH CHECK (is_admin(auth.uid()) OR has_role(auth.uid(), 'manager'::app_role));

CREATE POLICY "Admins and managers can update budgets" ON public.budgets
  FOR UPDATE USING (is_admin(auth.uid()) OR has_role(auth.uid(), 'manager'::app_role));

CREATE POLICY "Admins can delete budgets" ON public.budgets
  FOR DELETE USING (is_admin(auth.uid()));

-- RLS Policies for budget_items
CREATE POLICY "Authenticated users can view budget items" ON public.budget_items
  FOR SELECT USING (true);

CREATE POLICY "Admins and managers can insert budget items" ON public.budget_items
  FOR INSERT WITH CHECK (is_admin(auth.uid()) OR has_role(auth.uid(), 'manager'::app_role));

CREATE POLICY "Admins and managers can update budget items" ON public.budget_items
  FOR UPDATE USING (is_admin(auth.uid()) OR has_role(auth.uid(), 'manager'::app_role));

CREATE POLICY "Admins can delete budget items" ON public.budget_items
  FOR DELETE USING (is_admin(auth.uid()));

-- RLS Policies for budget_sub_items
CREATE POLICY "Authenticated users can view budget sub items" ON public.budget_sub_items
  FOR SELECT USING (true);

CREATE POLICY "Admins and managers can insert budget sub items" ON public.budget_sub_items
  FOR INSERT WITH CHECK (is_admin(auth.uid()) OR has_role(auth.uid(), 'manager'::app_role));

CREATE POLICY "Admins and managers can update budget sub items" ON public.budget_sub_items
  FOR UPDATE USING (is_admin(auth.uid()) OR has_role(auth.uid(), 'manager'::app_role));

CREATE POLICY "Admins can delete budget sub items" ON public.budget_sub_items
  FOR DELETE USING (is_admin(auth.uid()));

-- RLS Policies for expenses
CREATE POLICY "Authenticated users can view expenses" ON public.expenses
  FOR SELECT USING (true);

CREATE POLICY "Admins and managers can insert expenses" ON public.expenses
  FOR INSERT WITH CHECK (is_admin(auth.uid()) OR has_role(auth.uid(), 'manager'::app_role));

CREATE POLICY "Admins and managers can update expenses" ON public.expenses
  FOR UPDATE USING (is_admin(auth.uid()) OR has_role(auth.uid(), 'manager'::app_role));

CREATE POLICY "Admins can delete expenses" ON public.expenses
  FOR DELETE USING (is_admin(auth.uid()));

-- Create triggers for updated_at
CREATE TRIGGER update_revenues_updated_at BEFORE UPDATE ON public.revenues
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_revenue_allocations_updated_at BEFORE UPDATE ON public.revenue_allocations
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_budgets_updated_at BEFORE UPDATE ON public.budgets
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_budget_items_updated_at BEFORE UPDATE ON public.budget_items
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_budget_sub_items_updated_at BEFORE UPDATE ON public.budget_sub_items
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_expenses_updated_at BEFORE UPDATE ON public.expenses
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();