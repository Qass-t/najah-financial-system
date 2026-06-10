import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, CheckCircle, Wallet, PiggyBank, TrendingDown } from "lucide-react";
import { useBudgetBalance } from "@/hooks/useBudgetBalance";

const BudgetBalanceIndicator = () => {
  const {
    openingBalance,
    totalBudgetAllocated,
    remainingBalance,
    isFullyAllocated,
    allocationPercentage,
    loading,
  } = useBudgetBalance();

  const formatNumber = (num: number) => {
    return num.toLocaleString("ar-SA", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  if (loading) {
    return (
      <Card className="mb-4 p-4">
        <div className="animate-pulse flex items-center gap-4">
          <div className="h-3 bg-muted rounded w-1/4"></div>
          <div className="h-2 bg-muted rounded flex-1"></div>
        </div>
      </Card>
    );
  }

  const getStatusColor = () => {
    if (allocationPercentage >= 100) return "destructive";
    if (allocationPercentage >= 80) return "warning";
    return "success";
  };

  const getStatusText = () => {
    if (allocationPercentage >= 100) return "مكتمل";
    if (allocationPercentage >= 80) return "قارب على الاكتمال";
    return "متاح";
  };

  const statusColor = getStatusColor();
  const progressColor = statusColor === "destructive" 
    ? "bg-destructive" 
    : statusColor === "warning" 
    ? "bg-amber-500" 
    : "bg-primary";

  return (
    <Card className="mb-4 overflow-hidden border shadow-sm">
      {/* Compact Header with Progress */}
      <div className="p-3 bg-gradient-to-l from-primary/5 to-transparent">
        <div className="flex items-center justify-between gap-4">
          {/* Title & Badge */}
          <div className="flex items-center gap-2">
            <Wallet className="h-4 w-4 text-primary" />
            <span className="text-sm font-medium text-foreground">توزيع الرصيد على الموازنة</span>
            <Badge 
              variant={statusColor === "success" ? "default" : statusColor === "warning" ? "secondary" : "destructive"}
              className={`text-xs px-2 py-0 h-5 ${
                statusColor === "success" ? "bg-primary/90" :
                statusColor === "warning" ? "bg-amber-500 text-white" : ""
              }`}
            >
              {getStatusText()}
            </Badge>
          </div>

          {/* Stats Row */}
          <div className="flex items-center gap-6 text-sm">
            <div className="flex items-center gap-1.5">
              <Wallet className="h-3.5 w-3.5 text-muted-foreground" />
              <span className="text-muted-foreground">الإجمالي:</span>
              <span className="font-bold text-foreground">{formatNumber(openingBalance)}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <TrendingDown className="h-3.5 w-3.5 text-amber-500" />
              <span className="text-muted-foreground">المخصص:</span>
              <span className="font-bold text-amber-600">{formatNumber(totalBudgetAllocated)}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <PiggyBank className={`h-3.5 w-3.5 ${remainingBalance >= 0 ? 'text-primary' : 'text-destructive'}`} />
              <span className="text-muted-foreground">المتبقي:</span>
              <span className={`font-bold ${remainingBalance >= 0 ? 'text-primary' : 'text-destructive'}`}>
                {formatNumber(remainingBalance)}
              </span>
            </div>
          </div>
        </div>

        {/* Compact Progress Bar */}
        <div className="mt-2 flex items-center gap-3">
          <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
            <div 
              className={`h-full ${progressColor} transition-all duration-500 rounded-full`}
              style={{ width: `${Math.min(allocationPercentage, 100)}%` }}
            />
          </div>
          <span className="text-xs font-medium text-muted-foreground w-12 text-left">
            {allocationPercentage.toFixed(0)}%
          </span>
        </div>
      </div>

      {/* Warning Message - Only show when fully allocated */}
      {isFullyAllocated && (
        <div className="px-3 py-2 bg-destructive/5 border-t border-destructive/10 flex items-center gap-2">
          <AlertTriangle className="h-3.5 w-3.5 text-destructive flex-shrink-0" />
          <p className="text-xs text-destructive">
            تم تخصيص كامل الرصيد - لا يمكن إضافة بنود جديدة
          </p>
        </div>
      )}

      {allocationPercentage >= 80 && !isFullyAllocated && (
        <div className="px-3 py-2 bg-amber-500/5 border-t border-amber-500/10 flex items-center gap-2">
          <AlertTriangle className="h-3.5 w-3.5 text-amber-600 flex-shrink-0" />
          <p className="text-xs text-amber-600">
            الرصيد على وشك الاكتمال - تبقى {formatNumber(remainingBalance)} ر.س
          </p>
        </div>
      )}
    </Card>
  );
};

export default BudgetBalanceIndicator;
