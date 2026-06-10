import { User, Settings, Bell, Mail, LogOut, Eye, Search, Menu } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { usePermissions } from "@/hooks/usePermissions";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { toast } from "sonner";
import { useBudgetAlerts } from "@/hooks/useBudgetAlerts";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { AlertTriangle, AlertCircle, CheckCircle2, X } from "lucide-react";

interface TopBarProps {
  onMenuToggle?: () => void;
}

const TopBar = ({ onMenuToggle }: TopBarProps = {}) => {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { alerts, alertStats, dismissAlert, refresh } = useBudgetAlerts();
  const { hasPermission, loading: permissionsLoading } = usePermissions();
  
  const canAccessSettings = hasPermission("manage_settings");
  const isAnonymousUser = user?.is_anonymous === true;

  const handleSignOut = async () => {
    await signOut();
    toast.success("تم تسجيل الخروج بنجاح");
    navigate("/auth");
  };

  const getAlertIcon = (type: string) => {
    switch (type) {
      case "critical":
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      case "danger":
        return <AlertTriangle className="h-4 w-4 text-orange-500" />;
      default:
        return <Bell className="h-4 w-4 text-yellow-500" />;
    }
  };

  return (
    <header className="bg-gradient-to-l from-emerald-700 via-emerald-800 to-teal-900 text-white h-16 flex items-center justify-between px-4 md:px-6 border-b border-white/10 backdrop-blur-sm sticky top-0 z-30">
      {/* Right side */}
      <div className="flex items-center gap-2">
        {/* Mobile menu button */}
        {onMenuToggle && (
          <button
            onClick={onMenuToggle}
            className="md:hidden p-2 hover:bg-white/10 rounded-xl transition-all text-white/80 hover:text-white"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}
        {isAnonymousUser ? (
          <div className="flex items-center gap-2 bg-amber-50 text-amber-700 px-4 py-2 rounded-xl text-sm border border-amber-200">
            <Eye className="w-4 h-4" />
            <span className="font-medium">وضع المشاهدة</span>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-bold text-white hidden sm:block">النظام المالي</h2>
            <div className="h-6 w-px bg-white/20 hidden sm:block" />
            <span className="text-sm text-white/70 hidden sm:block">جمعية نجاة للدعوة والإرشاد</span>
          </div>
        )}
      </div>
      
      <div className="flex items-center gap-2">
        {/* Action buttons with glass effect */}
        <button className="p-2.5 hover:bg-white/10 rounded-xl transition-all duration-200 text-white/70 hover:text-white">
          <Mail className="w-[18px] h-[18px]" />
        </button>
        
        {/* Budget Alerts */}
        <Popover>
          <PopoverTrigger asChild>
            <button className="p-2.5 hover:bg-white/10 rounded-xl transition-all duration-200 relative text-white/70 hover:text-white">
              <Bell className={`w-[18px] h-[18px] ${alertStats.active > 0 ? 'animate-bell-ring' : ''}`} />
              {alertStats.active > 0 && (
                <span className={`absolute -top-0.5 -right-0.5 h-4 w-4 rounded-full text-[10px] flex items-center justify-center text-white font-bold ${
                  alertStats.critical > 0 ? 'bg-red-500' : alertStats.danger > 0 ? 'bg-orange-500' : 'bg-yellow-500'
                } ring-2 ring-emerald-800`}>
                  {alertStats.active}
                </span>
              )}
            </button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-80 p-0 rounded-2xl shadow-xl border-0" dir="rtl">
            <div className="p-4 border-b bg-muted/30 rounded-t-2xl">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-sm">تنبيهات الميزانية</h4>
                <Button variant="ghost" size="sm" onClick={refresh} className="text-xs">
                  تحديث
                </Button>
              </div>
            </div>
            <div className="max-h-80 overflow-y-auto custom-scrollbar">
              {alerts.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground">
                  <CheckCircle2 className="h-10 w-10 mx-auto mb-3 text-primary" />
                  <p className="text-sm font-medium">لا توجد تنبيهات</p>
                </div>
              ) : (
                <div className="divide-y">
                  {alerts.slice(0, 5).map((alert) => (
                    <div key={alert.id} className="p-3 hover:bg-muted/50 transition-colors">
                      <div className="flex items-start gap-2">
                        {getAlertIcon(alert.type)}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{alert.itemName}</p>
                          <p className="text-xs text-muted-foreground line-clamp-2">{alert.message}</p>
                          <div className="flex items-center gap-2 mt-1.5">
                            <Progress
                              value={Math.min(alert.utilizationRate, 100)}
                              className={`h-1.5 flex-1 rounded-full ${
                                alert.type === "critical" ? "[&>div]:bg-red-500" :
                                alert.type === "danger" ? "[&>div]:bg-orange-500" :
                                "[&>div]:bg-yellow-500"
                              }`}
                            />
                            <span className="text-xs font-semibold">{alert.utilizationRate.toFixed(0)}%</span>
                          </div>
                        </div>
                        <Button variant="ghost" size="icon" className="h-6 w-6 shrink-0" onClick={() => dismissAlert(alert.id)}>
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            {alerts.length > 5 && (
              <div className="p-2 border-t text-center">
                <Button variant="ghost" size="sm" onClick={() => navigate("/")} className="text-xs">
                  عرض جميع التنبيهات ({alerts.length})
                </Button>
              </div>
            )}
          </PopoverContent>
        </Popover>

        {canAccessSettings && (
          <button 
            className="p-2.5 hover:bg-white/10 rounded-xl transition-all duration-200 text-white/70 hover:text-white"
            onClick={() => navigate("/settings")}
          >
            <Settings className="w-[18px] h-[18px]" />
          </button>
        )}

        <div className="h-8 w-px bg-white/20 mx-1" />
        
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-2 p-1.5 hover:bg-white/10 rounded-xl transition-all duration-200">
              <div className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center">
                <User className="w-4 h-4 text-white" />
              </div>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52 rounded-xl shadow-xl border-0 p-1">
            <DropdownMenuLabel className="text-right text-xs text-muted-foreground px-3 py-2">
              {user ? user.email : "حسابي"}
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {canAccessSettings && (
              <DropdownMenuItem 
                className="flex items-center gap-2 cursor-pointer rounded-lg px-3 py-2.5"
                onClick={() => navigate("/settings")}
              >
                <Settings className="w-4 h-4 text-muted-foreground" />
                الإعدادات
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            {user ? (
              <DropdownMenuItem 
                className="flex items-center gap-2 cursor-pointer text-destructive rounded-lg px-3 py-2.5"
                onClick={handleSignOut}
              >
                <LogOut className="w-4 h-4" />
                تسجيل الخروج
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem 
                className="flex items-center gap-2 cursor-pointer text-primary rounded-lg px-3 py-2.5"
                onClick={() => navigate("/auth")}
              >
                <User className="w-4 h-4" />
                تسجيل الدخول
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
};

export default TopBar;
