import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface SidebarLink {
  id: string;
  title: string;
  url: string;
  icon: string | null;
  sort_order: number | null;
  is_active: boolean | null;
  description: string | null;
}

interface SidebarLinksContextType {
  links: SidebarLink[];
  loading: boolean;
  refetch: () => Promise<void>;
}

const SidebarLinksContext = createContext<SidebarLinksContextType | undefined>(undefined);

export const SidebarLinksProvider = ({ children }: { children: ReactNode }) => {
  const [links, setLinks] = useState<SidebarLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [initialized, setInitialized] = useState(false);

  const fetchLinks = async () => {
    try {
      const { data, error } = await supabase
        .from("sidebar_links")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true });

      if (error) throw error;
      setLinks(data || []);
    } catch (error) {
      console.error("Error fetching sidebar links:", error);
    } finally {
      setLoading(false);
      setInitialized(true);
    }
  };

  useEffect(() => {
    // Only fetch once on mount
    if (!initialized) {
      fetchLinks();
    }

    // Subscribe to realtime changes
    const channel = supabase
      .channel("sidebar_links_global")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "sidebar_links",
        },
        () => {
          fetchLinks();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [initialized]);

  return (
    <SidebarLinksContext.Provider value={{ links, loading, refetch: fetchLinks }}>
      {children}
    </SidebarLinksContext.Provider>
  );
};

export const useSidebarLinksContext = () => {
  const context = useContext(SidebarLinksContext);
  if (context === undefined) {
    throw new Error("useSidebarLinksContext must be used within a SidebarLinksProvider");
  }
  return context;
};
