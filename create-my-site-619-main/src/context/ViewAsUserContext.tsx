import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

interface ViewAsUser {
  id: string;
  user_id: string;
  full_name: string | null;
  email: string;
  role: string;
}

interface ViewAsUserContextType {
  viewAsUser: ViewAsUser | null;
  isViewingAsOther: boolean;
  exitViewAsMode: () => void;
  loading: boolean;
}

const ViewAsUserContext = createContext<ViewAsUserContextType | undefined>(undefined);

export const ViewAsUserProvider = ({ children }: { children: ReactNode }) => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [viewAsUser, setViewAsUser] = useState<ViewAsUser | null>(null);
  const [loading, setLoading] = useState(false);

  const viewAsUserId = searchParams.get("viewAs");

  useEffect(() => {
    const fetchViewAsUser = async () => {
      if (!viewAsUserId || !user) {
        setViewAsUser(null);
        return;
      }

      // Don't allow viewing as yourself
      if (viewAsUserId === user.id) {
        setViewAsUser(null);
        return;
      }

      setLoading(true);
      try {
        // Check if current user is admin
        const { data: roleData } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", user.id)
          .maybeSingle();

        if (roleData?.role !== "admin") {
          setViewAsUser(null);
          return;
        }

        // Fetch the user being viewed
        const { data: profile } = await supabase
          .from("profiles")
          .select("*")
          .eq("user_id", viewAsUserId)
          .maybeSingle();

        if (!profile) {
          setViewAsUser(null);
          return;
        }

        // Get role
        const { data: targetRole } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", viewAsUserId)
          .maybeSingle();

        // Get email from auth edge function
        let email = "-";
        try {
          const { data: authData } = await supabase.functions.invoke("get-users-auth-data");
          if (authData?.users) {
            const authUser = authData.users.find((u: any) => u.id === viewAsUserId);
            if (authUser) email = authUser.email;
          }
        } catch (e) {
          console.warn("Could not fetch email:", e);
        }

        setViewAsUser({
          id: profile.id,
          user_id: profile.user_id,
          full_name: profile.full_name,
          email,
          role: targetRole?.role || "user",
        });
      } catch (error) {
        console.error("Error fetching view-as user:", error);
        setViewAsUser(null);
      } finally {
        setLoading(false);
      }
    };

    fetchViewAsUser();
  }, [viewAsUserId, user]);

  const exitViewAsMode = () => {
    navigate("/settings/users");
  };

  const isViewingAsOther = !!viewAsUser;

  return (
    <ViewAsUserContext.Provider value={{ viewAsUser, isViewingAsOther, exitViewAsMode, loading }}>
      {children}
    </ViewAsUserContext.Provider>
  );
};

export const useViewAsUser = () => {
  const context = useContext(ViewAsUserContext);
  if (!context) {
    throw new Error("useViewAsUser must be used within a ViewAsUserProvider");
  }
  return context;
};
