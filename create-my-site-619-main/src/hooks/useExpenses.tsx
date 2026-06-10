import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";
import { toast } from "sonner";

export interface Expense {
  id: string;
  name: string;
  amount: number;
  date: string;
  category: string | null;
  budgetItemId: string | null;
  budgetSubItemId: string | null;
  notes: string | null;
}

export const useExpenses = () => {
  const { user } = useAuth();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchExpenses = useCallback(async () => {
    try {
      setLoading(true);

      const { data, error } = await supabase
        .from("expenses")
        .select("*")
        .order("date", { ascending: false });

      if (error) throw error;

      const formattedExpenses: Expense[] = (data || []).map((expense) => ({
        id: expense.id,
        name: expense.name,
        amount: Number(expense.amount),
        date: expense.date,
        category: expense.category,
        budgetItemId: expense.budget_item_id,
        budgetSubItemId: expense.budget_sub_item_id,
        notes: expense.notes,
      }));

      setExpenses(formattedExpenses);
    } catch (error) {
      console.error("Error fetching expenses:", error);
      toast.error("حدث خطأ أثناء جلب المصروفات");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchExpenses();

    // Subscribe to realtime changes for expenses
    const expensesChannel = supabase
      .channel('expenses-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'expenses' },
        () => {
          console.log('[Expenses] Realtime update received');
          fetchExpenses();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(expensesChannel);
    };
  }, [fetchExpenses]);

  const addExpense = async (
    name: string,
    amount: number,
    date: string,
    category?: string,
    budgetItemId?: string,
    budgetSubItemId?: string,
    notes?: string
  ): Promise<Expense | null> => {
    try {
      const { data, error } = await supabase
        .from("expenses")
        .insert({
          name,
          amount,
          date,
          category,
          budget_item_id: budgetItemId,
          budget_sub_item_id: budgetSubItemId,
          notes,
          created_by: user?.id,
        })
        .select()
        .single();

      if (error) throw error;

      const newExpense: Expense = {
        id: data.id,
        name: data.name,
        amount: Number(data.amount),
        date: data.date,
        category: data.category,
        budgetItemId: data.budget_item_id,
        budgetSubItemId: data.budget_sub_item_id,
        notes: data.notes,
      };

      setExpenses((prev) => [newExpense, ...prev]);
      toast.success("تم إضافة المصروف بنجاح");
      return newExpense;
    } catch (error) {
      console.error("Error adding expense:", error);
      toast.error("حدث خطأ أثناء إضافة المصروف");
      return null;
    }
  };

  const updateExpense = async (
    expenseId: string,
    updates: {
      name?: string;
      amount?: number;
      date?: string;
      category?: string;
      budgetItemId?: string | null;
      budgetSubItemId?: string | null;
      notes?: string;
    }
  ) => {
    try {
      const { error } = await supabase
        .from("expenses")
        .update({
          name: updates.name,
          amount: updates.amount,
          date: updates.date,
          category: updates.category,
          budget_item_id: updates.budgetItemId,
          budget_sub_item_id: updates.budgetSubItemId,
          notes: updates.notes,
        })
        .eq("id", expenseId);

      if (error) throw error;

      setExpenses((prev) =>
        prev.map((e) =>
          e.id === expenseId
            ? {
                ...e,
                name: updates.name ?? e.name,
                amount: updates.amount ?? e.amount,
                date: updates.date ?? e.date,
                category: updates.category ?? e.category,
                budgetItemId: updates.budgetItemId !== undefined ? updates.budgetItemId : e.budgetItemId,
                budgetSubItemId: updates.budgetSubItemId !== undefined ? updates.budgetSubItemId : e.budgetSubItemId,
                notes: updates.notes ?? e.notes,
              }
            : e
        )
      );
      toast.success("تم تحديث المصروف بنجاح");
    } catch (error) {
      console.error("Error updating expense:", error);
      toast.error("حدث خطأ أثناء تحديث المصروف");
    }
  };

  const deleteExpense = async (expenseId: string) => {
    try {
      const { error } = await supabase
        .from("expenses")
        .delete()
        .eq("id", expenseId);

      if (error) throw error;

      setExpenses((prev) => prev.filter((e) => e.id !== expenseId));
      toast.success("تم حذف المصروف بنجاح");
    } catch (error) {
      console.error("Error deleting expense:", error);
      toast.error("حدث خطأ أثناء حذف المصروف");
    }
  };

  const getTotalExpenses = () => {
    return expenses.reduce((sum, e) => sum + e.amount, 0);
  };

  const getLinkedExpenses = () => {
    return expenses.filter((e) => e.budgetItemId).length;
  };

  const getUnlinkedExpenses = () => {
    return expenses.filter((e) => !e.budgetItemId).length;
  };

  const getExpensesByBudgetItem = (budgetItemId: string) => {
    return expenses.filter((e) => e.budgetItemId === budgetItemId);
  };

  return {
    expenses,
    loading,
    fetchExpenses,
    addExpense,
    updateExpense,
    deleteExpense,
    getTotalExpenses,
    getLinkedExpenses,
    getUnlinkedExpenses,
    getExpensesByBudgetItem,
  };
};
