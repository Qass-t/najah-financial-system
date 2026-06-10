import { ReactNode, useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

type AppRole = "admin" | "manager" | "user" | "viewer";

interface ProtectedRouteProps {
  children: ReactNode;
  requiredPermission?: string;
  requiredRole?: AppRole | AppRole[];
  fallbackPath?: string;
}

const ProtectedRoute = ({
  children,
  requiredPermission,
  requiredRole,
  fallbackPath = "/",
}: ProtectedRouteProps) => {
  const { user, loading: authLoading } = useAuth();
  const location = useLocation();
  const [hasAccess, setHasAccess] = useState<boolean | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const checkAccess = async () => {
      if (!user) {
        setHasAccess(false);
        setChecking(false);
        return;
      }

      try {
        // Get user role
        const { data: userRoleData, error: roleError } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", user.id)
          .maybeSingle();

        if (roleError) {
          console.error("Error fetching user role:", roleError);
          setHasAccess(false);
          setChecking(false);
          return;
        }

        const userRole = userRoleData?.role as AppRole | null;

        // Admin always has access
        if (userRole === "admin") {
          setHasAccess(true);
          setChecking(false);
          return;
        }

        // Check required role
        if (requiredRole) {
          const roles = Array.isArray(requiredRole) ? requiredRole : [requiredRole];
          if (!userRole || !roles.includes(userRole)) {
            setHasAccess(false);
            setChecking(false);
            return;
          }
        }

        // Check required permission
        if (requiredPermission) {
          const { data: permissions, error: permError } = await supabase
            .from("role_permissions")
            .select("permission_id")
            .eq("role", userRole || "viewer");

          if (permError) {
            console.error("Error fetching permissions:", permError);
            setHasAccess(false);
            setChecking(false);
            return;
          }

          const hasPermission = permissions?.some(
            (p) => p.permission_id === requiredPermission
          );

          setHasAccess(hasPermission || false);
        } else {
          // No specific permission required, just needs to be authenticated
          setHasAccess(true);
        }
      } catch (error) {
        console.error("Error checking access:", error);
        setHasAccess(false);
      } finally {
        setChecking(false);
      }
    };

    if (!authLoading) {
      checkAccess();
    }
  }, [user, authLoading, requiredPermission, requiredRole]);

  // Show loading while checking auth or permissions
  if (authLoading || checking) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Not authenticated
  if (!user) {
    return <Navigate to="/auth" state={{ from: location }} replace />;
  }

  // No access
  if (!hasAccess) {
    toast.error("ليس لديك صلاحية للوصول إلى هذه الصفحة");
    return <Navigate to={fallbackPath} replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
