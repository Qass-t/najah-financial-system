import { useState, useEffect, useMemo, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface Activity {
  id: string;
  name: string;
  category: string;
  budget: number;
  spent: number;
  status: string;
}

export interface MonthlyCost {
  month: string;
  planned: number;
  actual: number;
  variance: number;
  revenues: number;
}

export interface CategoryBreakdown {
  name: string;
  value: number;
  color: string;
  percentage: number;
}

export interface OptimizationSuggestion {
  id: string;
  type: string;
  title: string;
  description: string;
  potentialSavings: number;
  priority: string;
  activity: string;
  status: string;
}

export interface ResourceConsumption {
  id: string;
  resource: string;
  activity: string;
  quantity: number;
  unit: string;
  cost: number;
}

export interface BudgetItemAnalysis {
  id: string;
  name: string;
  planned: number;
  spent: number;
  remaining: number;
  utilizationRate: number;
}

export interface FinancialSummary {
  totalBudget: number;
  totalExpenses: number;
  totalRevenues: number;
  netBalance: number;
  budgetUtilization: number;
  monthsCoverage: number;
}

const categoryColors: Record<string, string> = {
  "رواتب وأجور": "#3B82F6",
  "مصروفات تشغيلية": "#10B981",
  "تدريب وتطوير": "#06B6D4",
  "تسويق ودعاية": "#8B5CF6",
  "صيانة وإصلاح": "#EF4444",
  "خدمات مهنية": "#14B8A6",
  "إيجارات": "#F59E0B",
  "مستلزمات": "#EC4899",
  "تبرعات": "#22C55E",
  "منح": "#0EA5E9",
  "عضويات": "#A855F7",
  "أخرى": "#6B7280",
};

const monthNames = [
  "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
  "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"
];

export const useCostAnalysis = () => {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [monthlyCosts, setMonthlyCosts] = useState<MonthlyCost[]>([]);
  const [categoryBreakdown, setCategoryBreakdown] = useState<CategoryBreakdown[]>([]);
  const [revenueBreakdown, setRevenueBreakdown] = useState<CategoryBreakdown[]>([]);
  const [optimizationSuggestions, setOptimizationSuggestions] = useState<OptimizationSuggestion[]>([]);
  const [resourceConsumption, setResourceConsumption] = useState<ResourceConsumption[]>([]);
  const [budgetItemsAnalysis, setBudgetItemsAnalysis] = useState<BudgetItemAnalysis[]>([]);
  const [financialSummary, setFinancialSummary] = useState<FinancialSummary>({
    totalBudget: 0,
    totalExpenses: 0,
    totalRevenues: 0,
    netBalance: 0,
    budgetUtilization: 0,
    monthsCoverage: 0,
  });
  const [loading, setLoading] = useState(true);

  const fetchActivities = useCallback(async () => {
    const { data: activitiesData, error: activitiesError } = await supabase
      .from("activities")
      .select("*")
      .order("created_at", { ascending: false });

    if (activitiesError) {
      console.error("Error fetching activities:", activitiesError);
      return;
    }

    const { data: costsData, error: costsError } = await supabase
      .from("operational_costs")
      .select("*");

    if (costsError) {
      console.error("Error fetching operational costs:", costsError);
      return;
    }

    const spentByActivity: Record<string, number> = {};
    costsData?.forEach((cost) => {
      if (cost.activity_id) {
        spentByActivity[cost.activity_id] = (spentByActivity[cost.activity_id] || 0) + Number(cost.amount);
      }
    });

    const formattedActivities: Activity[] = (activitiesData || []).map((activity) => ({
      id: activity.id,
      name: activity.name,
      category: activity.category,
      budget: Number(activity.budget) || 0,
      spent: spentByActivity[activity.id] || 0,
      status: activity.status || "active",
    }));

    setActivities(formattedActivities);
  }, []);

  const fetchBudgetItemsAnalysis = useCallback(async () => {
    // Fetch budget items with their sub-items
    const { data: budgetItems, error: itemsError } = await supabase
      .from("budget_items")
      .select("*")
      .order("sort_order");

    if (itemsError) {
      console.error("Error fetching budget items:", itemsError);
      return;
    }

    const { data: subItems, error: subItemsError } = await supabase
      .from("budget_sub_items")
      .select("*");

    if (subItemsError) {
      console.error("Error fetching sub items:", subItemsError);
      return;
    }

    const { data: expenses, error: expensesError } = await supabase
      .from("expenses")
      .select("budget_item_id, amount");

    if (expensesError) {
      console.error("Error fetching expenses:", expensesError);
      return;
    }

    // Calculate planned amounts per budget item
    const plannedByItem: Record<string, number> = {};
    subItems?.forEach((sub) => {
      if (sub.budget_item_id) {
        plannedByItem[sub.budget_item_id] = (plannedByItem[sub.budget_item_id] || 0) + 
          (Number(sub.count) * Number(sub.unit_cost));
      }
    });

    // Calculate spent amounts per budget item
    const spentByItem: Record<string, number> = {};
    expenses?.forEach((exp) => {
      if (exp.budget_item_id) {
        spentByItem[exp.budget_item_id] = (spentByItem[exp.budget_item_id] || 0) + Number(exp.amount);
      }
    });

    const analysis: BudgetItemAnalysis[] = (budgetItems || []).map((item) => {
      const planned = plannedByItem[item.id] || 0;
      const spent = spentByItem[item.id] || 0;
      return {
        id: item.id,
        name: item.name,
        planned,
        spent,
        remaining: planned - spent,
        utilizationRate: planned > 0 ? (spent / planned) * 100 : 0,
      };
    });

    setBudgetItemsAnalysis(analysis);
  }, []);

  const fetchFinancialSummary = useCallback(async () => {
    // Fetch all budget sub-items for total budget
    const { data: subItems } = await supabase.from("budget_sub_items").select("count, unit_cost");
    const totalBudget = subItems?.reduce((sum, item) => 
      sum + (Number(item.count) * Number(item.unit_cost)), 0) || 0;

    // Fetch all expenses
    const { data: expenses } = await supabase.from("expenses").select("amount");
    const totalExpenses = expenses?.reduce((sum, exp) => sum + Number(exp.amount), 0) || 0;

    // Fetch operational costs
    const { data: opCosts } = await supabase.from("operational_costs").select("amount");
    const totalOpCosts = opCosts?.reduce((sum, cost) => sum + Number(cost.amount), 0) || 0;

    // Fetch all revenues
    const { data: revenues } = await supabase.from("revenues").select("amount");
    const totalRevenues = revenues?.reduce((sum, rev) => sum + Number(rev.amount), 0) || 0;

    const totalAllExpenses = totalExpenses + totalOpCosts;
    const netBalance = totalRevenues - totalAllExpenses;
    const budgetUtilization = totalBudget > 0 ? (totalAllExpenses / totalBudget) * 100 : 0;
    
    // Calculate months coverage (how many months the current balance can cover)
    const avgMonthlyExpense = totalAllExpenses > 0 ? totalAllExpenses / 12 : 0;
    const monthsCoverage = avgMonthlyExpense > 0 ? netBalance / avgMonthlyExpense : 0;

    setFinancialSummary({
      totalBudget,
      totalExpenses: totalAllExpenses,
      totalRevenues,
      netBalance,
      budgetUtilization: Math.round(budgetUtilization * 10) / 10,
      monthsCoverage: Math.round(monthsCoverage * 10) / 10,
    });
  }, []);

  const fetchMonthlyCosts = useCallback(async () => {
    const currentYear = new Date().getFullYear();
    
    const { data: expensesData } = await supabase
      .from("expenses")
      .select("*")
      .gte("date", `${currentYear}-01-01`)
      .lte("date", `${currentYear}-12-31`);

    const { data: operationalData } = await supabase
      .from("operational_costs")
      .select("*")
      .gte("date", `${currentYear}-01-01`)
      .lte("date", `${currentYear}-12-31`);

    const { data: revenuesData } = await supabase
      .from("revenues")
      .select("*")
      .gte("date", `${currentYear}-01-01`)
      .lte("date", `${currentYear}-12-31`);

    const { data: budgetData } = await supabase
      .from("budget_sub_items")
      .select("*");

    const totalPlanned = budgetData?.reduce((sum, item) => 
      sum + (Number(item.count) * Number(item.unit_cost)), 0) || 0;
    const monthlyPlanned = totalPlanned / 12;

    const monthlyActual: Record<number, number> = {};
    const monthlyRevenues: Record<number, number> = {};
    
    expensesData?.forEach((expense) => {
      const month = new Date(expense.date).getMonth();
      monthlyActual[month] = (monthlyActual[month] || 0) + Number(expense.amount);
    });

    operationalData?.forEach((cost) => {
      const month = new Date(cost.date).getMonth();
      monthlyActual[month] = (monthlyActual[month] || 0) + Number(cost.amount);
    });

    revenuesData?.forEach((revenue) => {
      const month = new Date(revenue.date).getMonth();
      monthlyRevenues[month] = (monthlyRevenues[month] || 0) + Number(revenue.amount);
    });

    const formattedMonthlyCosts: MonthlyCost[] = monthNames.map((month, index) => {
      const actual = monthlyActual[index] || 0;
      const revenues = monthlyRevenues[index] || 0;
      return {
        month,
        planned: Math.round(monthlyPlanned),
        actual: Math.round(actual),
        variance: Math.round(actual - monthlyPlanned),
        revenues: Math.round(revenues),
      };
    });

    setMonthlyCosts(formattedMonthlyCosts);
  }, []);

  const fetchCategoryBreakdown = useCallback(async () => {
    const { data: expensesData } = await supabase
      .from("expenses")
      .select("category, amount");

    const { data: operationalData } = await supabase
      .from("operational_costs")
      .select("cost_type, amount");

    const categoryTotals: Record<string, number> = {};

    expensesData?.forEach((expense) => {
      const category = expense.category || "أخرى";
      categoryTotals[category] = (categoryTotals[category] || 0) + Number(expense.amount);
    });

    operationalData?.forEach((cost) => {
      const category = cost.cost_type || "أخرى";
      categoryTotals[category] = (categoryTotals[category] || 0) + Number(cost.amount);
    });

    const totalAmount = Object.values(categoryTotals).reduce((sum, val) => sum + val, 0);

    const formattedBreakdown: CategoryBreakdown[] = Object.entries(categoryTotals)
      .map(([name, value]) => ({
        name,
        value: Math.round(value),
        color: categoryColors[name] || categoryColors["أخرى"],
        percentage: totalAmount > 0 ? Math.round((value / totalAmount) * 100) : 0,
      }))
      .sort((a, b) => b.value - a.value);

    setCategoryBreakdown(formattedBreakdown);
  }, []);

  const fetchRevenueBreakdown = useCallback(async () => {
    const { data: revenuesData } = await supabase
      .from("revenues")
      .select("source, amount");

    const sourceTotals: Record<string, number> = {};

    revenuesData?.forEach((revenue) => {
      const source = revenue.source || "أخرى";
      sourceTotals[source] = (sourceTotals[source] || 0) + Number(revenue.amount);
    });

    const totalAmount = Object.values(sourceTotals).reduce((sum, val) => sum + val, 0);

    const formattedBreakdown: CategoryBreakdown[] = Object.entries(sourceTotals)
      .map(([name, value]) => ({
        name,
        value: Math.round(value),
        color: categoryColors[name] || categoryColors["أخرى"],
        percentage: totalAmount > 0 ? Math.round((value / totalAmount) * 100) : 0,
      }))
      .sort((a, b) => b.value - a.value);

    setRevenueBreakdown(formattedBreakdown);
  }, []);

  const fetchOptimizationSuggestions = useCallback(async () => {
    const { data, error } = await supabase
      .from("optimization_suggestions")
      .select("*, activities(name)")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching optimization suggestions:", error);
      return;
    }

    const formattedSuggestions: OptimizationSuggestion[] = (data || []).map((suggestion) => ({
      id: suggestion.id,
      type: suggestion.suggestion_type,
      title: suggestion.title,
      description: suggestion.description,
      potentialSavings: Number(suggestion.potential_savings) || 0,
      priority: suggestion.priority || "medium",
      activity: (suggestion.activities as any)?.name || "غير محدد",
      status: suggestion.status || "pending",
    }));

    setOptimizationSuggestions(formattedSuggestions);
  }, []);

  const fetchResourceConsumption = useCallback(async () => {
    const { data, error } = await supabase
      .from("resource_consumption")
      .select("*, activities(name)")
      .order("consumption_date", { ascending: false });

    if (error) {
      console.error("Error fetching resource consumption:", error);
      return;
    }

    const formattedResources: ResourceConsumption[] = (data || []).map((resource) => ({
      id: resource.id,
      resource: resource.resource_name,
      activity: (resource.activities as any)?.name || "غير محدد",
      quantity: Number(resource.quantity),
      unit: resource.unit,
      cost: Number(resource.quantity) * Number(resource.unit_cost),
    }));

    setResourceConsumption(formattedResources);
  }, []);

  const fetchAllData = useCallback(async () => {
    setLoading(true);
    await Promise.all([
      fetchActivities(),
      fetchMonthlyCosts(),
      fetchCategoryBreakdown(),
      fetchRevenueBreakdown(),
      fetchOptimizationSuggestions(),
      fetchResourceConsumption(),
      fetchBudgetItemsAnalysis(),
      fetchFinancialSummary(),
    ]);
    setLoading(false);
  }, [
    fetchActivities, 
    fetchMonthlyCosts, 
    fetchCategoryBreakdown, 
    fetchRevenueBreakdown,
    fetchOptimizationSuggestions, 
    fetchResourceConsumption,
    fetchBudgetItemsAnalysis,
    fetchFinancialSummary,
  ]);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  // Calculate KPIs
  const kpis = useMemo(() => {
    const totalBudget = financialSummary.totalBudget;
    const totalSpent = financialSummary.totalExpenses;
    const totalRevenues = financialSummary.totalRevenues;
    const overBudgetItems = budgetItemsAnalysis.filter((a) => a.utilizationRate > 100);
    const potentialSavings = optimizationSuggestions.reduce(
      (sum, s) => sum + s.potentialSavings,
      0
    );

    return {
      totalBudget,
      totalSpent,
      totalRevenues,
      remaining: totalBudget - totalSpent,
      netBalance: financialSummary.netBalance,
      efficiency: financialSummary.budgetUtilization.toFixed(1),
      overBudgetCount: overBudgetItems.length,
      potentialSavings,
      utilizationRate: financialSummary.budgetUtilization.toFixed(1),
      suggestionsCount: optimizationSuggestions.length,
      monthsCoverage: financialSummary.monthsCoverage,
    };
  }, [financialSummary, budgetItemsAnalysis, optimizationSuggestions]);

  return {
    activities,
    monthlyCosts,
    categoryBreakdown,
    revenueBreakdown,
    optimizationSuggestions,
    resourceConsumption,
    budgetItemsAnalysis,
    financialSummary,
    kpis,
    loading,
    refetch: fetchAllData,
  };
};
