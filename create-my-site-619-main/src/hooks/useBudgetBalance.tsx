import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useBudgetsStore } from "@/context/BudgetsContext";

const ASSOCIATION_BUDGET_NAME = "موازنة الجمعية";

export interface BudgetBalanceInfo {
  openingBalance: number;
  totalBudgetAllocated: number;
  remainingBalance: number;
  isFullyAllocated: boolean;
  allocationPercentage: number;
  loading: boolean;
}

export const useBudgetBalance = () => {
  const { budgets, loading: budgetsLoading } = useBudgetsStore();
  const [openingBalance, setOpeningBalance] = useState<number>(0);
  const [totalRevenues, setTotalRevenues] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  // Find association budget
  const associationBudget = budgets.find(
    (b) => (b.name || "").trim() === ASSOCIATION_BUDGET_NAME
  );

  // Calculate total from all budget sub-items recursively
  const calculateSubItemTotal = (subItem: { count: number; unitCost: number; revenueAmount?: number; subItems?: unknown[] }): number => {
    const ownTotal = (subItem.count * subItem.unitCost) + (subItem.revenueAmount || 0);
    const childrenTotal = (subItem.subItems || []).reduce(
      (sum: number, child: unknown) => sum + calculateSubItemTotal(child as { count: number; unitCost: number; revenueAmount?: number; subItems?: unknown[] }),
      0
    );
    return ownTotal + childrenTotal;
  };

  const totalBudgetAllocated = associationBudget
    ? associationBudget.items.reduce((sum, item) => {
        return sum + item.subItems.reduce(
          (s, sub) => s + calculateSubItemTotal(sub),
          0
        );
      }, 0)
    : 0;

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      // Fetch opening balance
      const { data: settingsList } = await supabase
        .from("system_settings")
        .select("value")
        .eq("key", "opening_balance")
        .limit(1);

      const settingsData = settingsList?.[0] || null;

      const balance = settingsData?.value && typeof settingsData.value === 'object' && 'amount' in settingsData.value
        ? Number((settingsData.value as { amount: number }).amount)
        : 0;

      setOpeningBalance(balance);

      // Fetch total revenues
      const { data: revenuesData } = await supabase
        .from("revenues")
        .select("amount");
      
      const totalRev = (revenuesData || []).reduce((sum, r) => sum + Number(r.amount), 0);
      setTotalRevenues(totalRev);

    } catch (error) {
      console.error("Error fetching budget balance data:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();

    // Listen for updates
    const handleUpdate = () => fetchData();
    window.addEventListener('openingBalanceUpdated', handleUpdate);
    
    // Subscribe to revenue changes
    const revenueChannel = supabase
      .channel('revenue-balance-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'revenues' }, fetchData)
      .subscribe();

    return () => {
      window.removeEventListener('openingBalanceUpdated', handleUpdate);
      supabase.removeChannel(revenueChannel);
    };
  }, [fetchData]);

  const totalAvailable = openingBalance + totalRevenues;
  const remainingBalance = totalAvailable - totalBudgetAllocated;
  const isFullyAllocated = remainingBalance <= 0;
  const allocationPercentage = totalAvailable > 0 
    ? Math.min((totalBudgetAllocated / totalAvailable) * 100, 100)
    : 0;

  return {
    openingBalance,
    totalRevenues,
    totalAvailable,
    totalBudgetAllocated,
    remainingBalance,
    isFullyAllocated,
    allocationPercentage,
    loading: loading || budgetsLoading,
    refetch: fetchData,
  };
};
