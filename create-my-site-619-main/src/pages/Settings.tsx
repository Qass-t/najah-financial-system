import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Users, Settings, Menu, Shield, UserCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

const settingsItems = [
  {
    id: "profile",
    title: "الملف الشخصي",
    description: "إدارة معلوماتك الشخصية",
    icon: UserCircle,
    iconBg: "bg-blue-100",
    iconColor: "text-blue-600",
    buttonText: "تعديل الملف الشخصي",
    buttonVariant: "outline" as const,
    buttonClass: "bg-blue-600 hover:bg-blue-700 text-white border-blue-600",
    route: "/profile",
  },
  {
    id: "users",
    title: "إدارة المستخدمين",
    description: "إدارة المستخدمين والأدوار والصلاحيات",
    icon: Users,
    iconBg: "bg-primary",
    iconColor: "text-white",
    buttonText: "إدارة المستخدمين",
    buttonVariant: "default" as const,
    route: "/settings/users",
  },
  {
    id: "system",
    title: "إعدادات النظام",
    description: "تكوين تفضيلات النظام",
    icon: Settings,
    iconBg: "bg-muted",
    iconColor: "text-muted-foreground",
    buttonText: "إعدادات النظام",
    buttonVariant: "secondary" as const,
    route: "/settings/system",
  },
  {
    id: "sidebar",
    title: "روابط الشريط الجانبي",
    description: "إدارة قائمة التنقل",
    icon: Menu,
    iconBg: "bg-purple-100",
    iconColor: "text-purple-600",
    buttonText: "إدارة الروابط",
    buttonVariant: "outline" as const,
    buttonClass: "bg-purple-600 hover:bg-purple-700 text-white border-purple-600",
    route: "/settings/sidebar",
  },
  {
    id: "roles",
    title: "الأدوار والصلاحيات",
    description: "إدارة التحكم في الوصول",
    icon: Shield,
    iconBg: "bg-slate-100",
    iconColor: "text-slate-700",
    buttonText: "إدارة الأدوار",
    buttonVariant: "secondary" as const,
    route: "/settings/roles",
  },
];

const SettingsPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [profileIsActive, setProfileIsActive] = useState<boolean | null>(null);

  useEffect(() => {
    const fetchProfileStatus = async () => {
      if (!user) return;
      
      const { data } = await supabase
        .from("profiles")
        .select("is_active")
        .eq("user_id", user.id)
        .maybeSingle();
      
      if (data) {
        setProfileIsActive(data.is_active);
      }
    };

    fetchProfileStatus();
  }, [user]);

  return (
      <main className="flex-1 p-4 md:p-6">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-sm text-primary mb-6">
            <span 
              className="cursor-pointer hover:underline"
              onClick={() => navigate("/")}
            >
              الرئيسية
            </span>
            <span>{">"}</span>
            <span>مركز الإعدادات</span>
          </div>

          {/* Header */}
          <div className="text-right mb-8">
            <h1 className="text-2xl font-bold text-primary mb-2">مركز الإعدادات</h1>
            <p className="text-muted-foreground">إدارة جميع جوانب التطبيق من هذا المركز.</p>
          </div>

          {/* Settings Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {settingsItems.map((item) => (
              <Card key={item.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-6 text-right">
                  <div className="flex items-start justify-end gap-3 mb-4">
                    <div>
                      <div className="flex items-center gap-2 justify-end">
                        <h3 className="font-semibold text-foreground">{item.title}</h3>
                        {item.id === "profile" && profileIsActive !== null && (
                          <Badge variant={profileIsActive ? "default" : "secondary"} className={profileIsActive ? "bg-green-500 hover:bg-green-600" : ""}>
                            {profileIsActive ? "نشط" : "غير نشط"}
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">{item.description}</p>
                    </div>
                    <div className={`p-2 rounded-lg ${item.iconBg}`}>
                      <item.icon className={`w-6 h-6 ${item.iconColor}`} />
                    </div>
                  </div>
                  <Button
                    variant={item.buttonVariant}
                    className={`w-full ${item.buttonClass || ""}`}
                    onClick={() => navigate(item.route)}
                  >
                    {item.buttonText}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </main>
  );
};

export default SettingsPage;
