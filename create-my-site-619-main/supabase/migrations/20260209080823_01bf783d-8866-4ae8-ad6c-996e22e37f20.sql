-- Enable realtime for revenues and expenses tables
ALTER PUBLICATION supabase_realtime ADD TABLE public.revenues;
ALTER PUBLICATION supabase_realtime ADD TABLE public.revenue_allocations;
ALTER PUBLICATION supabase_realtime ADD TABLE public.expenses;