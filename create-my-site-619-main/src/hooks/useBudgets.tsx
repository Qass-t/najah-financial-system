import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";
import { toast } from "sonner";

export interface SubItem {
  id: string;
  name: string;
  count: number;
  unitCost: number;
  additionalBudget?: number;
  expanded?: boolean;
  subItems?: SubItem[];
  revenueAmount?: number;
  expenseAmount?: number;
}

export interface BudgetItem {
  id: string;
  name: string;
  expanded: boolean;
  subItems: SubItem[];
  sortOrder?: number;
}

export interface Budget {
  id: string;
  name: string;
  year: string;
  createdAt: Date;
  updatedAt: Date;
  items: BudgetItem[];
}

export const useBudgets = () => {
  const { user } = useAuth();
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [loading, setLoading] = useState(true);

  const calculateSubItemTotal = (subItem: SubItem): number => {
    // Current requirement: Revenues increase the budget, expenses don't decrease it (affect themselves only)
    const ownTotal = (subItem.count * subItem.unitCost) + (subItem.revenueAmount || 0);
    const childrenTotal = (subItem.subItems || []).reduce(
      (sum, child) => sum + calculateSubItemTotal(child),
      0
    );
    return ownTotal + childrenTotal;
  };

  const calculateBudgetTotal = (budget: Budget) => {
    return budget.items.reduce((sum, item) => {
      return sum + item.subItems.reduce(
        (s, sub) => s + calculateSubItemTotal(sub),
        0
      );
    }, 0);
  };

  const fetchBudgets = useCallback(async () => {
    try {
      setLoading(true);
      
      // Fetch budgets
      const { data: budgetsData, error: budgetsError } = await supabase
        .from("budgets")
        .select("*")
        .order("created_at", { ascending: false });

      if (budgetsError) throw budgetsError;

      // Fetch items for all budgets
      const { data: itemsData, error: itemsError } = await supabase
        .from("budget_items")
        .select("*")
        .order("sort_order", { ascending: true });

      if (itemsError) throw itemsError;

      // Fetch sub items for all items
      const { data: subItemsData, error: subItemsError } = await supabase
        .from("budget_sub_items")
        .select("*")
        .order("sort_order", { ascending: true });

      if (subItemsError) throw subItemsError;

      // Fetch revenue allocations
      const { data: allocationsData, error: allocationsError } = await supabase
        .from("revenue_allocations")
        .select("*");

      // Fetch expenses
      const { data: expensesData, error: expensesError } = await supabase
        .from("expenses")
        .select("*");

      // Helper function to build nested sub-items
      const buildNestedSubItems = (
        allSubItems: typeof subItemsData,
        parentId: string | null,
        budgetItemId: string | null
      ): SubItem[] => {
        return (allSubItems || [])
          .filter((sub) => {
            if (parentId) {
              return sub.parent_sub_item_id === parentId;
            }
            return sub.budget_item_id === budgetItemId && !sub.parent_sub_item_id;
          })
          .map((sub) => {
            // Calculate revenue for this sub-item
            const subItemRevenue = (allocationsData || [])
              .filter(a => a.budget_sub_item_id === sub.id)
              .reduce((sum, a) => sum + Number(a.allocated_amount), 0);

            // Calculate expenses for this sub-item
            const subItemExpenses = (expensesData || [])
              .filter(e => e.budget_sub_item_id === sub.id)
              .reduce((sum, e) => sum + Number(e.amount), 0);

            return {
              id: sub.id,
              name: sub.name,
              count: sub.count || 1,
              unitCost: Number(sub.unit_cost) || 0,
              expanded: true,
              revenueAmount: subItemRevenue,
              expenseAmount: subItemExpenses,
              subItems: buildNestedSubItems(allSubItems, sub.id, null),
            };
          });
      };

      // Build the budget structure
      const formattedBudgets: Budget[] = (budgetsData || []).map((budget) => {
        const budgetItems = (itemsData || [])
          .filter((item) => item.budget_id === budget.id)
          .map((item) => {
            const subItems = buildNestedSubItems(subItemsData, null, item.id);

            return {
              id: item.id,
              name: item.name,
              expanded: true,
              subItems,
              sortOrder: item.sort_order,
            };
          });

        return {
          id: budget.id,
          name: budget.name,
          year: budget.year,
          createdAt: new Date(budget.created_at),
          updatedAt: new Date(budget.updated_at),
          items: budgetItems,
        };
      });

      setBudgets(formattedBudgets);
    } catch (error) {
      console.error("Error fetching budgets:", error);
      toast.error("حدث خطأ أثناء جلب الميزانيات");
    } finally {
      setLoading(false);
    }
  }, []);

  // Realtime subscription for auto-refresh
  useEffect(() => {
    // Subscribe to changes on budgets, budget_items, and budget_sub_items
    const budgetsChannel = supabase
      .channel('budgets-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'budgets' },
        () => {
          fetchBudgets();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'budget_items' },
        () => {
          fetchBudgets();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'budget_sub_items' },
        () => {
          fetchBudgets();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'revenue_allocations' },
        () => {
          fetchBudgets();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'expenses' },
        () => {
          fetchBudgets();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(budgetsChannel);
    };
  }, [fetchBudgets]);

  useEffect(() => {
    fetchBudgets();
  }, [fetchBudgets]);

  const addBudget = async (name: string, year: string): Promise<Budget | null> => {
    try {
      const { data, error } = await supabase
        .from("budgets")
        .insert({
          name,
          year,
          created_by: user?.id,
        })
        .select()
        .single();

      if (error) throw error;

      const newBudget: Budget = {
        id: data.id,
        name: data.name,
        year: data.year,
        createdAt: new Date(data.created_at),
        updatedAt: new Date(data.updated_at),
        items: [],
      };

      setBudgets((prev) => [newBudget, ...prev]);
      toast.success("تم إنشاء الميزانية بنجاح");
      return newBudget;
    } catch (error) {
      console.error("Error adding budget:", error);
      toast.error("حدث خطأ أثناء إنشاء الميزانية");
      return null;
    }
  };

  const updateBudget = async (budgetId: string, name: string, year: string) => {
    try {
      const { error } = await supabase
        .from("budgets")
        .update({ name, year })
        .eq("id", budgetId);

      if (error) throw error;

      setBudgets((prev) =>
        prev.map((b) =>
          b.id === budgetId
            ? { ...b, name, year, updatedAt: new Date() }
            : b
        )
      );
      toast.success("تم تحديث الميزانية بنجاح");
    } catch (error) {
      console.error("Error updating budget:", error);
      toast.error("حدث خطأ أثناء تحديث الميزانية");
    }
  };

  const deleteBudget = async (budgetId: string) => {
    try {
      const { error } = await supabase
        .from("budgets")
        .delete()
        .eq("id", budgetId);

      if (error) throw error;

      setBudgets((prev) => prev.filter((b) => b.id !== budgetId));
      toast.success("تم حذف الميزانية بنجاح");
    } catch (error) {
      console.error("Error deleting budget:", error);
      toast.error("حدث خطأ أثناء حذف الميزانية");
    }
  };

  const addBudgetItem = async (budgetId: string, name: string): Promise<BudgetItem | null> => {
    try {
      const budget = budgets.find((b) => b.id === budgetId);
      const sortOrder = budget ? budget.items.length : 0;

      const { data, error } = await supabase
        .from("budget_items")
        .insert({
          budget_id: budgetId,
          name,
          sort_order: sortOrder,
        })
        .select()
        .single();

      if (error) throw error;

      const newItem: BudgetItem = {
        id: data.id,
        name: data.name,
        expanded: true,
        subItems: [],
        sortOrder: data.sort_order,
      };

      setBudgets((prev) =>
        prev.map((b) =>
          b.id === budgetId
            ? { ...b, items: [...b.items, newItem], updatedAt: new Date() }
            : b
        )
      );

      return newItem;
    } catch (error) {
      console.error("Error adding budget item:", error);
      toast.error("حدث خطأ أثناء إضافة البند");
      return null;
    }
  };

  const updateBudgetItem = async (itemId: string, name: string) => {
    try {
      const { error } = await supabase
        .from("budget_items")
        .update({ name })
        .eq("id", itemId);

      if (error) throw error;

      setBudgets((prev) =>
        prev.map((b) => ({
          ...b,
          items: b.items.map((item) =>
            item.id === itemId ? { ...item, name } : item
          ),
        }))
      );
    } catch (error) {
      console.error("Error updating budget item:", error);
      toast.error("حدث خطأ أثناء تحديث البند");
    }
  };

  const deleteBudgetItem = async (itemId: string) => {
    try {
      const { error } = await supabase
        .from("budget_items")
        .delete()
        .eq("id", itemId);

      if (error) throw error;

      setBudgets((prev) =>
        prev.map((b) => ({
          ...b,
          items: b.items.filter((item) => item.id !== itemId),
        }))
      );
    } catch (error) {
      console.error("Error deleting budget item:", error);
      toast.error("حدث خطأ أثناء حذف البند");
    }
  };

  const addSubItem = async (
    budgetItemId: string,
    name: string,
    count: number = 1,
    unitCost: number = 0
  ): Promise<SubItem | null> => {
    try {
      const { data, error } = await supabase
        .from("budget_sub_items")
        .insert({
          budget_item_id: budgetItemId,
          name,
          count,
          unit_cost: unitCost,
        })
        .select()
        .single();

      if (error) throw error;

      const newSubItem: SubItem = {
        id: data.id,
        name: data.name,
        count: data.count,
        unitCost: Number(data.unit_cost),
        expanded: true,
        subItems: [],
      };

      setBudgets((prev) =>
        prev.map((b) => ({
          ...b,
          items: b.items.map((item) =>
            item.id === budgetItemId
              ? { ...item, subItems: [...item.subItems, newSubItem] }
              : item
          ),
        }))
      );

      return newSubItem;
    } catch (error) {
      console.error("Error adding sub item:", error);
      toast.error("حدث خطأ أثناء إضافة التفرع");
      return null;
    }
  };

  // Add nested sub-item (sub-item inside another sub-item)
  const addNestedSubItem = async (
    parentSubItemId: string,
    name: string,
    count: number = 1,
    unitCost: number = 0
  ): Promise<SubItem | null> => {
    try {
      const { data, error } = await supabase
        .from("budget_sub_items")
        .insert({
          parent_sub_item_id: parentSubItemId,
          name,
          count,
          unit_cost: unitCost,
        })
        .select()
        .single();

      if (error) throw error;

      const newSubItem: SubItem = {
        id: data.id,
        name: data.name,
        count: data.count,
        unitCost: Number(data.unit_cost),
        expanded: true,
        subItems: [],
      };

      // Helper to add nested sub-item recursively
      const addToParent = (items: SubItem[]): SubItem[] => {
        return items.map((item) => {
          if (item.id === parentSubItemId) {
            return {
              ...item,
              subItems: [...(item.subItems || []), newSubItem],
            };
          }
          if (item.subItems && item.subItems.length > 0) {
            return {
              ...item,
              subItems: addToParent(item.subItems),
            };
          }
          return item;
        });
      };

      setBudgets((prev) =>
        prev.map((b) => ({
          ...b,
          items: b.items.map((item) => ({
            ...item,
            subItems: addToParent(item.subItems),
          })),
        }))
      );

      return newSubItem;
    } catch (error) {
      console.error("Error adding nested sub item:", error);
      toast.error("حدث خطأ أثناء إضافة البند الفرعي");
      return null;
    }
  };

  const updateSubItem = async (
    subItemId: string,
    updates: { name?: string; count?: number; unitCost?: number }
  ) => {
    try {
      const { error } = await supabase
        .from("budget_sub_items")
        .update({
          name: updates.name,
          count: updates.count,
          unit_cost: updates.unitCost,
        })
        .eq("id", subItemId);

      if (error) throw error;

      // Force immediate refetch to ensure UI is synchronized
      await fetchBudgets();
    } catch (error) {
      console.error("Error updating sub item:", error);
      toast.error("حدث خطأ أثناء تحديث التفرع");
    }
  };

  const deleteSubItem = async (subItemId: string) => {
    try {
      const { error } = await supabase
        .from("budget_sub_items")
        .delete()
        .eq("id", subItemId);

      if (error) throw error;

      // Helper to delete sub-item recursively
      const deleteRecursively = (items: SubItem[]): SubItem[] => {
        return items
          .filter((sub) => sub.id !== subItemId)
          .map((sub) => ({
            ...sub,
            subItems: sub.subItems ? deleteRecursively(sub.subItems) : [],
          }));
      };

      setBudgets((prev) =>
        prev.map((b) => ({
          ...b,
          items: b.items.map((item) => ({
            ...item,
            subItems: deleteRecursively(item.subItems),
          })),
        }))
      );
    } catch (error) {
      console.error("Error deleting sub item:", error);
      toast.error("حدث خطأ أثناء حذف التفرع");
    }
  };

  return {
    budgets,
    loading,
    fetchBudgets,
    addBudget,
    updateBudget,
    deleteBudget,
    addBudgetItem,
    updateBudgetItem,
    deleteBudgetItem,
    addSubItem,
    addNestedSubItem,
    updateSubItem,
    deleteSubItem,
    calculateBudgetTotal,
  };
};
