import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

export type AppRole = "admin" | "manager" | "user" | "viewer";

interface RolePermission {
  id: string;
  role: AppRole;
  permission_id: string;
}

interface RolePermissions {
  role: AppRole;
  roleLabel: string;
  permissions: string[];
}

const roleLabels: Record<AppRole, string> = {
  admin: "مدير النظام",
  manager: "مدير",
  user: "مستخدم",
  viewer: "مشاهد",
};

export const useRolePermissions = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [rolePermissions, setRolePermissions] = useState<RolePermissions[]>([]);
  const [userRole, setUserRole] = useState<AppRole | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user]);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch user's role
      const { data: userRoleData, error: userRoleError } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user?.id)
        .maybeSingle();

      if (userRoleError) throw userRoleError;
      
      const role = userRoleData?.role as AppRole | null;
      setUserRole(role);
      setIsAdmin(role === "admin");

      // Fetch all role permissions
      const { data: permissionsData, error: permissionsError } = await supabase
        .from("role_permissions")
        .select("*");

      if (permissionsError) throw permissionsError;

      // Group permissions by role
      const roles: AppRole[] = ["admin", "manager", "user", "viewer"];
      const grouped = roles.map((role) => ({
        role,
        roleLabel: roleLabels[role],
        permissions: (permissionsData as RolePermission[])
          .filter((p) => p.role === role)
          .map((p) => p.permission_id),
      }));

      setRolePermissions(grouped);
    } catch (error) {
      console.error("Error fetching role permissions:", error);
      toast.error("حدث خطأ أثناء جلب الصلاحيات");
    } finally {
      setLoading(false);
    }
  };

  const togglePermission = async (role: AppRole, permissionId: string) => {
    if (role === "admin") {
      toast.error("لا يمكن تعديل صلاحيات مدير النظام");
      return;
    }

    if (!isAdmin) {
      toast.error("لا تملك صلاحية تعديل الأدوار");
      return;
    }

    const roleData = rolePermissions.find((r) => r.role === role);
    if (!roleData) return;

    const hasPermission = roleData.permissions.includes(permissionId);

    try {
      if (hasPermission) {
        // Remove permission
        const { error } = await supabase
          .from("role_permissions")
          .delete()
          .eq("role", role)
          .eq("permission_id", permissionId);

        if (error) throw error;
      } else {
        // Add permission
        const { error } = await supabase
          .from("role_permissions")
          .insert({ role, permission_id: permissionId });

        if (error) throw error;
      }

      // Update local state
      setRolePermissions((prev) =>
        prev.map((r) => {
          if (r.role === role) {
            return {
              ...r,
              permissions: hasPermission
                ? r.permissions.filter((p) => p !== permissionId)
                : [...r.permissions, permissionId],
            };
          }
          return r;
        })
      );

      toast.success("تم تحديث الصلاحية بنجاح");
    } catch (error) {
      console.error("Error toggling permission:", error);
      toast.error("حدث خطأ أثناء تحديث الصلاحية");
    }
  };

  const hasPermission = (permissionId: string): boolean => {
    if (!userRole) return false;
    const roleData = rolePermissions.find((r) => r.role === userRole);
    return roleData?.permissions.includes(permissionId) || false;
  };

  return {
    loading,
    saving,
    rolePermissions,
    userRole,
    isAdmin,
    togglePermission,
    hasPermission,
    refresh: fetchData,
  };
};
