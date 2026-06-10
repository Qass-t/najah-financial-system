/* @refresh reset */
import { useState, useRef, useEffect } from "react";
import { 
  Home, Wallet, PieChart, FileText, MinusCircle, BarChart3, TrendingUp, 
  User, Camera, ChevronLeft, ChevronRight, Settings, DollarSign, 
  Calendar, Bell, Folder, BarChart, Users, UserCircle, LayoutDashboard, TrendingDown
} from "lucide-react";
import najahLogo from "@/assets/najah-logo.png";
import { cn } from "@/lib/utils";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { usePermissions } from "@/hooks/usePermissions";
import { useSidebarLinksContext, SidebarLink } from "@/context/SidebarLinksContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

// Icon mapping for dynamic icons
const iconMap: Record<string, React.ReactNode> = {
  Home: <Home className="w-5 h-5" />,
  Wallet: <Wallet className="w-5 h-5" />,
  PieChart: <PieChart className="w-5 h-5" />,
  FileText: <FileText className="w-5 h-5" />,
  MinusCircle: <MinusCircle className="w-5 h-5" />,
  BarChart3: <BarChart3 className="w-5 h-5" />,
  TrendingUp: <TrendingUp className="w-5 h-5" />,
  Settings: <Settings className="w-5 h-5" />,
  DollarSign: <DollarSign className="w-5 h-5" />,
  Calendar: <Calendar className="w-5 h-5" />,
  Bell: <Bell className="w-5 h-5" />,
  Folder: <Folder className="w-5 h-5" />,
  BarChart: <BarChart className="w-5 h-5" />,
  Users: <Users className="w-5 h-5" />,
  UserCircle: <UserCircle className="w-5 h-5" />,
  LayoutDashboard: <LayoutDashboard className="w-5 h-5" />,
  TrendingDown: <TrendingDown className="w-5 h-5" />,
};

// Default nav items (fallback when no database links)
const defaultNavItems = [
  { icon: "Home", label: "الرئيسية", description: "نظرة عامة على النظام", path: "/" },
  { icon: "Wallet", label: "موازنة الجمعية", description: "إدارة الموازنة السنوية", path: "/budget" },
  { icon: "PieChart", label: "الميزانيات", description: "تفاصيل الميزانيات", path: "/budgets" },
  { icon: "FileText", label: "الايرادات", description: "إدارة مصادر الدخل", path: "/revenues" },
  { icon: "MinusCircle", label: "المصروفات", description: "تتبع المصروفات", path: "/expenses" },
  { icon: "BarChart3", label: "المراقبة المالية", description: "مراقبة الأداء المالي", path: "/monitoring" },
  { icon: "TrendingUp", label: "تحليل التكاليف", description: "تحليل ذكي للتكاليف", path: "/cost-analysis" },
];

interface ProfileCardSettings {
  borderColor: string;
  borderStyle: string;
  borderWidth: string;
  glowEffect: boolean;
  shadowIntensity: string;
}

const defaultProfileSettings: ProfileCardSettings = {
  borderColor: "#10b981",
  borderStyle: "gradient",
  borderWidth: "2",
  glowEffect: true,
  shadowIntensity: "medium",
};

const adjustColor = (color: string, amount: number): string => {
  const hex = color.replace("#", "");
  const r = Math.min(255, Math.max(0, parseInt(hex.slice(0, 2), 16) + amount));
  const g = Math.min(255, Math.max(0, parseInt(hex.slice(2, 4), 16) + amount));
  const b = Math.min(255, Math.max(0, parseInt(hex.slice(4, 6), 16) + amount));
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
};

interface SidebarProps {
  onNavigate?: () => void;
}

