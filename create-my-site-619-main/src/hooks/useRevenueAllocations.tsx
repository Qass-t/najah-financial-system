import { useState, useEffect, useCallback, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useDateFilter } from "@/context/DateFilterContext";

export interface AllocationByItem {
  budgetItemId: string | null;
  budgetSubItemId: string | null;
  totalAllocated: number;
}

export interface RawAllocation {
  budgetItemId: string | null;
  budgetSubItemId: string | null;
  allocatedAmount: number;
  date: string | null;
}

export const useRevenueAllocations = () => {
  const { dateFrom, dateTo } = useDateFilter();
  
  // Store raw allocations for flexible querying
  const [rawAllocations, setRawAllocations] = useState<RawAllocation[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAllocations = useCallback(async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("revenue_allocations")
        .select("budget_item_id, budget_sub_item_id, allocated_amount, revenues(date)");

      if (error) throw error;

      // Store raw data for flexible querying
      const raw = ((data as unknown as Array<{
        budget_item_id: string | null;
        budget_sub_item_id: string | null;
        allocated_amount: number;
        revenues: { date: string } | null;
      }>) || []).map((row) => ({
        budgetItemId: row.budget_item_id,
        budgetSubItemId: row.budget_sub_item_id,
        allocatedAmount: Number(row.allocated_amount),
        date: row.revenues?.date || null,
      }));

      setRawAllocations(raw);
    } catch (error) {
      console.error("Error fetching revenue allocations:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllocations();

    // Subscribe to realtime changes for revenue allocations
    const channel = supabase
      .channel("revenue-allocations-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "revenue_allocations" },
        () => {
          console.log("[Revenue Allocations] Realtime update received");
          fetchAllocations();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchAllocations]);

  // Filter allocations based on the global date filter
  const filteredAllocations = useMemo(() => {
    return rawAllocations.filter((a) => {
      if (!a.date) return true;
      return a.date >= dateFrom && a.date <= dateTo;
    });
  }, [rawAllocations, dateFrom, dateTo]);

  // Get allocated amount for a specific sub-item
  const getAllocatedForSubItem = useCallback((subItemId: string): number => {
    return filteredAllocations
      .filter((a) => a.budgetSubItemId === subItemId)
      .reduce((sum, a) => sum + a.allocatedAmount, 0);
  }, [filteredAllocations]);

  // Get allocated amount for a budget item (main item) - includes ALL allocations with this budget_item_id
  const getAllocatedForBudgetItem = useCallback((budgetItemId: string): number => {
    return filteredAllocations
      .filter((a) => a.budgetItemId === budgetItemId)
      .reduce((sum, a) => sum + a.allocatedAmount, 0);
  }, [filteredAllocations]);

  // Get total allocated across all items
  const getTotalAllocated = useCallback((): number => {
    return filteredAllocations.reduce((sum, a) => sum + a.allocatedAmount, 0);
  }, [filteredAllocations]);

  // Build grouped allocations for backward compatibility
  const allocations: AllocationByItem[] = useMemo(() => {
    const grouped: Record<string, AllocationByItem> = {};
    filteredAllocations.forEach((row) => {
      const key = `${row.budgetItemId || 'null'}-${row.budgetSubItemId || 'null'}`;
      if (!grouped[key]) {
        grouped[key] = {
          budgetItemId: row.budgetItemId,
          budgetSubItemId: row.budgetSubItemId,
          totalAllocated: 0,
        };
      }
      grouped[key].totalAllocated += row.allocatedAmount;
    });
    return Object.values(grouped);
  }, [filteredAllocations]);

  return {
    allocations,
    loading,
    refetch: fetchAllocations,
    getAllocatedForSubItem,
    getAllocatedForBudgetItem,
    getTotalAllocated,
  };
};
