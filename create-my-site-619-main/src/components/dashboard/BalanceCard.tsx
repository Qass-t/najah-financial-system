import { useEffect, useState, useCallback } from "react";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useDateFilter } from "@/context/DateFilterContext";
import { TrendingUp, TrendingDown, Wallet } from "lucide-react";

const BalanceCard = () => {
  const [balance, setBalance] = useState(0);
  const [loading, setLoading] = useState(true);
  const { dateFrom, dateTo } = useDateFilter();

  const fetchBalance = useCallback(async () => {
    setLoading(true);
    
    const { data: settingsList } = await supabase
      .from("system_settings")
      .select("value")
      .eq("key", "opening_balance")
      .limit(1);

    const settingsData = settingsList?.[0] || null;
    
    const openingBalance = settingsData?.value && typeof settingsData.value === 'object' && 'amount' in settingsData.value
      ? Number((settingsData.value as { amount: number }).amount)
      : 0;
    
    const { data: revenues } = await supabase
      .from("revenues")
      .select("amount")
      .gte("date", dateFrom)
      .lte("date", dateTo);
    
    const { data: expenses } = await supabase
      .from("expenses")
      .select("amount")
      .gte("date", dateFrom)
      .lte("date", dateTo);
    
    const totalRevenues = (revenues || []).reduce((sum, r) => sum + Number(r.amount), 0);
    const totalExpenses = (expenses || []).reduce((sum, e) => sum + Number(e.amount), 0);
    
    setBalance(openingBalance + totalRevenues - totalExpenses);
    setLoading(false);
  }, [dateFrom, dateTo]);

  useEffect(() => {
    fetchBalance();
    
    const handleOpeningBalanceUpdate = () => fetchBalance();
    window.addEventListener('openingBalanceUpdated', handleOpeningBalanceUpdate);
    return () => window.removeEventListener('openingBalanceUpdated', handleOpeningBalanceUpdate);
  }, [fetchBalance]);

  const isPositive = balance >= 0;

  return (
    <div className="h-full rounded-2xl overflow-hidden shadow-md border-0 relative">
      {/* Background gradient */}
      <div className={`absolute inset-0 ${isPositive 
        ? 'bg-gradient-to-br from-emerald-500 via-emerald-600 to-teal-700' 
        : 'bg-gradient-to-br from-red-500 via-red-600 to-rose-700'}`} 
      />
      
      {/* Pattern overlay */}
      <div className="absolute inset-0 opacity-10"
        style={{
          backgroundImage: `radial-gradient(circle at 2px 2px, white 1px, transparent 0)`,
          backgroundSize: "24px 24px",
        }}
      />
      
      <div className="relative p-6 flex flex-col h-full text-white">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <Badge className="bg-white/20 text-white border-0 backdrop-blur-sm font-bold text-xs px-3 py-1">
            {isPositive ? "إيجابي" : "سلبي"}
          </Badge>
          <div className="flex items-center gap-2">
            <p className="font-bold text-sm text-white/90">صافي الرصيد</p>
            <div className="p-2 bg-white/15 rounded-xl backdrop-blur-sm">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
        </div>

        {/* Balance amount */}
        <div className="flex-1 flex flex-col items-center justify-center py-2">
          <div className="flex items-center gap-2 mb-1">
            {isPositive ? <TrendingUp className="w-5 h-5 text-white/70" /> : <TrendingDown className="w-5 h-5 text-white/70" />}
          </div>
          <p className="text-4xl font-extrabold tabular-nums tracking-tight">
            {loading ? "..." : balance.toLocaleString("ar-SA")}
          </p>
          <span className="text-white/70 text-sm mt-1 font-medium">ريال سعودي</span>
        </div>

        {/* Bottom decorative line */}
        <div className="mt-auto pt-4 border-t border-white/15">
          <div className="flex items-center justify-center gap-1 text-xs text-white/60">
            <span>تم التحديث تلقائياً</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BalanceCard;
