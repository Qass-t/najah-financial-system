import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";
import { toast } from "sonner";

export interface RevenueAllocation {
  id: string;
  name: string;
  percentage: number;
  allocatedAmount: number;
  budgetItemId: string | null;
  budgetSubItemId: string | null;
}

export interface Revenue {
  id: string;
  name: string;
  source: string;
  amount: number;
  date: string;
  createdAt: string;
  allocations: RevenueAllocation[];
}

export const useRevenues = () => {
  const { user } = useAuth();
  const [revenues, setRevenues] = useState<Revenue[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchRevenues = useCallback(async () => {
    try {
      setLoading(true);

      // Fetch revenues
      const { data: revenuesData, error: revenuesError } = await supabase
        .from("revenues")
        .select("*")
        .order("date", { ascending: false });

      if (revenuesError) throw revenuesError;

      // Fetch allocations
      const { data: allocationsData, error: allocationsError } = await supabase
        .from("revenue_allocations")
        .select("*");

      if (allocationsError) throw allocationsError;

      const formattedRevenues: Revenue[] = (revenuesData || []).map((revenue) => {
        const allocations = (allocationsData || [])
          .filter((a) => a.revenue_id === revenue.id)
          .map((a) => ({
            id: a.id,
            name: a.name,
            percentage: Number(a.percentage),
            allocatedAmount: Number(a.allocated_amount),
            budgetItemId: a.budget_item_id,
            budgetSubItemId: a.budget_sub_item_id,
          }));

        return {
          id: revenue.id,
          name: revenue.name,
          source: revenue.source,
          amount: Number(revenue.amount),
          date: revenue.date,
          createdAt: revenue.created_at,
          allocations,
        };
      });

      setRevenues(formattedRevenues);
    } catch (error) {
      console.error("Error fetching revenues:", error);
      toast.error("حدث خطأ أثناء جلب الإيرادات");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRevenues();

    // Subscribe to realtime changes for revenues and allocations
    const revenuesChannel = supabase
      .channel('revenues-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'revenues' },
        () => {
          console.log('[Revenues] Realtime update received');
          fetchRevenues();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'revenue_allocations' },
        () => {
          console.log('[Allocations] Realtime update received');
          fetchRevenues();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(revenuesChannel);
    };
  }, [fetchRevenues]);

  // Get the last defined allocation pattern from previous revenues
  const getLastAllocationPattern = (): { name: string; percentage: number; budgetItemId: string | null; budgetSubItemId: string | null }[] => {
    // Find the most recent revenue that has allocations
    const revenueWithAllocations = revenues.find(r => r.allocations.length > 0);
    if (!revenueWithAllocations) return [];
    
    return revenueWithAllocations.allocations.map(a => ({
      name: a.name,
      percentage: a.percentage,
      budgetItemId: a.budgetItemId,
      budgetSubItemId: a.budgetSubItemId,
    }));
  };

  const addRevenue = async (
    name: string,
    source: string,
    amount: number,
    date: string
  ): Promise<Revenue | null> => {
    try {
      // Get the allocation pattern before adding the new revenue
      const allocationPattern = getLastAllocationPattern();
      
      const { data, error } = await supabase
        .from("revenues")
        .insert({
          name,
          source,
          amount,
          date,
          created_by: user?.id,
        })
        .select()
        .single();

      if (error) throw error;

      const newRevenue: Revenue = {
        id: data.id,
        name: data.name,
        source: data.source,
        amount: Number(data.amount),
        date: data.date,
        createdAt: data.created_at,
        allocations: [],
      };

      // Auto-distribute based on previous pattern
      if (allocationPattern.length > 0) {
        const newAllocations: RevenueAllocation[] = [];
        
        for (const pattern of allocationPattern) {
          const allocatedAmount = (amount * pattern.percentage) / 100;
          
          const { data: allocationData, error: allocationError } = await supabase
            .from("revenue_allocations")
            .insert({
              revenue_id: data.id,
              name: pattern.name,
              percentage: pattern.percentage,
              allocated_amount: allocatedAmount,
              budget_item_id: pattern.budgetItemId,
              budget_sub_item_id: pattern.budgetSubItemId,
            })
            .select()
            .single();

          if (!allocationError && allocationData) {
            newAllocations.push({
              id: allocationData.id,
              name: allocationData.name,
              percentage: Number(allocationData.percentage),
              allocatedAmount: Number(allocationData.allocated_amount),
              budgetItemId: allocationData.budget_item_id,
              budgetSubItemId: allocationData.budget_sub_item_id,
            });
          }
        }
        
        newRevenue.allocations = newAllocations;
        toast.success(`تم إضافة الإيراد وتوزيعه تلقائياً على ${newAllocations.length} بنود`);
      } else {
        toast.success("تم إضافة الإيراد بنجاح");
      }

      setRevenues((prev) => [newRevenue, ...prev]);
      return newRevenue;
    } catch (error) {
      console.error("Error adding revenue:", error);
      toast.error("حدث خطأ أثناء إضافة الإيراد");
      return null;
    }
  };

  const updateRevenue = async (
    revenueId: string,
    updates: { name?: string; source?: string; amount?: number; date?: string }
  ) => {
    try {
      const { error } = await supabase
        .from("revenues")
        .update(updates)
        .eq("id", revenueId);

      if (error) throw error;

      // If amount changed, update allocations
      if (updates.amount !== undefined) {
        const revenue = revenues.find((r) => r.id === revenueId);
        if (revenue) {
          for (const allocation of revenue.allocations) {
            const newAllocatedAmount = (updates.amount * allocation.percentage) / 100;
            await supabase
              .from("revenue_allocations")
              .update({ allocated_amount: newAllocatedAmount })
              .eq("id", allocation.id);
          }
        }
      }

      setRevenues((prev) =>
        prev.map((r) =>
          r.id === revenueId
            ? {
                ...r,
                ...updates,
                allocations: updates.amount
                  ? r.allocations.map((a) => ({
                      ...a,
                      allocatedAmount: (updates.amount! * a.percentage) / 100,
                    }))
                  : r.allocations,
              }
            : r
        )
      );
      toast.success("تم تحديث الإيراد بنجاح");
    } catch (error) {
      console.error("Error updating revenue:", error);
      toast.error("حدث خطأ أثناء تحديث الإيراد");
    }
  };

  const deleteRevenue = async (revenueId: string) => {
    try {
      // First delete associated allocations to avoid foreign key constraint errors
      const { error: allocationsError } = await supabase
        .from("revenue_allocations")
        .delete()
        .eq("revenue_id", revenueId);

      if (allocationsError) throw allocationsError;

      const { error } = await supabase
        .from("revenues")
        .delete()
        .eq("id", revenueId);

      if (error) throw error;

      setRevenues((prev) => prev.filter((r) => r.id !== revenueId));
      toast.success("تم حذف الإيراد وتوزيعاته بنجاح");
    } catch (error) {
      console.error("Error deleting revenue:", error);
      toast.error("حدث خطأ أثناء حذف الإيراد");
    }
  };

  const addAllocation = async (
    revenueId: string,
    name: string,
    percentage: number,
    budgetItemId?: string | null,
    budgetSubItemId?: string | null
  ): Promise<RevenueAllocation | null> => {
    try {
      const revenue = revenues.find((r) => r.id === revenueId);
      if (!revenue) return null;

      const allocatedAmount = (revenue.amount * percentage) / 100;

      const { data, error } = await supabase
        .from("revenue_allocations")
        .insert({
          revenue_id: revenueId,
          name,
          percentage,
          allocated_amount: allocatedAmount,
          budget_item_id: budgetItemId || null,
          budget_sub_item_id: budgetSubItemId || null,
        })
        .select()
        .single();

      if (error) throw error;

      const newAllocation: RevenueAllocation = {
        id: data.id,
        name: data.name,
        percentage: Number(data.percentage),
        allocatedAmount: Number(data.allocated_amount),
        budgetItemId: data.budget_item_id,
        budgetSubItemId: data.budget_sub_item_id,
      };

      setRevenues((prev) =>
        prev.map((r) =>
          r.id === revenueId
            ? { ...r, allocations: [...r.allocations, newAllocation] }
            : r
        )
      );

      toast.success("تم إضافة التوزيع بنجاح");
      return newAllocation;
    } catch (error) {
      console.error("Error adding allocation:", error);
      toast.error("حدث خطأ أثناء إضافة التوزيع");
      return null;
    }
  };

  const updateAllocation = async (
    revenueId: string,
    allocationId: string,
    updates: {
      name?: string;
      percentage?: number;
      budgetItemId?: string | null;
      budgetSubItemId?: string | null;
    }
  ) => {
    try {
      const revenue = revenues.find((r) => r.id === revenueId);
      if (!revenue) return;

      const percentage = updates.percentage !== undefined 
        ? updates.percentage 
        : (revenue.allocations.find(a => a.id === allocationId)?.percentage || 0);
      
      const allocatedAmount = (revenue.amount * percentage) / 100;

      const { error } = await supabase
        .from("revenue_allocations")
        .update({
          name: updates.name,
          percentage: percentage,
          allocated_amount: allocatedAmount,
          budget_item_id: updates.budgetItemId !== undefined ? updates.budgetItemId : undefined,
          budget_sub_item_id: updates.budgetSubItemId !== undefined ? updates.budgetSubItemId : undefined,
        })
        .eq("id", allocationId);

      if (error) throw error;

      setRevenues((prev) =>
        prev.map((r) =>
          r.id === revenueId
            ? {
                ...r,
                allocations: r.allocations.map((a) =>
                  a.id === allocationId
                    ? { ...a, ...updates, allocatedAmount }
                    : a
                ),
              }
            : r
        )
      );
      
      toast.success("تم تحديث التوزيع بنجاح");
    } catch (error) {
      console.error("Error updating allocation:", error);
      toast.error("حدث خطأ أثناء تحديث التوزيع");
    }
  };

  const deleteAllocation = async (revenueId: string, allocationId: string) => {
    try {
      const { error } = await supabase
        .from("revenue_allocations")
        .delete()
        .eq("id", allocationId);

      if (error) throw error;

      setRevenues((prev) =>
        prev.map((r) =>
          r.id === revenueId
            ? {
                ...r,
                allocations: r.allocations.filter((a) => a.id !== allocationId),
              }
            : r
        )
      );
      toast.success("تم حذف التوزيع بنجاح");
    } catch (error) {
      console.error("Error deleting allocation:", error);
      toast.error("حدث خطأ أثناء حذف التوزيع");
    }
  };

  const getTotalRevenues = () => {
    return revenues.reduce((sum, r) => sum + r.amount, 0);
  };

  const getTotalAllocated = () => {
    return revenues.reduce(
      (sum, r) => sum + r.allocations.reduce((s, a) => s + a.allocatedAmount, 0),
      0
    );
  };

  return {
    revenues,
    loading,
    fetchRevenues,
    addRevenue,
    updateRevenue,
    deleteRevenue,
    addAllocation,
    updateAllocation,
    deleteAllocation,
    getTotalRevenues,
    getTotalAllocated,
  };
};
