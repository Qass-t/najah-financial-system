-- Create activities table for programs and activities
CREATE TABLE public.activities (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL,
  budget DECIMAL(12,2) DEFAULT 0,
  start_date DATE,
  end_date DATE,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'completed', 'paused', 'cancelled')),
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create operational_costs table for tracking expenses
CREATE TABLE public.operational_costs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  activity_id UUID REFERENCES public.activities(id) ON DELETE CASCADE,
  cost_type TEXT NOT NULL,
  description TEXT,
  amount DECIMAL(12,2) NOT NULL,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  vendor TEXT,
  invoice_number TEXT,
  payment_status TEXT DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'cancelled')),
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create resource_consumption table
CREATE TABLE public.resource_consumption (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  activity_id UUID REFERENCES public.activities(id) ON DELETE CASCADE,
  resource_type TEXT NOT NULL,
  resource_name TEXT NOT NULL,
  quantity DECIMAL(10,2) NOT NULL,
  unit TEXT NOT NULL,
  unit_cost DECIMAL(10,2) NOT NULL,
  consumption_date DATE NOT NULL DEFAULT CURRENT_DATE,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create cost_categories table
CREATE TABLE public.cost_categories (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  color TEXT DEFAULT '#3B82F6',
  icon TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create optimization_suggestions table
CREATE TABLE public.optimization_suggestions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  activity_id UUID REFERENCES public.activities(id) ON DELETE CASCADE,
  suggestion_type TEXT NOT NULL CHECK (suggestion_type IN ('waste', 'efficiency', 'saving', 'reallocation')),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  potential_savings DECIMAL(12,2),
  priority TEXT DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'implemented', 'rejected', 'under_review')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.operational_costs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resource_consumption ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cost_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.optimization_suggestions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for activities
CREATE POLICY "Authenticated users can view activities" ON public.activities FOR SELECT USING (true);
CREATE POLICY "Admins and managers can insert activities" ON public.activities FOR INSERT WITH CHECK (is_admin(auth.uid()) OR has_role(auth.uid(), 'manager'));
CREATE POLICY "Admins and managers can update activities" ON public.activities FOR UPDATE USING (is_admin(auth.uid()) OR has_role(auth.uid(), 'manager'));
CREATE POLICY "Admins can delete activities" ON public.activities FOR DELETE USING (is_admin(auth.uid()));

-- RLS Policies for operational_costs
CREATE POLICY "Authenticated users can view costs" ON public.operational_costs FOR SELECT USING (true);
CREATE POLICY "Admins and managers can insert costs" ON public.operational_costs FOR INSERT WITH CHECK (is_admin(auth.uid()) OR has_role(auth.uid(), 'manager'));
CREATE POLICY "Admins and managers can update costs" ON public.operational_costs FOR UPDATE USING (is_admin(auth.uid()) OR has_role(auth.uid(), 'manager'));
CREATE POLICY "Admins can delete costs" ON public.operational_costs FOR DELETE USING (is_admin(auth.uid()));

-- RLS Policies for resource_consumption
CREATE POLICY "Authenticated users can view consumption" ON public.resource_consumption FOR SELECT USING (true);
CREATE POLICY "Admins and managers can insert consumption" ON public.resource_consumption FOR INSERT WITH CHECK (is_admin(auth.uid()) OR has_role(auth.uid(), 'manager'));
CREATE POLICY "Admins and managers can update consumption" ON public.resource_consumption FOR UPDATE USING (is_admin(auth.uid()) OR has_role(auth.uid(), 'manager'));
CREATE POLICY "Admins can delete consumption" ON public.resource_consumption FOR DELETE USING (is_admin(auth.uid()));

-- RLS Policies for cost_categories
CREATE POLICY "Anyone can view categories" ON public.cost_categories FOR SELECT USING (true);
CREATE POLICY "Admins can manage categories" ON public.cost_categories FOR ALL USING (is_admin(auth.uid()));

-- RLS Policies for optimization_suggestions
CREATE POLICY "Authenticated users can view suggestions" ON public.optimization_suggestions FOR SELECT USING (true);
CREATE POLICY "Admins and managers can manage suggestions" ON public.optimization_suggestions FOR ALL USING (is_admin(auth.uid()) OR has_role(auth.uid(), 'manager'));

-- Add triggers for updated_at
CREATE TRIGGER update_activities_updated_at BEFORE UPDATE ON public.activities FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_operational_costs_updated_at BEFORE UPDATE ON public.operational_costs FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_resource_consumption_updated_at BEFORE UPDATE ON public.resource_consumption FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_optimization_suggestions_updated_at BEFORE UPDATE ON public.optimization_suggestions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Insert default cost categories
INSERT INTO public.cost_categories (name, description, color, icon) VALUES
  ('رواتب وأجور', 'رواتب الموظفين والعاملين', '#3B82F6', 'Users'),
  ('مصروفات تشغيلية', 'إيجار، كهرباء، ماء، اتصالات', '#10B981', 'Building'),
  ('مستلزمات ومواد', 'مواد استهلاكية ولوازم مكتبية', '#F59E0B', 'Package'),
  ('صيانة وإصلاح', 'صيانة المعدات والمرافق', '#EF4444', 'Wrench'),
  ('تسويق ودعاية', 'حملات تسويقية وإعلانية', '#8B5CF6', 'Megaphone'),
  ('تدريب وتطوير', 'برامج تدريب الموظفين', '#06B6D4', 'GraduationCap'),
  ('سفر ونقل', 'مصاريف السفر والتنقل', '#EC4899', 'Plane'),
  ('خدمات مهنية', 'استشارات وخدمات خارجية', '#14B8A6', 'Briefcase');