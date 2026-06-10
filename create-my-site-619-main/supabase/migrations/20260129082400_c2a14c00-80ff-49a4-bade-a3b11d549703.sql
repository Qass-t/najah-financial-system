-- Add description column to sidebar_links table
ALTER TABLE public.sidebar_links 
ADD COLUMN IF NOT EXISTS description text;

-- Update existing records with descriptions
UPDATE public.sidebar_links SET description = 'نظرة عامة على النظام' WHERE url = '/';
UPDATE public.sidebar_links SET description = 'إدارة الموازنات والميزانيات' WHERE url = '/budgets';
UPDATE public.sidebar_links SET description = 'إدارة مصادر الدخل' WHERE url = '/revenues';
UPDATE public.sidebar_links SET description = 'تتبع المصروفات' WHERE url = '/expenses';
UPDATE public.sidebar_links SET description = 'مراقبة الأداء المالي' WHERE url = '/monitoring';
UPDATE public.sidebar_links SET description = 'تحليل ذكي للتكاليف' WHERE url = '/cost-analysis';
UPDATE public.sidebar_links SET description = 'إعدادات النظام' WHERE url = '/settings';

-- Insert the missing "Association Budget" link
INSERT INTO public.sidebar_links (title, url, icon, sort_order, is_active, description)
VALUES ('موازنة الجمعية', '/budget', 'Wallet', 1, true, 'إدارة الموازنة السنوية للجمعية')
ON CONFLICT DO NOTHING;

-- Reorder to place "Association Budget" at position 1
UPDATE public.sidebar_links SET sort_order = sort_order + 1 WHERE url != '/budget';
UPDATE public.sidebar_links SET sort_order = 1 WHERE url = '/budget';