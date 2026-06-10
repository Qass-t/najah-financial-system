import { useState } from "react";
import { useBudgetAlerts, AlertThresholds } from "@/hooks/useBudgetAlerts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertTriangle,
  Bell,
  BellOff,
  Settings,
  X,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";

interface BudgetAlertsProps {
  compact?: boolean;
  showSettings?: boolean;
}

export const BudgetAlerts = ({ compact = false, showSettings = true }: BudgetAlertsProps) => {
  const {
    alerts,
    alertStats,
    thresholds,
    loading,
    saveThresholds,
    dismissAlert,
    clearDismissed,
    refresh,
  } = useBudgetAlerts();

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [tempThresholds, setTempThresholds] = useState<AlertThresholds>(thresholds);

  const handleSaveThresholds = () => {
    if (tempThresholds.warning >= tempThresholds.danger || 
        tempThresholds.danger >= tempThresholds.critical) {
      toast.error("يجب أن تكون نسبة التحذير أقل من الخطر وأقل من الحرج");
      return;
    }
    saveThresholds(tempThresholds);
    setSettingsOpen(false);
    toast.success("تم حفظ إعدادات التنبيهات بنجاح");
  };

  const getAlertColor = (type: string) => {
    switch (type) {
      case "critical":
        return "bg-red-500 text-white";
      case "danger":
        return "bg-orange-500 text-white";
      case "warning":
        return "bg-yellow-500 text-black";
      default:
        return "bg-gray-500 text-white";
    }
  };

  const getAlertBorderColor = (type: string) => {
    switch (type) {
      case "critical":
        return "border-r-red-500";
      case "danger":
        return "border-r-orange-500";
      case "warning":
        return "border-r-yellow-500";
      default:
        return "border-r-gray-500";
    }
  };

  const getAlertIcon = (type: string) => {
    switch (type) {
      case "critical":
        return <AlertCircle className="h-5 w-5 text-red-500" />;
      case "danger":
        return <AlertTriangle className="h-5 w-5 text-orange-500" />;
      case "warning":
        return <Bell className="h-5 w-5 text-yellow-500" />;
      default:
        return <Bell className="h-5 w-5" />;
    }
  };

  const getAlertLabel = (type: string) => {
    switch (type) {
      case "critical":
        return "حرج";
      case "danger":
        return "خطر";
      case "warning":
        return "تحذير";
      default:
        return type;
    }
  };

  if (compact) {
    return (
      <div className="flex items-center gap-2">
        {alertStats.critical > 0 && (
          <Badge variant="destructive" className="gap-1">
            <AlertCircle className="h-3 w-3" />
            {alertStats.critical}
          </Badge>
        )}
        {alertStats.danger > 0 && (
          <Badge className="bg-orange-500 gap-1">
            <AlertTriangle className="h-3 w-3" />
            {alertStats.danger}
          </Badge>
        )}
        {alertStats.warning > 0 && (
          <Badge className="bg-yellow-500 text-black gap-1">
            <Bell className="h-3 w-3" />
            {alertStats.warning}
          </Badge>
        )}
        {alertStats.active === 0 && (
          <Badge variant="outline" className="gap-1 text-green-600 border-green-600">
            <CheckCircle2 className="h-3 w-3" />
            لا توجد تنبيهات
          </Badge>
        )}
      </div>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Bell className="h-5 w-5" />
            تنبيهات الميزانية
            {alertStats.active > 0 && (
              <Badge variant="destructive">{alertStats.active}</Badge>
            )}
          </CardTitle>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={refresh} disabled={loading}>
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </Button>
            {showSettings && (
              <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
                <DialogTrigger asChild>
                  <Button variant="ghost" size="icon">
                    <Settings className="h-4 w-4" />
                  </Button>
                </DialogTrigger>
                <DialogContent dir="rtl">
                  <DialogHeader>
                    <DialogTitle>إعدادات التنبيهات</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="space-y-2">
                      <Label>نسبة التحذير (%)</Label>
                      <Input
                        type="number"
                        min={1}
                        max={100}
                        value={tempThresholds.warning}
                        onChange={(e) => setTempThresholds({ ...tempThresholds, warning: Number(e.target.value) })}
                      />
                      <p className="text-xs text-muted-foreground">
                        سيظهر تنبيه تحذيري عند الوصول لهذه النسبة
                      </p>
                    </div>
                    <div className="space-y-2">
                      <Label>نسبة الخطر (%)</Label>
                      <Input
                        type="number"
                        min={1}
                        max={100}
                        value={tempThresholds.danger}
                        onChange={(e) => setTempThresholds({ ...tempThresholds, danger: Number(e.target.value) })}
                      />
                      <p className="text-xs text-muted-foreground">
                        سيظهر تنبيه خطر عند الوصول لهذه النسبة
                      </p>
                    </div>
                    <div className="space-y-2">
                      <Label>نسبة التجاوز الحرج (%)</Label>
                      <Input
                        type="number"
                        min={1}
                        max={200}
                        value={tempThresholds.critical}
                        onChange={(e) => setTempThresholds({ ...tempThresholds, critical: Number(e.target.value) })}
                      />
                      <p className="text-xs text-muted-foreground">
                        سيظهر تنبيه حرج عند تجاوز هذه النسبة
                      </p>
                    </div>
                    <div className="flex gap-2 pt-4">
                      <Button onClick={handleSaveThresholds} className="flex-1">
                        حفظ الإعدادات
                      </Button>
                      <Button variant="outline" onClick={() => setSettingsOpen(false)}>
                        إلغاء
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {alerts.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <CheckCircle2 className="h-12 w-12 mx-auto mb-3 text-green-500" />
            <p>لا توجد تنبيهات حالياً</p>
            <p className="text-sm">جميع بنود الميزانية ضمن الحدود الآمنة</p>
          </div>
        ) : (
          <div className="space-y-3 max-h-[400px] overflow-y-auto">
            {alerts.map((alert) => (
              <div
                key={alert.id}
                className={`p-3 rounded-lg border-r-4 bg-muted/50 ${getAlertBorderColor(alert.type)}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-3 flex-1">
                    {getAlertIcon(alert.type)}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge className={getAlertColor(alert.type)} variant="secondary">
                          {getAlertLabel(alert.type)}
                        </Badge>
                        <span className="text-sm font-medium truncate">{alert.itemName}</span>
                      </div>
                      <p className="text-sm text-muted-foreground mb-2">{alert.message}</p>
                      <div className="flex items-center gap-2">
                        <Progress
                          value={Math.min(alert.utilizationRate, 100)}
                          className={`h-2 flex-1 ${
                            alert.type === "critical" ? "[&>div]:bg-red-500" :
                            alert.type === "danger" ? "[&>div]:bg-orange-500" :
                            "[&>div]:bg-yellow-500"
                          }`}
                        />
                        <span className="text-xs font-medium whitespace-nowrap">
                          {alert.utilizationRate.toFixed(1)}%
                        </span>
                      </div>
                      <div className="flex justify-between text-xs text-muted-foreground mt-1">
                        <span>المصروف: {alert.spent.toLocaleString()} ر.س</span>
                        <span>الميزانية: {alert.planned.toLocaleString()} ر.س</span>
                      </div>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 shrink-0"
                    onClick={() => dismissAlert(alert.id)}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        {alertStats.total > alertStats.active && (
          <div className="flex items-center justify-between mt-4 pt-3 border-t">
            <span className="text-sm text-muted-foreground">
              <BellOff className="h-4 w-4 inline ml-1" />
              {alertStats.total - alertStats.active} تنبيهات مخفية
            </span>
            <Button variant="ghost" size="sm" onClick={clearDismissed}>
              إظهار الكل
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default BudgetAlerts;
