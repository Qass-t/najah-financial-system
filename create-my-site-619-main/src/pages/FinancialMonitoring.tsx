import { useState, useMemo } from "react";
import GlobalDateFilter from "@/components/dashboard/GlobalDateFilter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Target,
  Clock,
  CheckCircle2,
  XCircle,
  BarChart3,
  PieChart,
  Wallet,
  Loader2,
  Calendar,
  Filter,
  X,
  Zap,
  Shield,
  Activity,
  ChevronRight,
} from "lucide-react";
import { useBudgetsStore } from "@/context/BudgetsContext";
import { usePermissions } from "@/hooks/usePermissions";
import type { SubItem } from "@/hooks/useBudgets";
import { useExpenses } from "@/hooks/useExpenses";
import { useRevenues } from "@/hooks/useRevenues";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Cell, PieChart as RechartsPieChart, Pie } from "recharts";

type CoverageStatus = "green" | "yellow" | "red";

interface BudgetItemAnalysis {
  id: string;
  name: string;
  budgeted: number;
  spent: number;
  remaining: number;
  percentage: number;
  coverageMonths: number;
  coverageStatus: CoverageStatus;
  monthlyBurnRate: number;
  isOverBudget: boolean;
  subItems?: BudgetItemAnalysis[];
  level: number;
}

