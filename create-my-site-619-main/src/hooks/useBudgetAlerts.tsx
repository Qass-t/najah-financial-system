import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface BudgetAlert {
  id: string;
  itemId: string;
  itemName: string;
  type: "warning" | "danger" | "critical";
  message: string;
  utilizationRate: number;
  planned: number;
  spent: number;
  timestamp: Date;
}

export interface AlertThresholds {
  warning: number; // e.g., 70%
  danger: number; // e.g., 90%
  critical: number; // e.g., 100%
}

const DEFAULT_THRESHOLDS: AlertThresholds = {
  warning: 70,
  danger: 90,
  critical: 100,
};

export const useBudgetAlerts = () => {
  const [alerts, setAlerts] = useState<BudgetAlert[]>([]);
  const [thresholds, setThresholds] = useState<AlertThresholds>(DEFAULT_THRESHOLDS);
  const [loading, setLoading] = useState(true);
  const [dismissedAlerts, setDismissedAlerts] = useState<string[]>([]);

  // Load thresholds from localStorage or system settings
  const loadThresholds = useCallback(async () => {
    // First try localStorage
    const storedThresholds = localStorage.getItem("budgetAlertThresholds");
    if (storedThresholds) {
      try {
        setThresholds(JSON.parse(storedThresholds));
      } catch (e) {
        console.error("Error parsing stored thresholds:", e);
      }
    }

    // Also try to load from system settings
    const { data: settingsList } = await supabase
      .from("system_settings")
      .select("value")
      .eq("key", "budget_alert_thresholds")
      .limit(1);

    const data = settingsList?.[0] || null;

    if (data?.value && typeof data.value === 'object' && data.value !== null) {
      const dbThresholds = data.value as unknown as AlertThresholds;
      if (dbThresholds.warning && dbThresholds.danger && dbThresholds.critical) {
        setThresholds(dbThresholds);
        localStorage.setItem("budgetAlertThresholds", JSON.stringify(dbThresholds));
      }
    }
  }, []);

  // Load dismissed alerts from localStorage
  const loadDismissedAlerts = useCallback(() => {
    const stored = localStorage.getItem("dismissedBudgetAlerts");
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        // Clean old dismissed alerts (older than 24 hours)
        const now = Date.now();
        const filtered = parsed.filter((item: { id: string; timestamp: number }) => 
          now - item.timestamp < 24 * 60 * 60 * 1000
        );
        setDismissedAlerts(filtered.map((item: { id: string }) => item.id));
      } catch (e) {
        console.error("Error parsing dismissed alerts:", e);
      }
    }
  }, []);

  // Check budget items for alerts
  const checkBudgetAlerts = useCallback(async () => {
    setLoading(true);

    // Fetch budget items
    const { data: budgetItems, error: itemsError } = await supabase
      .from("budget_items")
      .select("id, name");

    if (itemsError) {
      console.error("Error fetching budget items:", itemsError);
      setLoading(false);
      return;
    }

    // Fetch sub-items for planned amounts
    const { data: subItems, error: subItemsError } = await supabase
      .from("budget_sub_items")
      .select("budget_item_id, count, unit_cost");

    if (subItemsError) {
      console.error("Error fetching sub items:", subItemsError);
      setLoading(false);
      return;
    }

    // Fetch expenses for spent amounts
    const { data: expenses, error: expensesError } = await supabase
      .from("expenses")
      .select("budget_item_id, amount");

    if (expensesError) {
      console.error("Error fetching expenses:", expensesError);
      setLoading(false);
      return;
    }

    // Calculate planned per item
    const plannedByItem: Record<string, number> = {};
    subItems?.forEach((sub) => {
      if (sub.budget_item_id) {
        plannedByItem[sub.budget_item_id] = (plannedByItem[sub.budget_item_id] || 0) + 
          (Number(sub.count) * Number(sub.unit_cost));
      }
    });

    // Calculate spent per item
    const spentByItem: Record<string, number> = {};
    expenses?.forEach((exp) => {
      if (exp.budget_item_id) {
        spentByItem[exp.budget_item_id] = (spentByItem[exp.budget_item_id] || 0) + Number(exp.amount);
      }
    });

    // Generate alerts
    const newAlerts: BudgetAlert[] = [];

    budgetItems?.forEach((item) => {
      const planned = plannedByItem[item.id] || 0;
      const spent = spentByItem[item.id] || 0;
      
      if (planned <= 0) return; // Skip items with no budget

      const utilizationRate = (spent / planned) * 100;

      let alertType: "warning" | "danger" | "critical" | null = null;
      let message = "";

      if (utilizationRate >= thresholds.critical) {
        alertType = "critical";
        message = `تجاوز البند "${item.name}" الميزانية المخصصة بنسبة ${(utilizationRate - 100).toFixed(1)}%`;
      } else if (utilizationRate >= thresholds.danger) {
        alertType = "danger";
        message = `البند "${item.name}" وصل إلى ${utilizationRate.toFixed(1)}% من الميزانية - يحتاج مراجعة عاجلة`;
      } else if (utilizationRate >= thresholds.warning) {
        alertType = "warning";
        message = `تنبيه: البند "${item.name}" وصل إلى ${utilizationRate.toFixed(1)}% من الميزانية`;
      }

      if (alertType) {
        newAlerts.push({
          id: `${item.id}-${alertType}`,
          itemId: item.id,
          itemName: item.name,
          type: alertType,
          message,
          utilizationRate,
          planned,
          spent,
          timestamp: new Date(),
        });
      }
    });

    // Sort by severity (critical first, then danger, then warning)
    const severityOrder = { critical: 0, danger: 1, warning: 2 };
    newAlerts.sort((a, b) => severityOrder[a.type] - severityOrder[b.type]);

    setAlerts(newAlerts);
    setLoading(false);
  }, [thresholds]);

  // Save thresholds
  const saveThresholds = useCallback(async (newThresholds: AlertThresholds) => {
    setThresholds(newThresholds);
    localStorage.setItem("budgetAlertThresholds", JSON.stringify(newThresholds));

    // Also save to database
    await supabase
      .from("system_settings")
      .upsert({
        key: "budget_alert_thresholds",
        value: newThresholds as unknown as Record<string, number>,
        description: "Budget alert thresholds configuration",
      }, { onConflict: "key" });

    // Recheck alerts with new thresholds
    await checkBudgetAlerts();
  }, [checkBudgetAlerts]);

  // Dismiss an alert
  const dismissAlert = useCallback((alertId: string) => {
    const newDismissed = [...dismissedAlerts, alertId];
    setDismissedAlerts(newDismissed);
    
    const storedData = newDismissed.map(id => ({ id, timestamp: Date.now() }));
    localStorage.setItem("dismissedBudgetAlerts", JSON.stringify(storedData));
  }, [dismissedAlerts]);

  // Clear all dismissed alerts
  const clearDismissed = useCallback(() => {
    setDismissedAlerts([]);
    localStorage.removeItem("dismissedBudgetAlerts");
  }, []);

  // Filter out dismissed alerts
  const activeAlerts = useMemo(() => {
    return alerts.filter(alert => !dismissedAlerts.includes(alert.id));
  }, [alerts, dismissedAlerts]);

  // Summary stats
  const alertStats = useMemo(() => ({
    total: alerts.length,
    active: activeAlerts.length,
    critical: activeAlerts.filter(a => a.type === "critical").length,
    danger: activeAlerts.filter(a => a.type === "danger").length,
    warning: activeAlerts.filter(a => a.type === "warning").length,
  }), [alerts, activeAlerts]);

  useEffect(() => {
    loadThresholds();
    loadDismissedAlerts();
  }, [loadThresholds, loadDismissedAlerts]);

  useEffect(() => {
    if (thresholds) {
      checkBudgetAlerts();
    }
  }, [thresholds, checkBudgetAlerts]);

  // Auto-toast notifications for critical/danger alerts
  const hasShownToast = useRef(false);
  useEffect(() => {
    if (loading || hasShownToast.current || activeAlerts.length === 0) return;
    hasShownToast.current = true;

    const criticalCount = activeAlerts.filter(a => a.type === "critical").length;
    const dangerCount = activeAlerts.filter(a => a.type === "danger").length;
    const warningCount = activeAlerts.filter(a => a.type === "warning").length;

    if (criticalCount > 0) {
      toast.error(`🚨 ${criticalCount} تنبيه حرج - تجاوز في الميزانية!`, {
        duration: 8000,
        description: activeAlerts.find(a => a.type === "critical")?.message,
      });
    } else if (dangerCount > 0) {
      toast.warning(`⚠️ ${dangerCount} تنبيه خطر في الميزانية`, {
        duration: 6000,
        description: activeAlerts.find(a => a.type === "danger")?.message,
      });
    } else if (warningCount > 0) {
      toast.info(`📋 ${warningCount} تنبيه تحذيري في الميزانية`, {
        duration: 5000,
      });
    }
  }, [loading, activeAlerts]);

  return {
    alerts: activeAlerts,
    allAlerts: alerts,
    alertStats,
    thresholds,
    loading,
    saveThresholds,
    dismissAlert,
    clearDismissed,
    refresh: checkBudgetAlerts,
  };
};
