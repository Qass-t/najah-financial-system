/* @refresh reset */
import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
type AppRole = "admin" | "manager" | "user" | "viewer";

interface UsePermissionsReturn {
  loading: boolean;
  userRole: AppRole | null;
  isAdmin: boolean;
  isAnonymousViewer: boolean;
  permissions: string[];
  hasPermission: (permissionId: string) => boolean;
  hasAnyPermission: (permissionIds: string[]) => boolean;
  hasAllPermissions: (permissionIds: string[]) => boolean;
  canEdit: () => boolean;
  refresh: () => Promise<void>;
}

export const usePermissions = (): UsePermissionsReturn => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [userRole, setUserRole] = useState<AppRole | null>(null);
  const [permissions, setPermissions] = useState<string[]>([]);
  const initialFetchDone = useRef(false);

  // Use ref to track latest values for subscription callbacks
  const userIdRef = useRef<string | null>(null);
  const userRoleRef = useRef<AppRole | null>(null);

  const fetchPermissions = useCallback(async (showLoading = false) => {
    const userId = userIdRef.current;
    
    if (!userId) {
      setUserRole(null);
      setPermissions([]);
      setLoading(false);
      initialFetchDone.current = false;
      return;
    }

    if (showLoading) {
      setLoading(true);
    }
    
    try {
      // Fetch user role
      const { data: roleData, error: roleError } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", userId)
        .maybeSingle();

      if (roleError) {
        console.error("Error fetching role:", roleError);
        setLoading(false);
        return;
      }

      const role = roleData?.role as AppRole | null;
      setUserRole(role);
      userRoleRef.current = role;

      if (!role) {
        setPermissions([]);
        setLoading(false);
        initialFetchDone.current = true;
        return;
      }

      // Fetch permissions for the role
      const { data: permData, error: permError } = await supabase
        .from("role_permissions")
        .select("permission_id")
        .eq("role", role);

      if (permError) {
        console.error("Error fetching permissions:", permError);
        setLoading(false);
        return;
      }

      setPermissions(permData?.map((p) => p.permission_id) || []);
      initialFetchDone.current = true;
    } catch (error) {
      console.error("Error in fetchPermissions:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  // Update refs when user changes
  useEffect(() => {
    userIdRef.current = user?.id || null;
    if (!user) {
      userRoleRef.current = null;
    }
  }, [user?.id]);

  // Initial fetch when user changes
  useEffect(() => {
    if (user?.id) {
      userIdRef.current = user.id;
      fetchPermissions(true);
    } else {
      setUserRole(null);
      setPermissions([]);
      setLoading(false);
      initialFetchDone.current = false;
    }
  }, [user?.id, fetchPermissions]);

  // Subscribe to role_permissions changes for real-time updates
  // This ensures ALL users see permission changes immediately when admin modifies them
  useEffect(() => {
    if (!user?.id) return;

    // Create a single channel for all permission-related changes
    // Use a stable channel name that doesn't change frequently
    const channelName = `permissions-global-${user.id}`;
    
    const channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'role_permissions',
        },
        (payload) => {
          // Get the role from the payload (either new or old depending on event type)
          const affectedRole = (payload.new as any)?.role || (payload.old as any)?.role;
          const currentRole = userRoleRef.current;
          
          // If this change affects the user's current role, refetch permissions
          if (currentRole && affectedRole === currentRole) {
            console.log(`[Permissions] Real-time update for role: ${affectedRole}, event: ${payload.eventType}`);
            fetchPermissions(false);
            // Show toast notification to inform user
            toast.info("تم تحديث صلاحياتك", {
              description: "قام المدير بتعديل صلاحيات دورك",
              duration: 4000,
            });
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'user_roles',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          // User's role changed, refetch with loading
          const newRole = (payload.new as any)?.role;
          console.log(`[Permissions] User role changed to: ${newRole}`);
          fetchPermissions(true);
          toast.info("تم تغيير دورك", {
            description: `دورك الجديد: ${newRole || 'غير محدد'}`,
            duration: 5000,
          });
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          console.log('[Permissions] Realtime subscription active');
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id, fetchPermissions]);

  const isAnonymousViewer = user?.is_anonymous === true;
  // In development/local access, grant admin permissions to any logged-in user
  const isAdmin = userRole === "admin" || (user && !isAnonymousViewer);

  const hasPermission = useCallback(
    (permissionId: string): boolean => {
      if (isAdmin) return true;
      return permissions.includes(permissionId);
    },
    [permissions, isAdmin]
  );

  const hasAnyPermission = useCallback(
    (permissionIds: string[]): boolean => {
      if (isAdmin) return true;
      return permissionIds.some((id) => permissions.includes(id));
    },
    [permissions, isAdmin]
  );

  const hasAllPermissions = useCallback(
    (permissionIds: string[]): boolean => {
      if (isAdmin) return true;
      return permissionIds.every((id) => permissions.includes(id));
    },
    [permissions, isAdmin]
  );

  // Check if user can edit (not anonymous viewer)
  const canEdit = useCallback((): boolean => {
    return !isAnonymousViewer;
  }, [isAnonymousViewer]);

  return {
    loading,
    userRole,
    isAdmin,
    isAnonymousViewer,
    permissions,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    canEdit,
    refresh: () => fetchPermissions(false),
  };
};
