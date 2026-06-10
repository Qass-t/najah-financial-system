import { useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "@/components/dashboard/Sidebar";
import TopBar from "@/components/dashboard/TopBar";

interface DashboardLayoutProps {
  children?: React.ReactNode;
}

const DashboardLayout = ({ children }: DashboardLayoutProps) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="h-screen bg-background font-tajawal flex overflow-hidden" dir="rtl">
      <div className="hidden md:block print:hidden">
        <Sidebar />
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden print:hidden">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="absolute right-0 top-0 h-full w-72 animate-slide-in-right">
            <Sidebar onNavigate={() => setMobileOpen(false)} />
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col h-screen min-w-0 overflow-hidden print:h-auto print:overflow-visible print:bg-white">
        <div className="print:hidden">
          <TopBar onMenuToggle={() => setMobileOpen(!mobileOpen)} />
        </div>
        <div className="flex-1 overflow-auto scrollbar-hide print:overflow-visible print:p-0">{children ?? <Outlet />}</div>
      </div>
    </div>
  );
};

export default DashboardLayout;