const Sidebar = ({ onNavigate }: SidebarProps = {}) => {
  const location = useLocation();
  const { user } = useAuth();
  const { hasPermission, loading: permissionsLoading } = usePermissions();
  const { links: sidebarLinks } = useSidebarLinksContext();
  
  const canAccessSettings = !permissionsLoading && hasPermission("manage_settings");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [fullName, setFullName] = useState<string>("المستخدم");
  const [department, setDepartment] = useState<string>("الإدارة");
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [profileSettings, setProfileSettings] = useState<ProfileCardSettings>(defaultProfileSettings);

  // Load profile card settings from localStorage
  useEffect(() => {
    const loadSettings = () => {
      const saved = localStorage.getItem("profileCardSettings");
      if (saved) {
        setProfileSettings({ ...defaultProfileSettings, ...JSON.parse(saved) });
      }
    };
    loadSettings();
    
    window.addEventListener("storage", loadSettings);
    const handleSettingsUpdate = () => loadSettings();
    window.addEventListener("profileSettingsUpdated", handleSettingsUpdate);
    
    return () => {
      window.removeEventListener("storage", loadSettings);
      window.removeEventListener("profileSettingsUpdated", handleSettingsUpdate);
    };
  }, []);

  useEffect(() => {
    if (user) fetchProfile();
    
    const handleProfileUpdate = () => { if (user) fetchProfile(); };
    window.addEventListener("profileUpdated", handleProfileUpdate);
    return () => window.removeEventListener("profileUpdated", handleProfileUpdate);
  }, [user]);

  const fetchProfile = async () => {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", user?.id)
        .maybeSingle();

      if (error) throw error;
      if (data) {
        setFullName(data.full_name || "المستخدم");
        setDepartment(data.department || "الإدارة");
        setAvatarUrl(data.avatar_url);
      }
    } catch (error) {
      console.error("Error fetching profile:", error);
    }
  };

  const handleAvatarUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    try {
      setUploading(true);
      if (!event.target.files || event.target.files.length === 0) return;

      const file = event.target.files[0];
      const fileExt = file.name.split('.').pop();
      const filePath = `${user?.id}/avatar.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, { upsert: true });
      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      const { error: updateError } = await supabase
        .from('profiles')
        .update({ avatar_url: publicUrl })
        .eq('user_id', user?.id);
      if (updateError) throw updateError;

      setAvatarUrl(publicUrl);
      toast.success("تم تحديث الصورة بنجاح");
    } catch (error) {
      console.error("Error uploading avatar:", error);
      toast.error("حدث خطأ أثناء رفع الصورة");
    } finally {
      setUploading(false);
    }
  };

  const navItems = sidebarLinks.length > 0 
    ? sidebarLinks.map(link => ({
        icon: link.icon || "Home",
        label: link.title,
        description: link.description || "",
        path: link.url,
      }))
    : defaultNavItems;

  return (
    <aside className={cn(
      "h-screen flex flex-col transition-all duration-300 relative sticky top-0",
      "bg-gradient-to-br from-emerald-700 via-emerald-800 to-teal-900 shadow-xl",
      isCollapsed ? "w-20" : "w-72"
    )}>
      {/* Collapse Toggle */}
      <button
        onClick={() => setIsCollapsed(!isCollapsed)}
        className="absolute -left-3.5 top-20 z-10 bg-card shadow-lg rounded-full p-1.5 hover:bg-muted transition-all duration-200 border border-border/50 hover:scale-110"
      >
        {isCollapsed ? (
          <ChevronRight className="w-3.5 h-3.5 text-foreground" />
        ) : (
          <ChevronLeft className="w-3.5 h-3.5 text-foreground" />
        )}
      </button>

      {/* Header with Logo */}
      <div className="pt-6 pb-4 flex flex-col items-center">
        {/* Animated rotating border wrapper */}
        <div className={cn(
          "relative rounded-2xl transition-all duration-300 group/logo cursor-pointer",
          isCollapsed ? "w-14 h-14" : "w-32 h-32"
        )}>
          {/* Soft glow behind - intensifies on hover */}
          <div 
            className="absolute -inset-2 rounded-3xl blur-md opacity-40 transition-opacity duration-300 group-hover/logo:opacity-70"
            style={{
              background: "linear-gradient(135deg, hsl(152 50% 35%), hsl(45 80% 50%), hsl(152 50% 35%))",
            }}
          />
          {/* Static gradient border */}
          <div 
            className="absolute inset-0 rounded-2xl"
            style={{
              background: "linear-gradient(135deg, hsl(152 50% 30%), hsl(152 50% 50%), hsl(45 85% 55%), hsl(152 50% 40%))",
              padding: "2.5px",
            }}
          >
            <div className="w-full h-full rounded-2xl bg-sidebar" />
          </div>
          {/* Inner white card */}
          <div className={cn(
            "absolute inset-[3px] bg-white rounded-[14px] shadow-lg flex items-center justify-center p-3 overflow-hidden transition-shadow duration-300 group-hover/logo:shadow-xl"
          )}>
            <img 
              src={najahLogo} 
              alt="شعار جمعية نجاة" 
              className="w-full h-full object-contain transition-transform duration-300 group-hover/logo:scale-110"
            />
          </div>
        </div>
        {!isCollapsed && (
          <div className="text-center mt-3">
            <p className="text-white font-bold text-sm">جمعية نجاة</p>
            <p className="text-white/70 text-xs mt-0.5">نظام الإدارة المالية</p>
          </div>
        )}
      </div>

      {/* Divider */}
      <div className="mx-4 h-px bg-white/20 mb-3" />

      {/* User Profile Card - Premium 3D Style */}
      <div className={cn(
        "mx-3 mb-3 transition-all duration-300",
        isCollapsed ? "p-2" : "p-0",
      )}>
      {!isCollapsed ? (
          <div 
            className="relative rounded-2xl overflow-hidden animate-fade-in group/card hover:scale-[1.02] transition-transform duration-500 ease-out cursor-pointer"
            style={{
              background: 'linear-gradient(145deg, #f0f4f0 0%, #e8efe8 30%, #d5e5d5 60%, #c2d9c2 100%)',
              boxShadow: '8px 8px 20px rgba(0,0,0,0.15), -4px -4px 12px rgba(255,255,255,0.8), inset 0 1px 0 rgba(255,255,255,0.6)',
              border: '1px solid rgba(255,255,255,0.5)',
            }}
          >
            {/* Embossed financial icons decoration with subtle float animation */}
            <div className="absolute top-2 left-2 opacity-[0.12]" style={{ animation: 'float 6s ease-in-out infinite' }}>
              <svg width="80" height="70" viewBox="0 0 80 70" fill="none">
                <rect x="2" y="45" width="8" height="20" rx="2" fill="currentColor" className="text-emerald-800"/>
                <rect x="14" y="35" width="8" height="30" rx="2" fill="currentColor" className="text-emerald-800"/>
                <rect x="26" y="25" width="8" height="40" rx="2" fill="currentColor" className="text-emerald-800"/>
                <rect x="38" y="15" width="8" height="50" rx="2" fill="currentColor" className="text-emerald-800"/>
                <path d="M55 45 L65 20 L70 25" stroke="currentColor" className="text-emerald-800" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
                <path d="M65 20 L75 22" stroke="currentColor" className="text-emerald-800" strokeWidth="3" strokeLinecap="round" fill="none"/>
                <circle cx="62" cy="8" r="7" stroke="currentColor" className="text-emerald-800" strokeWidth="1.5" fill="none"/>
                <text x="59" y="12" fontSize="10" fill="currentColor" className="text-emerald-800" fontWeight="bold">$</text>
              </svg>
            </div>

            {/* Animated shimmer effect */}
            <div 
              className="absolute inset-0 opacity-0 group-hover/card:opacity-100 transition-opacity duration-700"
              style={{
                background: 'linear-gradient(110deg, transparent 25%, rgba(255,255,255,0.3) 50%, transparent 75%)',
                backgroundSize: '200% 100%',
                animation: 'shimmer 2s ease-in-out infinite',
              }}
            />

            {/* Diagonal split decoration */}
            <div 
              className="absolute inset-0 opacity-[0.06]"
              style={{
                background: 'linear-gradient(135deg, transparent 40%, rgba(255,255,255,0.8) 41%, rgba(255,255,255,0.3) 60%, transparent 61%)',
              }}
            />

            <div className="relative z-10 flex items-center gap-3 p-4" dir="rtl">
              {/* Avatar with styled ring and pulse animation */}
              <div className="relative group shrink-0">
                <div 
                  className="w-[4.5rem] h-[4.5rem] rounded-full transition-all duration-500 group-hover/card:scale-105"
                  style={{
                    background: profileSettings.borderStyle === "gradient" 
                      ? `linear-gradient(135deg, ${profileSettings.borderColor}, ${adjustColor(profileSettings.borderColor, 30)}, ${profileSettings.borderColor})`
                      : profileSettings.borderColor,
                    boxShadow: profileSettings.glowEffect 
                      ? `0 0 ${profileSettings.shadowIntensity === "light" ? "8px" : profileSettings.shadowIntensity === "medium" ? "14px" : "22px"} ${profileSettings.borderColor}30, 0 4px 12px rgba(0,0,0,0.15)`
                      : `0 4px 14px rgba(0,0,0,0.2)`,
                    padding: `${profileSettings.borderWidth}px`,
                  }}
                >
                  <div className="rounded-full overflow-hidden bg-gradient-to-br from-emerald-50 to-emerald-100 flex items-center justify-center w-full h-full">
                    {avatarUrl ? (
                      <img src={avatarUrl} alt="صورة المستخدم" className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-8 h-8 text-emerald-600 transition-all duration-300" />
                    )}
                  </div>
                </div>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="absolute inset-0 bg-black/30 rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                >
                  <Camera className="w-4 h-4 text-white" />
                </button>
                {/* Animated badge icon */}
                <div 
                  className="absolute -bottom-0.5 -left-0.5 w-5 h-5 rounded-full bg-white shadow-md flex items-center justify-center border border-emerald-200"
                  style={{ animation: 'pulse-badge 3s ease-in-out infinite' }}
                >
                  <TrendingUp className="w-2.5 h-2.5 text-emerald-600" />
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
              </div>
              
              {/* Name & Title - improved display */}
              <div className="flex-1 min-w-0 space-y-1.5">
                <h3 
                  className="font-extrabold text-[15px] leading-tight"
                  style={{
                    color: '#3d4f3d',
                    textShadow: '0 1px 0 rgba(255,255,255,0.7)',
                    letterSpacing: '0.01em',
                  }}
                >
                  {fullName}
                </h3>
                <div className="flex items-center gap-1.5">
                  <span 
                    className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
                    style={{ 
                      background: 'linear-gradient(135deg, rgba(16,185,129,0.15), rgba(5,150,105,0.1))',
                      color: '#2d6a4f',
                      border: '1px solid rgba(16,185,129,0.2)',
                    }}
                  >
                    {department}
                  </span>
                </div>
              </div>
            </div>

            {/* Animated bottom accent strip */}
            <div 
              className="h-1.5"
              style={{
                background: 'linear-gradient(90deg, #a8d4a8, #7bc47b, #5bb85b, #7bc47b, #a8d4a8)',
                backgroundSize: '200% 100%',
                animation: 'gradient-slide 4s ease-in-out infinite',
              }}
            />
          </div>
        ) : (
          <div className="flex justify-center">
            <div className="relative group">
              <div 
                className="w-12 h-12 rounded-full transition-all duration-300"
                style={{
                  background: profileSettings.borderStyle === "gradient" 
                    ? `linear-gradient(135deg, ${profileSettings.borderColor}, ${adjustColor(profileSettings.borderColor, 30)}, ${profileSettings.borderColor})`
                    : profileSettings.borderColor,
                  boxShadow: `0 4px 12px rgba(0,0,0,0.15)`,
                  padding: `${profileSettings.borderWidth}px`,
                }}
              >
                <div className="rounded-full overflow-hidden bg-emerald-100 flex items-center justify-center w-full h-full">
                  {avatarUrl ? (
                    <img src={avatarUrl} alt="صورة المستخدم" className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-5 h-5 text-emerald-600" />
                  )}
                </div>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarUpload}
                className="hidden"
              />
            </div>
          </div>
        )}
      </div>

      {/* Navigation Items */}
      <nav className="flex-1 px-3 py-1 space-y-2 overflow-y-auto overscroll-contain touch-pan-y scrollbar-hide" style={{ WebkitOverflowScrolling: 'touch' }}>
        {navItems.map((item, index) => {
          const isActive = location.pathname === item.path;
          const iconElement = iconMap[item.icon] || <Home className="w-5 h-5" />;
          
          return (
            <Link
              key={index}
              to={item.path}
              onClick={onNavigate}
              className={cn(
                "flex items-center transition-all duration-300 group relative overflow-hidden",
                isCollapsed ? "justify-center" : "gap-4",
                isActive 
                  ? "bg-white rounded-2xl px-3 py-3 shadow-lg shadow-black/10" 
                  : "px-3 py-3 hover:translate-x-[-4px]"
              )}
              style={{
                animation: `slideInFromRight 0.4s ease-out ${index * 0.07}s both`,
              }}
              dir="rtl"
            >
              {/* Icon container - rounded square */}
              <div className={cn(
                "flex items-center justify-center shrink-0 rounded-xl transition-all duration-300",
                isCollapsed ? "w-11 h-11" : "w-12 h-12",
                isActive 
                  ? "bg-emerald-700 text-white shadow-md" 
                  : "bg-white/15 text-white/80 group-hover:bg-white/25 group-hover:text-white group-hover:scale-105",
              )}>
                {iconElement}
              </div>
              {!isCollapsed && (
                <div className="flex-1 min-w-0 relative z-10">
                  <p className={cn(
                    "font-bold text-sm truncate transition-all duration-300",
                    isActive ? "text-emerald-900" : "text-white"
                  )}>
                    {item.label}
                  </p>
                  <p className={cn(
                    "text-[11px] truncate mt-0.5 transition-all duration-300",
                    isActive ? "text-emerald-600" : "text-white/50 group-hover:text-white/70"
                  )}>{item.description}</p>
                </div>
              )}
            </Link>
          );
        })}

        {/* Settings Link */}
        {canAccessSettings && (
          <>
            <div className="mx-2 my-2 h-px bg-white/20" />
            <Link
              to="/settings"
              onClick={onNavigate}
              className={cn(
                "flex items-center transition-all duration-300 group relative overflow-hidden",
                isCollapsed ? "justify-center" : "gap-4",
                location.pathname.startsWith("/settings")
                  ? "bg-white rounded-2xl px-3 py-3 shadow-lg shadow-black/10"
                  : "px-3 py-3 hover:translate-x-[-4px]"
              )}
              dir="rtl"
            >
              <div className={cn(
                "flex items-center justify-center shrink-0 rounded-xl transition-all duration-300",
                isCollapsed ? "w-11 h-11" : "w-12 h-12",
                location.pathname.startsWith("/settings")
                  ? "bg-emerald-700 text-white shadow-md"
                  : "bg-white/15 text-white/80 group-hover:bg-white/25 group-hover:text-white group-hover:scale-105"
              )}>
                <Settings className="w-5 h-5" />
              </div>
              {!isCollapsed && (
                <div className="flex-1 relative z-10">
                  <p className={cn(
                    "font-bold text-sm",
                    location.pathname.startsWith("/settings") ? "text-emerald-900" : "text-white"
                  )}>
                    الإعدادات
                  </p>
                  <p className={cn(
                    "text-[11px] mt-0.5 transition-all duration-300",
                    location.pathname.startsWith("/settings") ? "text-emerald-600" : "text-white/50 group-hover:text-white/70"
                  )}>إعدادات النظام</p>
                </div>
              )}
            </Link>
          </>
        )}
      </nav>

      {/* Footer */}
      {!isCollapsed && (
        <div className="p-4 text-center border-t border-white/15">
          <p className="text-white/40 text-[11px]">© 2026 جمعية نجاة - جميع الحقوق محفوظة</p>
        </div>
      )}
    </aside>
  );
};

export default Sidebar;
