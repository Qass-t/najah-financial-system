import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Settings, ArrowRight, Save, Building, Globe, Bell, Palette, User, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { usePermissions } from "@/hooks/usePermissions";
import { toast } from "sonner";

// Helper function to adjust color brightness
const adjustColor = (color: string, amount: number): string => {
  const hex = color.replace("#", "");
  const r = Math.min(255, Math.max(0, parseInt(hex.slice(0, 2), 16) + amount));
  const g = Math.min(255, Math.max(0, parseInt(hex.slice(2, 4), 16) + amount));
  const b = Math.min(255, Math.max(0, parseInt(hex.slice(4, 6), 16) + amount));
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
};

interface SystemSettingsData {
  app_name: string;
  app_description: string;
  timezone: string;
  language: string;
  currency: string;
  email_notifications: boolean;
  budget_alerts: boolean;
  expense_alerts: boolean;
  weekly_reports: boolean;
  date_format: string;
  number_format: string;
  items_per_page: string;
  profile_border_color: string;
  profile_border_style: string;
  profile_border_width: string;
  profile_glow_effect: boolean;
  profile_shadow_intensity: string;
}

const defaultSettings: SystemSettingsData = {
  app_name: "بوابة الميزانية",
  app_description: "نظام إدارة الميزانية والمراقبة المالية",
  timezone: "Asia/Riyadh",
  language: "ar",
  currency: "SAR",
  email_notifications: true,
  budget_alerts: true,
  expense_alerts: true,
  weekly_reports: false,
  date_format: "dd/MM/yyyy",
  number_format: "1,234.56",
  items_per_page: "25",
  profile_border_color: "#10b981",
  profile_border_style: "gradient",
  profile_border_width: "2",
  profile_glow_effect: true,
  profile_shadow_intensity: "medium",
};

