-- Add budget_item_id and budget_sub_item_id columns to revenue_allocations table
ALTER TABLE public.revenue_allocations
ADD COLUMN budget_item_id uuid REFERENCES public.budget_items(id) ON DELETE SET NULL,
ADD COLUMN budget_sub_item_id uuid REFERENCES public.budget_sub_items(id) ON DELETE SET NULL;