const FinancialMonitoring = () => {
  const { budgets, loading: budgetsLoading } = useBudgetsStore();
  const { expenses, loading: expensesLoading } = useExpenses();
  const { revenues, loading: revenuesLoading } = useRevenues();
  const { canEdit } = usePermissions();
  const [selectedBudgetId, setSelectedBudgetId] = useState<string>("");
  const [activeView, setActiveView] = useState<"sufficiency" | "risk" | null>(null);

  // Set initial selected budget when budgets load
  useMemo(() => {
    if (budgets.length > 0 && !selectedBudgetId) {
      setSelectedBudgetId(budgets[0].id);
    }
  }, [budgets, selectedBudgetId]);

  // Date filter state
  const [dateFrom, setDateFrom] = useState<string>("");
  const [dateTo, setDateTo] = useState<string>("");
  const [bankBalance, setBankBalance] = useState<number>(0);

  const selectedBudget = budgets.find((b) => b.id === selectedBudgetId);

  const loading = budgetsLoading || expensesLoading || revenuesLoading;

  // Filter expenses and revenues by date
  const filteredExpenses = useMemo(() => {
    return expenses.filter((e) => {
      if (dateFrom && e.date < dateFrom) return false;
      if (dateTo && e.date > dateTo) return false;
      return true;
    });
  }, [expenses, dateFrom, dateTo]);

  const filteredRevenues = useMemo(() => {
    return revenues.filter((r) => {
      if (dateFrom && r.date < dateFrom) return false;
      if (dateTo && r.date > dateTo) return false;
      return true;
    });
  }, [revenues, dateFrom, dateTo]);

  // Calculate totals from filtered data
  const totalRevenues = filteredRevenues.reduce((sum, r) => sum + r.amount, 0);
  const totalExpenses = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);
  const netBalance = totalRevenues - totalExpenses;

  const clearDateFilter = () => {
    setDateFrom("");
    setDateTo("");
  };

  // Calculate sub-item total recursively
  const calculateSubItemTotal = (subItem: SubItem): number => {
    const ownTotal = subItem.count * subItem.unitCost;
    const childrenTotal = (subItem.subItems || []).reduce(
      (sum, child) => sum + calculateSubItemTotal(child),
      0
    );
    return ownTotal + childrenTotal;
  };

  const analyzeSubItem = (sub: SubItem, level: number, parentExpenses: any[]): BudgetItemAnalysis => {
    const budgeted = calculateSubItemTotal(sub);
    // Find expenses that specifically belong to this sub-item if possible, 
    // but usually expenses are logged against the main item. 
    // In this system, we'll attribute a proportion of spent to sub-items based on count*unitCost if needed, 
    // but if expenses have subItemId, we use that.
    const subExpenses = parentExpenses.filter(e => e.subItemId === sub.id);
    const spent = subExpenses.reduce((sum, e) => sum + e.amount, 0);
    const remaining = budgeted - spent;
    const percentage = budgeted > 0 ? (spent / budgeted) * 100 : 0;
    
    return {
      id: sub.id,
      name: sub.name,
      budgeted,
      spent,
      remaining: Math.max(0, remaining),
      percentage,
      coverageMonths: 0, // Simplified for sub-items
      coverageStatus: "green",
      monthlyBurnRate: 0,
      isOverBudget: spent > budgeted,
      level,
      subItems: (sub.subItems || []).map(s => analyzeSubItem(s, level + 1, parentExpenses))
    };
  };

  // Analyze budget items
  const budgetAnalysis: BudgetItemAnalysis[] = useMemo(() => {
    if (!selectedBudget) return [];

    return selectedBudget.items.map((item) => {
      const itemExpenses = filteredExpenses.filter((e) => e.budgetItemId === item.id);
      const budgeted = item.subItems.reduce((sum, sub) => sum + calculateSubItemTotal(sub), 0);
      const spent = itemExpenses.reduce((sum, e) => sum + e.amount, 0);
      const remaining = budgeted - spent;
      const percentage = budgeted > 0 ? (spent / budgeted) * 100 : 0;

      // Calculate monthly burn rate
      const monthsWithExpenses = new Set(itemExpenses.map((e) => e.date.substring(0, 7))).size;
      const monthlyBurnRate = monthsWithExpenses > 0 ? spent / monthsWithExpenses : 0;

      const coverageMonths = monthlyBurnRate > 0 ? remaining / monthlyBurnRate : remaining > 0 ? 12 : 0;

      let coverageStatus: CoverageStatus;
      if (coverageMonths >= 12) coverageStatus = "green";
      else if (coverageMonths >= 7) coverageStatus = "yellow";
      else coverageStatus = "red";

      return {
        id: item.id,
        name: item.name,
        budgeted,
        spent,
        remaining: Math.max(0, remaining),
        percentage,
        coverageMonths,
        coverageStatus,
        monthlyBurnRate,
        isOverBudget: spent > budgeted,
        level: 0,
        subItems: item.subItems.map(sub => analyzeSubItem(sub, 1, itemExpenses))
      };
    });
  }, [selectedBudget, filteredExpenses]);

  // Flatten the hierarchy for the coverage table to show running total coverage
  const flattenedAnalysis: BudgetItemAnalysis[] = useMemo(() => {
    const flattened: BudgetItemAnalysis[] = [];
    const traverse = (items: BudgetItemAnalysis[]) => {
      items.forEach(item => {
        flattened.push(item);
        if (item.subItems) traverse(item.subItems);
      });
    };
    traverse(budgetAnalysis);
    return flattened;
  }, [budgetAnalysis]);

  // Financial Monitoring Calculations
  const { totalRemainingBudgets, surplus, isSufficient, monthsOfCoverage, averageMonthlyExpenses } = useMemo(() => {
    const remaining = budgetAnalysis.reduce((sum, item) => sum + item.remaining, 0);
    const totalRemaining = remaining;
    const currentSurplus = bankBalance - totalRemaining;
    const sufficient = currentSurplus >= 0;

    // Calculate overall average monthly expenses from filtered expenses
    const monthsWithExpenses = new Set(filteredExpenses.map((e) => e.date.substring(0, 7))).size;
    const avgMonthly = monthsWithExpenses > 0 ? totalExpenses / monthsWithExpenses : totalExpenses;
    
    const coverage = avgMonthly > 0 && currentSurplus > 0 ? currentSurplus / avgMonthly : 0;

    return {
      totalRemainingBudgets: totalRemaining,
      surplus: currentSurplus,
      isSufficient: sufficient,
      monthsOfCoverage: coverage,
      averageMonthlyExpenses: avgMonthly,
    };
  }, [budgetAnalysis, bankBalance, filteredExpenses, totalExpenses]);

  const getRiskStatus = (months: number) => {
    if (months >= 12) return { label: "آمن", color: "text-green-600", bg: "bg-green-500/10", icon: <CheckCircle2 className="w-8 h-8 text-green-500" /> };
    if (months >= 7) return { label: "متوسط", color: "text-orange-600", bg: "bg-orange-500/10", icon: <AlertTriangle className="w-8 h-8 text-orange-500" /> };
    return { label: "خطر", color: "text-red-600", bg: "bg-red-500/10", icon: <AlertTriangle className="w-8 h-8 text-red-500" /> };
  };

  const riskLevelIcon = (label: string) => {
    if (label === "آمن") return <Shield className="w-10 h-10 text-green-600" />;
    if (label === "متوسط") return <Activity className="w-10 h-10 text-orange-600" />;
    return <AlertTriangle className="w-10 h-10 text-red-600" />;
  };

  const riskStatus = getRiskStatus(monthsOfCoverage);

  // Calculate alerts
  const overBudgetItems = budgetAnalysis.filter((item) => item.isOverBudget);
  const criticalItems = budgetAnalysis.filter((item) => item.coverageStatus === "red" && !item.isOverBudget);
  const warningItems = budgetAnalysis.filter((item) => item.coverageStatus === "yellow");

  // Chart data
  const barChartData = budgetAnalysis.map((item) => ({
    name: item.name.length > 15 ? item.name.substring(0, 15) + "..." : item.name,
    budgeted: item.budgeted,
    spent: item.spent,
  }));

  const pieChartData = [
    { name: "الإيرادات", value: totalRevenues, color: "hsl(var(--chart-1))" },
    { name: "المصروفات", value: totalExpenses, color: "hsl(var(--chart-2))" },
  ];

  const selfSufficiency = totalExpenses > 0 ? (totalRevenues / totalExpenses) * 100 : 0;
  
  const { riskLevel, criticalCount } = useMemo(() => {
    const critCount = budgetAnalysis.filter((i) => i.coverageStatus === "red" || i.isOverBudget).length;
    let level;
    if (critCount > 2) {
      level = { text: "مرتفع", color: "text-red-600", bg: "bg-red-500/10", iconColor: "text-red-500" };
    } else if (critCount > 0) {
      level = { text: "متوسط", color: "text-amber-600", bg: "bg-amber-500/10", iconColor: "text-amber-500" };
    } else {
      level = { text: "منخفض", color: "text-green-600", bg: "bg-green-500/10", iconColor: "text-green-500" };
    }
    return { riskLevel: level, criticalCount: critCount };
  }, [budgetAnalysis]);

  const chartConfig = {
    budgeted: { label: "المخصص", color: "hsl(var(--chart-1))" },
    spent: { label: "المصروف", color: "hsl(var(--chart-2))" },
  };

  const getCoverageStatusColor = (status: CoverageStatus) => {
    switch (status) {
      case "green":
        return "bg-green-500";
      case "yellow":
        return "bg-yellow-500";
      case "red":
        return "bg-red-500";
    }
  };

  const getCoverageStatusText = (status: CoverageStatus) => {
    switch (status) {
      case "green":
        return "آمن";
      case "yellow":
        return "تحذير";
      case "red":
        return "خطر";
    }
  };

  const getCoverageStatusBadge = (status: CoverageStatus) => {
    switch (status) {
      case "green":
        return <Badge className="bg-green-500 hover:bg-green-600">آمن - يغطي سنة أو أكثر</Badge>;
      case "yellow":
        return <Badge className="bg-yellow-500 hover:bg-yellow-600 text-black">تحذير - يغطي ~9 أشهر</Badge>;
      case "red":
        return <Badge className="bg-red-500 hover:bg-red-600">خطر - يغطي أقل من 7 أشهر</Badge>;
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-12 h-12 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <main className="flex-1 p-4 md:p-6 overflow-auto" dir="rtl">
      <div className="max-w-7xl mx-auto space-y-6 text-right">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b pb-4">
          <div className="flex items-center gap-4">
            {activeView && (
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setActiveView(null)}
                className="hover:bg-muted gap-2 px-3 font-bold"
              >
                <ChevronRight className="w-5 h-5" />
                <span>عودة</span>
              </Button>
            )}
            <div>
              <h1 className="text-3xl font-bold text-foreground">
                {activeView === "sufficiency" ? "الاكتفاء الذاتي" : activeView === "risk" ? "مؤشر الخطر" : "المراقبة المالية"}
              </h1>
              <p className="text-muted-foreground mt-1 text-sm">
                {activeView === "sufficiency" ? "تحليل رصيد البنك مقابل التزامات البرامج" : activeView === "risk" ? "تحليل مخاطر السيولة بناءً على الصرف الشهري" : "اختر القسم المطلوب لمتابعة الحالة المالية"}
              </p>
            </div>
          </div>
          
          {budgets.length > 0 && (
            <div className="flex items-center gap-2 bg-muted/50 p-2 rounded-lg border">
              <Label htmlFor="budgetSelect" className="text-sm font-bold">الموازنة:</Label>
              <select
                id="budgetSelect"
                value={selectedBudgetId}
                onChange={(e) => setSelectedBudgetId(e.target.value)}
                className="px-3 py-1 border-none bg-transparent text-foreground font-bold text-sm focus:outline-none"
              >
                {budgets.map((budget) => (
                  <option key={budget.id} value={budget.id}>
                    {budget.name} ({budget.year})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {!activeView ? (
          /* Selection Screen: Two Large Icons */
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 py-12">
            <Card 
              className="group cursor-pointer hover:shadow-2xl transition-all duration-300 border-2 hover:border-primary/50 bg-card"
              onClick={() => setActiveView("sufficiency")}
            >
              <CardContent className="p-12 flex flex-col items-center justify-center text-center space-y-6">
                <div className="w-32 h-32 rounded-3xl bg-primary/10 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                  <CheckCircle2 className="w-16 h-16 text-primary" />
                </div>
                <div>
                  <h2 className="text-3xl font-black text-foreground mb-2">الاكتفاء الذاتي</h2>
                  <p className="text-muted-foreground">تحليل تغطية الرصيد البنكي للبرامج والبنود</p>
                </div>
                <Button className="w-full text-lg py-6 font-bold">عرض الصفحة</Button>
              </CardContent>
            </Card>

            <Card 
              className="group cursor-pointer hover:shadow-2xl transition-all duration-300 border-2 hover:border-red-500/50 bg-card"
              onClick={() => setActiveView("risk")}
            >
              <CardContent className="p-12 flex flex-col items-center justify-center text-center space-y-6">
                <div className="w-32 h-32 rounded-3xl bg-red-500/10 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                  <AlertTriangle className="w-16 h-16 text-red-500" />
                </div>
                <div>
                  <h2 className="text-3xl font-black text-foreground mb-2">مؤشر الخطر</h2>
                  <p className="text-muted-foreground">حساب عدد أشهر التغطية بناءً على الصرف الفعلي</p>
                </div>
                <Button variant="destructive" className="w-full text-lg py-6 font-bold">عرض الصفحة</Button>
              </CardContent>
            </Card>
          </div>
        ) : activeView === "sufficiency" ? (
          /* Sufficiency View */
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <Card className={`lg:col-span-8 border-r-8 shadow-md ${isSufficient ? 'border-r-green-500 bg-green-50/20' : 'border-r-red-500 bg-red-50/20'}`}>
                <CardContent className="p-6">
                  <div className="flex flex-col md:flex-row justify-between items-center gap-6">
                    <div className="flex items-center gap-4">
                      <div className={`w-16 h-16 rounded-full flex items-center justify-center ${isSufficient ? 'bg-green-100' : 'bg-red-100'}`}>
                        {isSufficient ? <CheckCircle2 className="w-10 h-10 text-green-600" /> : <AlertTriangle className="w-10 h-10 text-red-600" />}
                      </div>
                      <div>
                        <h2 className="text-2xl font-bold text-foreground">حالة الاكتفاء</h2>
                        <Badge variant={isSufficient ? "default" : "destructive"} className={`text-sm py-1 px-3 ${isSufficient ? 'bg-green-600' : ''}`}>
                          {isSufficient ? "يوجد اكتفاء مالي" : "يوجد عجز مالي"}
                        </Badge>
                      </div>
                    </div>
                    <div className="flex gap-8 border-r pr-8 h-full items-center">
                      <div className="text-center">
                        <p className="text-sm text-muted-foreground mb-1">الالتزامات</p>
                        <p className="text-xl font-bold">{totalRemainingBudgets.toLocaleString()} ر.س</p>
                      </div>
                      <div className="text-center">
                        <p className="text-sm text-muted-foreground mb-1">{surplus >= 0 ? "الفائض" : "العجز"}</p>
                        <p className={`text-2xl font-black ${surplus >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {Math.abs(surplus).toLocaleString()} ر.س
                        </p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="lg:col-span-4 border-primary/20 shadow-md bg-primary/5 flex flex-col justify-center">
                <CardContent className="p-6">
                  <div className="space-y-3 text-right">
                    <div className="flex items-center gap-2 mb-2 justify-start">
                      <Wallet className="w-5 h-5 text-primary" />
                      <Label htmlFor="bankBalance" className="text-lg font-bold">إدخال الرصيد البنكي</Label>
                    </div>
                    <div className="relative">
                      <Input
                        id="bankBalance"
                        type="number"
                        placeholder="0.00"
                        value={bankBalance || ""}
                        onChange={(e) => setBankBalance(Number(e.target.value))}
                        className="text-3xl font-black py-8 pl-12 text-right h-16 border-primary bg-white shadow-inner"
                      />
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-lg text-muted-foreground">ر.س</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card className="bg-card border-border shadow-md">
              <CardHeader className="bg-muted/30 border-b">
                <CardTitle className="text-xl flex items-center gap-2">
                  <BarChart3 className="w-6 h-6 text-primary" />
                  جدول البرامج والبنود التفصلية
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <Table dir="rtl">
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead className="text-right py-4 font-bold text-foreground">اسم البرنامج / البند</TableHead>
                      <TableHead className="text-right py-4 font-bold text-foreground">المبلغ المالي للبرنامج</TableHead>
                      <TableHead className="text-right py-4 font-bold text-foreground">المبلغ المتبقي</TableHead>
                      <TableHead className="text-right py-4 font-bold text-foreground w-40">حالة التغطية</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {flattenedAnalysis.map((item, index) => {
                      const currentTotalRemainingNeeded = flattenedAnalysis.slice(0, index + 1).reduce((s, i) => s + i.remaining, 0);
                      const isItemCovered = bankBalance >= currentTotalRemainingNeeded;
                      return (
                        <TableRow key={item.id} className={`${item.level === 0 ? "bg-muted/20 font-bold border-t-2" : "hover:bg-muted/10"}`}>
                          <TableCell className="text-right py-4">
                            <div className="flex items-center justify-start gap-2">
                              {item.level > 0 && Array.from({ length: item.level }).map((_, i) => (
                                <div key={i} className="w-6 h-6 border-l-2 border-muted-foreground/30 ml-1" />
                              ))}
                              {item.level > 0 && <span className="text-muted-foreground opacity-50 ml-1">└─</span>}
                              <span className={item.level === 0 ? "text-lg text-primary" : "text-sm text-foreground"}>{item.name}</span>
                            </div>
                          </TableCell>
                          <TableCell className="py-4">{item.budgeted.toLocaleString()} ر.س</TableCell>
                          <TableCell className="py-4">{item.remaining.toLocaleString()} ر.س</TableCell>
                          <TableCell className="py-4 text-right">
                            <div className={`flex items-center gap-2 font-bold ${isItemCovered ? 'text-green-600' : 'text-red-600'}`}>
                              {isItemCovered ? <CheckCircle2 className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
                              <span>{isItemCovered ? "مغطى" : "غير مغطى"}</span>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                    
                    {/* Final Surplus Row */}
                    <TableRow className="bg-primary/5 font-black border-t-4 border-primary">
                      <TableCell className="py-6 text-xl text-primary">إجمالي الفائض المتبقي:</TableCell>
                      <TableCell className="py-6"></TableCell>
                      <TableCell className="py-6"></TableCell>
                      <TableCell className="py-4 text-right">
                        <div className={`text-2xl flex items-center justify-end gap-2 ${surplus >= 0 ? "text-green-600" : "text-red-600"}`}>
                          <span>{surplus.toLocaleString()}</span>
                          <span className="text-sm font-normal">ر.س</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        ) : (
          /* Risk Indicator View */
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <Card className={`border-r-8 shadow-lg ${riskStatus.color} ${riskStatus.bg.replace('10', '5')} border-r-${riskStatus.color.includes('red') ? 'red' : riskStatus.color.includes('orange') ? 'orange' : 'green'}-500`}>
              <CardHeader className="border-b bg-white/50">
                <CardTitle className="text-2xl flex items-center gap-3">
                  {riskLevelIcon(riskStatus.label)}
                  <span>مؤشر الخطر (تحليل الفائض)</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-12">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-12 items-center">
                  <div className="space-y-6">
                    <div className="bg-white/80 p-6 rounded-xl shadow-sm border border-muted-foreground/10 text-right">
                      <p className="text-sm text-muted-foreground mb-2">متوسط الصرف الشهري (التشغيلي)</p>
                      <p className="text-4xl font-black text-foreground">
                        {averageMonthlyExpenses.toLocaleString(undefined, {maximumFractionDigits: 0})} 
                        <span className="text-sm font-normal mr-2">ر.س / شهرياً</span>
                      </p>
                    </div>
                    <div className="bg-white/80 p-6 rounded-xl shadow-sm border border-muted-foreground/10 text-right">
                      <p className="text-sm text-muted-foreground mb-2">الفائض القابل للاستخدام</p>
                      <p className={`text-3xl font-bold ${surplus >= 0 ? "text-green-600" : "text-red-600"}`}>
                        {surplus.toLocaleString()} ر.س
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col items-center justify-center text-center space-y-6 py-8 border-x px-12">
                    <p className="text-xl font-bold text-muted-foreground uppercase tracking-widest">عدد أشهر التغطية المتوقعة</p>
                    <div className={`text-8xl font-black tracking-tighter ${riskStatus.color.replace('text-', 'text-opacity-100 text-')}`}>
                      {monthsOfCoverage.toFixed(1)}
                    </div>
                    <Badge className={`text-2xl py-3 px-10 rounded-full font-black shadow-xl ${riskStatus.bg.replace('10', '')} ${riskStatus.color} border-4 border-current`}>
                      {riskStatus.label}
                    </Badge>
                  </div>

                  <div className="space-y-8">
                    <h4 className="font-black text-xl mb-4 text-center md:text-right">دليل حالة الخطر:</h4>
                    <div className="space-y-3">
                      <div className={`flex items-center gap-4 p-4 rounded-xl border-2 transition-all ${monthsOfCoverage >= 12 ? 'border-green-500 bg-green-100 scale-105 shadow-md' : 'border-transparent opacity-40'}`}>
                        <div className="w-5 h-5 rounded-full bg-green-500 shadow-sm"></div>
                        <span className="font-black text-green-900 text-lg">12 شهر فأكثر: آمن (أخضر)</span>
                      </div>
                      <div className={`flex items-center gap-4 p-4 rounded-xl border-2 transition-all ${monthsOfCoverage >= 7 && monthsOfCoverage < 12 ? 'border-orange-500 bg-orange-100 scale-105 shadow-md' : 'border-transparent opacity-40'}`}>
                        <div className="w-5 h-5 rounded-full bg-orange-500 shadow-sm"></div>
                        <span className="font-black text-orange-900 text-lg">7 إلى 11 شهر: متوسط (برتقالي)</span>
                      </div>
                      <div className={`flex items-center gap-4 p-4 rounded-xl border-2 transition-all ${monthsOfCoverage < 7 ? 'border-red-500 bg-red-100 scale-105 shadow-md' : 'border-transparent opacity-40'}`}>
                        <div className="w-5 h-5 rounded-full bg-red-500 shadow-sm"></div>
                        <span className="font-black text-red-900 text-lg">1 إلى 6 أشهر: خطر (أحمر)</span>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
            </div>
        )}
      </div>
    </main>
  );
};

export default FinancialMonitoring;
