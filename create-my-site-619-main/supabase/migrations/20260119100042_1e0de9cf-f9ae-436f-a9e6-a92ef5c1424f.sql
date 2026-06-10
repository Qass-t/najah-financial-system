-- Add parent_sub_item_id column to support nested sub-items
ALTER TABLE public.budget_sub_items 
ADD COLUMN parent_sub_item_id uuid REFERENCES public.budget_sub_items(id) ON DELETE CASCADE;

-- Create index for better query performance
CREATE INDEX idx_budget_sub_items_parent ON public.budget_sub_items(parent_sub_item_id);

-- Make budget_item_id nullable for nested sub-items (they belong to parent sub-item instead)
ALTER TABLE public.budget_sub_items 
ALTER COLUMN budget_item_id DROP NOT NULL;