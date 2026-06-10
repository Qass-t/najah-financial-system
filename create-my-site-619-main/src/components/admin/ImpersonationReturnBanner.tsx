import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Shield, X, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  type AdminInfo,
  clearAdminReturnLink,
  getAdminInfo,
  getAdminReturnLink,
} from "@/lib/impersonation";

const ImpersonationReturnBanner = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [returnLink, setReturnLink] = useState<string | null>(null);
  const [adminInfo, setAdminInfo] = useState<AdminInfo | null>(null);
  const [returning, setReturning] = useState(false);

  useEffect(() => {
    // Preferred signal: stored per-tab, no URL params needed.
    if (sessionStorage.getItem("returnedFromImpersonate") === "true") {
      sessionStorage.removeItem("returnedFromImpersonate");
      clearAdminReturnLink();
      toast.success("تم العودة لحساب المدير بنجاح");
    }

    // Check if we just returned from impersonation
    if (searchParams.get("returnedFromImpersonate") === "true") {
      clearAdminReturnLink();
      toast.success("تم العودة لحساب المدير بنجاح");
      // Remove the query param
      searchParams.delete("returnedFromImpersonate");
      setSearchParams(searchParams, { replace: true });
    }

    // Load stored return link
    const link = getAdminReturnLink();
    const info = getAdminInfo();
    
    // Check if link is still valid (less than 1 hour old)
    if (link && info) {
      const hourAgo = Date.now() - 60 * 60 * 1000;
      if (info.timestamp > hourAgo) {
        setReturnLink(link);
        setAdminInfo(info);
      } else {
        // Link expired, clear it
        clearAdminReturnLink();
      }
    }
  }, [searchParams, setSearchParams]);

  const handleReturn = () => {
    if (!returnLink) return;
    setReturning(true);
    // Mark that we initiated a return, so when we come back we can show toast + clear data
    // without needing redirect URL query params.
    sessionStorage.setItem("returnedFromImpersonate", "true");
    window.location.href = returnLink;
  };

  const handleDismiss = () => {
    clearAdminReturnLink();
    setReturnLink(null);
    setAdminInfo(null);
  };

  if (!returnLink || !adminInfo) {
    return null;
  }

  return (
    <div className="bg-primary text-primary-foreground px-4 py-2 flex items-center justify-between gap-4 sticky top-0 z-50 shadow-md">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 bg-primary-foreground/20 px-3 py-1 rounded-full">
          <Shield className="w-4 h-4" />
          <span className="font-medium text-sm">وضع الانتحال</span>
        </div>
        <span className="text-sm">
          أنت تتصفح كمستخدم آخر. يمكنك العودة لحساب المدير ({adminInfo.email})
        </span>
      </div>
      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={handleReturn}
          disabled={returning}
          className="gap-2"
        >
          {returning ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <ArrowLeft className="w-4 h-4" />
          )}
          <span className="hidden sm:inline">العودة لحساب المدير</span>
          <span className="sm:hidden">عودة</span>
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={handleDismiss}
          className="text-primary-foreground hover:bg-primary-foreground/20"
          title="إخفاء الشريط"
        >
          <X className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
};

export default ImpersonationReturnBanner;
