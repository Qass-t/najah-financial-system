import { useState, useEffect } from "react";
import { useViewAsUser } from "@/context/ViewAsUserContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { X, Eye, User, ChevronDown, Users, Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { saveAdminReturnLink } from "@/lib/impersonation";

interface UserOption {
  user_id: string;
  full_name: string | null;
  avatar_url: string | null;
  role: string;
  is_active: boolean;
}

const roleLabels: Record<string, string> = {
  admin: "مدير النظام",
  manager: "مدير",
  user: "مستخدم",
  viewer: "مشاهد",
};

const ViewAsUserBanner = () => {
  const { user } = useAuth();
  const { viewAsUser, isViewingAsOther, exitViewAsMode, loading } = useViewAsUser();
  const [users, setUsers] = useState<UserOption[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [switchingToUserId, setSwitchingToUserId] = useState<string | null>(null);

  useEffect(() => {
    if (isViewingAsOther) {
      fetchUsers();
    }
  }, [isViewingAsOther]);

  const fetchUsers = async () => {
    setLoadingUsers(true);
    try {
      // Fetch profiles
      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, full_name, avatar_url, is_active")
        .eq("is_active", true)
        .order("full_name");

      // Fetch roles
      const { data: roles } = await supabase
        .from("user_roles")
        .select("user_id, role");

      const usersWithRoles: UserOption[] = (profiles || [])
        .filter((p) => p.user_id !== user?.id) // Exclude current admin
        .map((profile) => {
          const userRole = roles?.find((r) => r.user_id === profile.user_id);
          return {
            user_id: profile.user_id,
            full_name: profile.full_name,
            avatar_url: profile.avatar_url,
            role: userRole?.role || "user",
            is_active: profile.is_active,
          };
        });

      setUsers(usersWithRoles);
    } catch (error) {
      console.error("Error fetching users:", error);
    } finally {
      setLoadingUsers(false);
    }
  };

  const switchToUser = async (userId: string) => {
    try {
      setSwitchingToUserId(userId);
      toast.message("جارٍ فتح الحساب...");
      const { data, error } = await supabase.functions.invoke("impersonate-user", {
        body: {
          userId,
          redirectTo: `${window.location.origin}/auth/callback`,
          generateReturnLink: true,
        },
      });

      if (error) throw error;
      if (!data?.action_link) throw new Error("Missing action_link");

      // Save admin return link before switching (so the target session can go back)
      if (data.admin_return_link) {
        const meta = (user?.user_metadata as any) || {};
        saveAdminReturnLink(data.admin_return_link, {
          email: user?.email || "",
          name: meta.full_name || "المدير",
          timestamp: Date.now(),
        });
      }

      window.location.href = data.action_link;
    } catch (err: any) {
      console.error("Error switching user:", err);
      toast.error(err?.message || "تعذر الدخول لحساب المستخدم");
    } finally {
      setSwitchingToUserId(null);
    }
  };

  const getInitials = (name: string | null) => {
    if (!name) return "?";
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .substring(0, 2)
      .toUpperCase();
  };

  if (!isViewingAsOther || loading) {
    return null;
  }

  return (
    <div className="bg-amber-500 text-amber-950 px-4 py-2 flex items-center justify-between gap-4 sticky top-0 z-50 shadow-md">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 bg-amber-600/30 px-3 py-1 rounded-full">
          <Eye className="w-4 h-4" />
          <span className="font-medium text-sm">وضع المعاينة</span>
        </div>
        
        {/* User Switcher Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className="bg-amber-600/20 hover:bg-amber-600/40 text-amber-950 gap-2 h-8"
            >
              <User className="w-4 h-4" />
              <span className="font-medium">
                {viewAsUser?.full_name || "بدون اسم"}
              </span>
              <span className="text-amber-800 text-sm">
                ({roleLabels[viewAsUser?.role || "user"]})
              </span>
              <ChevronDown className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-64">
            <DropdownMenuLabel className="flex items-center gap-2">
              <Users className="w-4 h-4" />
              التبديل لمستخدم آخر
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {loadingUsers ? (
              <div className="flex items-center justify-center py-4">
                <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
              </div>
            ) : users.length === 0 ? (
              <div className="text-center py-4 text-sm text-muted-foreground">
                لا يوجد مستخدمين نشطين آخرين
              </div>
            ) : (
              users.map((u) => (
                <DropdownMenuItem
                  key={u.user_id}
                  onClick={() => switchToUser(u.user_id)}
                  disabled={switchingToUserId === u.user_id}
                  className={`flex items-center gap-3 cursor-pointer ${
                    u.user_id === viewAsUser?.user_id ? "bg-accent" : ""
                  }`}
                >
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={u.avatar_url || undefined} />
                    <AvatarFallback className="bg-primary/10 text-primary text-xs">
                      {getInitials(u.full_name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">
                      {u.full_name || "بدون اسم"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {roleLabels[u.role]}
                    </p>
                  </div>
                  {u.user_id === viewAsUser?.user_id && (
                    <div className="w-2 h-2 rounded-full bg-primary" />
                  )}
                  {switchingToUserId === u.user_id && (
                    <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                  )}
                </DropdownMenuItem>
              ))
            )}
          </DropdownMenuContent>
        </DropdownMenu>

        <span className="text-amber-800 text-sm hidden sm:inline" dir="ltr">
          • {viewAsUser?.email}
        </span>
      </div>
      <Button
        variant="secondary"
        size="sm"
        onClick={exitViewAsMode}
        className="bg-white hover:bg-amber-100 text-amber-900 gap-2"
      >
        <X className="w-4 h-4" />
        <span className="hidden sm:inline">الخروج من وضع المعاينة</span>
        <span className="sm:hidden">خروج</span>
      </Button>
    </div>
  );
};

export default ViewAsUserBanner;
