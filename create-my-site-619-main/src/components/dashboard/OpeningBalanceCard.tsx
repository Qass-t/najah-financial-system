import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Building2, ExternalLink, Check, X, Landmark, ArrowDownRight, ArrowUpRight } from "lucide-react";
import { useDateFilter } from "@/context/DateFilterContext";

const OpeningBalanceCard = () => {
  const [openingBalance, setOpeningBalance] = useState<number>(0);
  const [totalRevenues, setTotalRevenues] = useState<number>(0);
  const [allocated, setAllocated] = useState<number>(0);
  const [remaining, setRemaining] = useState<number>(0);
  const [isEditing, setIsEditing] = useState(false);
  const [tempValue, setTempValue] = useState<string>("0");
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const { dateFrom, dateTo } = useDateFilter();

  useEffect(() => {
    fetchData();
  }, [dateFrom, dateTo]);

  const fetchData = async () => {
    setLoading(true);
    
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
    setTempValue(balance.toString());

    // Fetch total revenues
    const { data: revenuesData } = await supabase
      .from("revenues")
      .select("amount")
      .gte("date", dateFrom)
      .lte("date", dateTo);
    
    const totalRev = (revenuesData || []).reduce((sum, r) => sum + Number(r.amount), 0);
    setTotalRevenues(totalRev);

    const { data: expenses } = await supabase
      .from("expenses")
      .select("amount")
      .gte("date", dateFrom)
      .lte("date", dateTo);

    const totalExpenses = (expenses || []).reduce((sum, e) => sum + Number(e.amount), 0);
    setAllocated(totalExpenses);
    
    // Logic: Total Resources = Initial + Revenues
    // Expenses only affect the "Remaining" balance, not the "Total Budget"
    setRemaining((balance + totalRev) - totalExpenses);
    
    setLoading(false);
  };

  const handleSave = async () => {
    const newBalance = parseFloat(tempValue) || 0;
    
    const { data: existingList } = await supabase
      .from("system_settings")
      .select("id")
      .eq("key", "opening_balance")
      .limit(1);

    const existing = existingList?.[0] || null;

    let error;
    if (existing) {
      ({ error } = await supabase
        .from("system_settings")
        .update({ value: { amount: newBalance } })
        .eq("key", "opening_balance"));
    } else {
      ({ error } = await supabase
        .from("system_settings")
        .insert({
          key: "opening_balance",
          value: { amount: newBalance },
          description: "المبلغ الافتتاحي للميزانية"
        }));
    }

    if (error) {
      toast({ title: "خطأ", description: "فشل في حفظ المبلغ الافتتاحي", variant: "destructive" });
    } else {
      setOpeningBalance(newBalance);
      setRemaining(newBalance - allocated);
      setIsEditing(false);
      toast({ title: "تم الحفظ", description: "تم حفظ المبلغ الافتتاحي بنجاح" });
      window.dispatchEvent(new Event('openingBalanceUpdated'));
    }
  };

  const handleCancel = () => {
    setTempValue(openingBalance.toString());
    setIsEditing(false);
  };

  const formatNumber = (num: number) => {
    return num.toLocaleString("ar-SA", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  return (
    <Card className="overflow-hidden border-0 shadow-md rounded-2xl bg-card">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-border/30">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-primary/10 rounded-xl">
            <Landmark className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-foreground">الحساب البنكي</h3>
            <p className="text-xs text-muted-foreground">الرصيد الافتتاحي والمصروفات</p>
          </div>
        </div>
        <div>
          {isEditing ? (
            <div className="flex items-center gap-2">
              <Button size="icon" variant="outline" onClick={handleCancel}
                className="border-destructive/30 text-destructive hover:bg-destructive/10 rounded-xl h-9 w-9">
                <X className="h-4 w-4" />
              </Button>
              <Button size="icon" onClick={handleSave}
                className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-md rounded-xl h-9 w-9">
                <Check className="h-4 w-4" />
              </Button>
              <Input
                type="number"
                value={tempValue}
                onChange={(e) => setTempValue(e.target.value)}
                className="w-44 text-center bg-background border-primary/30 focus:border-primary shadow-sm rounded-xl"
                dir="ltr"
                autoFocus
              />
            </div>
          ) : (
            <Button onClick={() => setIsEditing(true)}
              className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-md hover:shadow-lg transition-all rounded-xl">
              تحديث الرصيد
              <ExternalLink className="h-4 w-4 mr-2" />
            </Button>
          )}
        </div>
      </div>

      {/* Stats Grid */}
      <CardContent className="p-0">
        <div className="grid grid-cols-3 divide-x divide-border/30 divide-x-reverse">
          {/* الرصيد الكلي */}
          <div className="p-6 text-center group hover:bg-muted/20 transition-colors">
            <div className="flex items-center justify-center gap-2 mb-3">
              <div className="p-1.5 bg-primary/10 rounded-lg">
                <Building2 className="h-3.5 w-3.5 text-primary" />
              </div>
              <p className="text-xs font-semibold text-muted-foreground">إجمالي ميزانية الجمعية</p>
            </div>
            <p className="text-2xl font-extrabold text-primary tabular-nums">
              {loading ? "..." : formatNumber(openingBalance + totalRevenues)}
            </p>
            <span className="text-[11px] text-muted-foreground/70 mt-1 block">ر.س (رصيد + إيرادات)</span>
          </div>
          
          {/* المخصص */}
          <div className="p-6 text-center group hover:bg-muted/20 transition-colors">
            <div className="flex items-center justify-center gap-2 mb-3">
              <div className="p-1.5 bg-amber-100 rounded-lg">
                <ArrowUpRight className="h-3.5 w-3.5 text-amber-600" />
              </div>
              <p className="text-xs font-semibold text-muted-foreground">المخصص</p>
            </div>
            <p className="text-2xl font-extrabold text-amber-600 tabular-nums">
              {loading ? "..." : formatNumber(allocated)}
            </p>
            <span className="text-[11px] text-muted-foreground/70 mt-1 block">ر.س</span>
          </div>
          
          {/* المتبقي */}
          <div className="p-6 text-center group hover:bg-muted/20 transition-colors">
            <div className="flex items-center justify-center gap-2 mb-3">
              <div className={`p-1.5 rounded-lg ${remaining >= 0 ? 'bg-emerald-100' : 'bg-red-100'}`}>
                <ArrowDownRight className={`h-3.5 w-3.5 ${remaining >= 0 ? 'text-emerald-600' : 'text-red-600'}`} />
              </div>
              <p className="text-xs font-semibold text-muted-foreground">المتبقي</p>
            </div>
            <p className={`text-2xl font-extrabold tabular-nums ${remaining >= 0 ? 'text-primary' : 'text-destructive'}`}>
              {loading ? "..." : formatNumber(remaining)}
            </p>
            <span className="text-[11px] text-muted-foreground/70 mt-1 block">ر.س</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default OpeningBalanceCard;