const SystemSettings = () => {
  const navigate = useNavigate();
  const { hasPermission } = usePermissions();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState<SystemSettingsData>(defaultSettings);

  // Load settings from database
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const { data, error } = await supabase
          .from("system_settings")
          .select("key, value")
          .in("key", [
            "general_settings",
            "regional_settings",
            "notification_settings",
            "display_settings",
            "profile_card_settings",
          ]);

        if (error) {
          console.error("Error loading settings:", error);
          setLoading(false);
          return;
        }

        if (data && data.length > 0) {
          const merged = { ...defaultSettings };
          for (const row of data) {
            const val = row.value as Record<string, any> | null;
            if (!val) continue;
            switch (row.key) {
              case "general_settings":
                if (val.app_name) merged.app_name = val.app_name;
                if (val.app_description) merged.app_description = val.app_description;
                if (val.currency) merged.currency = val.currency;
                break;
              case "regional_settings":
                if (val.timezone) merged.timezone = val.timezone;
                if (val.language) merged.language = val.language;
                break;
              case "notification_settings":
                if (val.email_notifications !== undefined) merged.email_notifications = val.email_notifications;
                if (val.budget_alerts !== undefined) merged.budget_alerts = val.budget_alerts;
                if (val.expense_alerts !== undefined) merged.expense_alerts = val.expense_alerts;
                if (val.weekly_reports !== undefined) merged.weekly_reports = val.weekly_reports;
                break;
              case "display_settings":
                if (val.date_format) merged.date_format = val.date_format;
                if (val.number_format) merged.number_format = val.number_format;
                if (val.items_per_page) merged.items_per_page = val.items_per_page;
                break;
              case "profile_card_settings":
                if (val.borderColor) merged.profile_border_color = val.borderColor;
                if (val.borderStyle) merged.profile_border_style = val.borderStyle;
                if (val.borderWidth) merged.profile_border_width = val.borderWidth;
                if (val.glowEffect !== undefined) merged.profile_glow_effect = val.glowEffect;
                if (val.shadowIntensity) merged.profile_shadow_intensity = val.shadowIntensity;
                break;
            }
          }
          setSettings(merged);
        }
      } catch (err) {
        console.error("Error loading settings:", err);
      } finally {
        setLoading(false);
      }
    };

    loadSettings();
  }, []);

  const updateSetting = <K extends keyof SystemSettingsData>(key: K, value: SystemSettingsData[K]) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const settingsToSave = [
        {
          key: "general_settings",
          value: {
            app_name: settings.app_name,
            app_description: settings.app_description,
            currency: settings.currency,
          },
          description: "الإعدادات العامة للتطبيق",
        },
        {
          key: "regional_settings",
          value: {
            timezone: settings.timezone,
            language: settings.language,
          },
          description: "الإعدادات الإقليمية",
        },
        {
          key: "notification_settings",
          value: {
            email_notifications: settings.email_notifications,
            budget_alerts: settings.budget_alerts,
            expense_alerts: settings.expense_alerts,
            weekly_reports: settings.weekly_reports,
          },
          description: "إعدادات الإشعارات",
        },
        {
          key: "display_settings",
          value: {
            date_format: settings.date_format,
            number_format: settings.number_format,
            items_per_page: settings.items_per_page,
          },
          description: "إعدادات العرض",
        },
        {
          key: "profile_card_settings",
          value: {
            borderColor: settings.profile_border_color,
            borderStyle: settings.profile_border_style,
            borderWidth: settings.profile_border_width,
            glowEffect: settings.profile_glow_effect,
            shadowIntensity: settings.profile_shadow_intensity,
          },
          description: "إعدادات بطاقة الموظف",
        },
      ];

      for (const item of settingsToSave) {
        const { error } = await supabase
          .from("system_settings")
          .upsert(
            { key: item.key, value: item.value as any, description: item.description },
            { onConflict: "key" }
          );

        if (error) {
          console.error(`Error saving ${item.key}:`, error);
          toast.error(`خطأ في حفظ ${item.description}`);
          setSaving(false);
          return;
        }
      }

      // Also save profile card settings to localStorage for Sidebar compatibility
      localStorage.setItem("profileCardSettings", JSON.stringify({
        borderColor: settings.profile_border_color,
        borderStyle: settings.profile_border_style,
        borderWidth: settings.profile_border_width,
        glowEffect: settings.profile_glow_effect,
        shadowIntensity: settings.profile_shadow_intensity,
      }));
      window.dispatchEvent(new Event("profileSettingsUpdated"));

      toast.success("تم حفظ جميع الإعدادات بنجاح");
    } catch (err) {
      console.error("Error saving settings:", err);
      toast.error("حدث خطأ أثناء حفظ الإعدادات");
    } finally {
      setSaving(false);
    }
  };

  const canManage = hasPermission("manage_settings");

  return (
      <main className="flex-1 p-4 md:p-6">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-sm text-primary mb-6">
            <span className="cursor-pointer hover:underline" onClick={() => navigate("/")}>
              الرئيسية
            </span>
            <ArrowRight className="w-4 h-4" />
            <span className="cursor-pointer hover:underline" onClick={() => navigate("/settings")}>
              مركز الإعدادات
            </span>
            <ArrowRight className="w-4 h-4" />
            <span>إعدادات النظام</span>
          </div>

          <div className="flex items-center justify-between mb-6">
            <h1 className="text-2xl font-bold flex items-center gap-2 order-2">
              <Settings className="w-6 h-6" />
              إعدادات النظام
            </h1>
            {canManage && (
              <Button onClick={handleSave} disabled={saving || loading} className="order-1">
                {saving ? (
                  <Loader2 className="w-4 h-4 ml-2 animate-spin" />
                ) : (
                  <Save className="w-4 h-4 ml-2" />
                )}
                {saving ? "جاري الحفظ..." : "حفظ التغييرات"}
              </Button>
            )}
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
              <span className="mr-3 text-muted-foreground">جاري تحميل الإعدادات...</span>
            </div>
          ) : (
            <Tabs defaultValue="general" className="space-y-4" dir="rtl">
              <TabsList className="inline-grid grid-cols-4">
                <TabsTrigger value="general" className="flex items-center gap-2">
                  <Building className="w-4 h-4" />
                  عام
                </TabsTrigger>
                <TabsTrigger value="regional" className="flex items-center gap-2">
                  <Globe className="w-4 h-4" />
                  إقليمي
                </TabsTrigger>
                <TabsTrigger value="notifications" className="flex items-center gap-2">
                  <Bell className="w-4 h-4" />
                  الإشعارات
                </TabsTrigger>
                <TabsTrigger value="display" className="flex items-center gap-2">
                  <Palette className="w-4 h-4" />
                  العرض
                </TabsTrigger>
              </TabsList>

              <TabsContent value="general">
                <Card>
                  <CardHeader>
                    <CardTitle>الإعدادات العامة</CardTitle>
                    <CardDescription>إعدادات التطبيق الأساسية</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="grid gap-4 md:grid-cols-2" dir="rtl">
                      <div className="space-y-2 flex-1 min-w-[200px]">
                        <Label htmlFor="appName">اسم التطبيق</Label>
                        <Input
                          id="appName"
                          value={settings.app_name}
                          onChange={(e) => updateSetting("app_name", e.target.value)}
                          disabled={!canManage}
                        />
                      </div>
                      <div className="space-y-2 flex-1 min-w-[200px]">
                        <Label htmlFor="currency">العملة الافتراضية</Label>
                        <Select value={settings.currency} onValueChange={(v) => updateSetting("currency", v)} disabled={!canManage}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="SAR">ريال سعودي (SAR)</SelectItem>
                            <SelectItem value="AED">درهم إماراتي (AED)</SelectItem>
                            <SelectItem value="USD">دولار أمريكي (USD)</SelectItem>
                            <SelectItem value="EUR">يورو (EUR)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="appDescription">وصف التطبيق</Label>
                      <Textarea
                        id="appDescription"
                        value={settings.app_description}
                        onChange={(e) => updateSetting("app_description", e.target.value)}
                        rows={3}
                        disabled={!canManage}
                      />
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="regional">
                <Card>
                  <CardHeader>
                    <CardTitle>الإعدادات الإقليمية</CardTitle>
                    <CardDescription>إعدادات اللغة والمنطقة الزمنية</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="grid gap-4 md:grid-cols-2" dir="rtl">
                      <div className="space-y-2 flex-1 min-w-[200px]">
                        <Label htmlFor="language">اللغة</Label>
                        <Select value={settings.language} onValueChange={(v) => updateSetting("language", v)} disabled={!canManage}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="ar">العربية</SelectItem>
                            <SelectItem value="en">English</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2 flex-1 min-w-[200px]">
                        <Label htmlFor="timezone">المنطقة الزمنية</Label>
                        <Select value={settings.timezone} onValueChange={(v) => updateSetting("timezone", v)} disabled={!canManage}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Asia/Riyadh">الرياض (GMT+3)</SelectItem>
                            <SelectItem value="Asia/Dubai">دبي (GMT+4)</SelectItem>
                            <SelectItem value="Africa/Cairo">القاهرة (GMT+2)</SelectItem>
                            <SelectItem value="UTC">التوقيت العالمي (UTC)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="notifications">
                <Card>
                  <CardHeader>
                    <CardTitle>إعدادات الإشعارات</CardTitle>
                    <CardDescription>التحكم في الإشعارات والتنبيهات</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="flex items-center justify-between">
                      <div className="text-right">
                        <Label>إشعارات البريد الإلكتروني</Label>
                        <p className="text-sm text-muted-foreground">
                          استلام الإشعارات عبر البريد الإلكتروني
                        </p>
                      </div>
                      <Switch
                        checked={settings.email_notifications}
                        onCheckedChange={(v) => updateSetting("email_notifications", v)}
                        disabled={!canManage}
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="text-right">
                        <Label>تنبيهات الموازنة</Label>
                        <p className="text-sm text-muted-foreground">
                          تنبيه عند تجاوز الموازنة المحددة
                        </p>
                      </div>
                      <Switch
                        checked={settings.budget_alerts}
                        onCheckedChange={(v) => updateSetting("budget_alerts", v)}
                        disabled={!canManage}
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="text-right">
                        <Label>تنبيهات المصروفات</Label>
                        <p className="text-sm text-muted-foreground">
                          تنبيه عند وجود مصروفات كبيرة
                        </p>
                      </div>
                      <Switch
                        checked={settings.expense_alerts}
                        onCheckedChange={(v) => updateSetting("expense_alerts", v)}
                        disabled={!canManage}
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="text-right">
                        <Label>التقارير الأسبوعية</Label>
                        <p className="text-sm text-muted-foreground">
                          استلام تقرير أسبوعي بالبريد الإلكتروني
                        </p>
                      </div>
                      <Switch
                        checked={settings.weekly_reports}
                        onCheckedChange={(v) => updateSetting("weekly_reports", v)}
                        disabled={!canManage}
                      />
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="display">
                <div className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle>إعدادات العرض</CardTitle>
                      <CardDescription>تخصيص طريقة عرض البيانات</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      <div className="grid gap-4 md:grid-cols-3" dir="rtl">
                        <div className="space-y-2 flex-1 min-w-[200px]">
                          <Label htmlFor="numberFormat">صيغة الأرقام</Label>
                          <Select value={settings.number_format} onValueChange={(v) => updateSetting("number_format", v)} disabled={!canManage}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="1,234.56">1,234.56</SelectItem>
                              <SelectItem value="1.234,56">1.234,56</SelectItem>
                              <SelectItem value="1 234.56">1 234.56</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2 flex-1 min-w-[200px]">
                          <Label htmlFor="dateFormat">صيغة التاريخ</Label>
                          <Select value={settings.date_format} onValueChange={(v) => updateSetting("date_format", v)} disabled={!canManage}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="dd/MM/yyyy">18/01/2026</SelectItem>
                              <SelectItem value="MM/dd/yyyy">01/18/2026</SelectItem>
                              <SelectItem value="yyyy-MM-dd">2026-01-18</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2 flex-1 min-w-[200px]">
                          <Label htmlFor="itemsPerPage">عدد العناصر في الصفحة</Label>
                          <Select value={settings.items_per_page} onValueChange={(v) => updateSetting("items_per_page", v)} disabled={!canManage}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="10">10</SelectItem>
                              <SelectItem value="25">25</SelectItem>
                              <SelectItem value="50">50</SelectItem>
                              <SelectItem value="100">100</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Profile Card Customization */}
                  <Card>
                    <CardHeader>
                      <CardTitle>تخصيص بطاقة الموظف</CardTitle>
                      <CardDescription>التحكم في مظهر بطاقة الموظف في الشريط الجانبي</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      {/* Preview */}
                      <div className="flex justify-center p-4 bg-muted/30 rounded-xl">
                        <div
                          className="rounded-full p-1 shadow-lg transition-all duration-300"
                          style={{
                            background: settings.profile_border_style === "gradient"
                              ? `linear-gradient(135deg, ${settings.profile_border_color}, ${adjustColor(settings.profile_border_color, 30)}, ${settings.profile_border_color})`
                              : settings.profile_border_color,
                            boxShadow: settings.profile_glow_effect
                              ? `0 0 ${settings.profile_shadow_intensity === "light" ? "10px" : settings.profile_shadow_intensity === "medium" ? "20px" : "30px"} ${settings.profile_border_color}40`
                              : "none",
                            padding: `${settings.profile_border_width}px`,
                          }}
                        >
                          <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center">
                            <User className="w-10 h-10 text-muted-foreground" />
                          </div>
                        </div>
                      </div>

                      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                        <div className="space-y-2 flex-1 min-w-[200px]">
                          <Label htmlFor="profileBorderColor">لون الإطار</Label>
                          <div className="flex gap-2">
                            <Input
                              id="profileBorderColor"
                              type="color"
                              value={settings.profile_border_color}
                              onChange={(e) => updateSetting("profile_border_color", e.target.value)}
                              className="w-14 h-10 p-1 cursor-pointer"
                              disabled={!canManage}
                            />
                            <Input
                              value={settings.profile_border_color}
                              onChange={(e) => updateSetting("profile_border_color", e.target.value)}
                              className="flex-1"
                              placeholder="#10b981"
                              disabled={!canManage}
                            />
                          </div>
                        </div>
                        <div className="space-y-2 flex-1 min-w-[200px]">
                          <Label htmlFor="profileBorderStyle">نمط الإطار</Label>
                          <Select value={settings.profile_border_style} onValueChange={(v) => updateSetting("profile_border_style", v)} disabled={!canManage}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="gradient">تدرج لوني</SelectItem>
                              <SelectItem value="solid">لون موحد</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2 flex-1 min-w-[200px]">
                          <Label htmlFor="profileBorderWidth">سمك الإطار</Label>
                          <Select value={settings.profile_border_width} onValueChange={(v) => updateSetting("profile_border_width", v)} disabled={!canManage}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="1">رفيع (1px)</SelectItem>
                              <SelectItem value="2">متوسط (2px)</SelectItem>
                              <SelectItem value="3">سميك (3px)</SelectItem>
                              <SelectItem value="4">سميك جداً (4px)</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2 flex-1 min-w-[200px]">
                          <Label htmlFor="profileShadowIntensity">شدة الظل</Label>
                          <Select value={settings.profile_shadow_intensity} onValueChange={(v) => updateSetting("profile_shadow_intensity", v)} disabled={!canManage}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="light">خفيف</SelectItem>
                              <SelectItem value="medium">متوسط</SelectItem>
                              <SelectItem value="strong">قوي</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <div className="flex items-center justify-between flex-row-reverse">
                        <div className="text-right">
                          <Label>تأثير التوهج</Label>
                          <p className="text-sm text-muted-foreground">
                            إضافة توهج حول إطار الصورة
                          </p>
                        </div>
                        <Switch
                          checked={settings.profile_glow_effect}
                          onCheckedChange={(v) => updateSetting("profile_glow_effect", v)}
                          disabled={!canManage}
                        />
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
            </Tabs>
          )}
        </main>
  );
};

export default SystemSettings;
