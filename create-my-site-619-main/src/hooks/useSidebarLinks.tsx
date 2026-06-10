import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface SidebarLink {
  id: string;
  title: string;
  url: string;
  icon: string | null;
  sort_order: number | null;
  is_active: boolean | null;
  parent_id: string | null;
}

export const useSidebarLinks = () => {
  const [links, setLinks] = useState<SidebarLink[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchLinks = async () => {
    try {
      const { data, error } = await supabase
        .from("sidebar_links")
        .select("*")
        .order("sort_order", { ascending: true });

      if (error) throw error;
      setLinks(data || []);
    } catch (error) {
      console.error("Error fetching sidebar links:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLinks();

    // Subscribe to realtime changes
    const channel = supabase
      .channel("sidebar_links_changes")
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
  }, []);

  const addLink = async (link: Omit<SidebarLink, "id">) => {
    try {
      const { data, error } = await supabase
        .from("sidebar_links")
        .insert(link)
        .select()
        .single();

      if (error) throw error;
      toast.success("تمت إضافة الرابط بنجاح");
      return data;
    } catch (error) {
      console.error("Error adding link:", error);
      toast.error("حدث خطأ أثناء إضافة الرابط");
      return null;
    }
  };

  const updateLink = async (id: string, updates: Partial<SidebarLink>) => {
    try {
      const { error } = await supabase
        .from("sidebar_links")
        .update(updates)
        .eq("id", id);

      if (error) throw error;
      toast.success("تم تحديث الرابط بنجاح");
      return true;
    } catch (error) {
      console.error("Error updating link:", error);
      toast.error("حدث خطأ أثناء تحديث الرابط");
      return false;
    }
  };

  const deleteLink = async (id: string) => {
    try {
      const { error } = await supabase
        .from("sidebar_links")
        .delete()
        .eq("id", id);

      if (error) throw error;
      toast.success("تم حذف الرابط بنجاح");
      return true;
    } catch (error) {
      console.error("Error deleting link:", error);
      toast.error("حدث خطأ أثناء حذف الرابط");
      return false;
    }
  };

  const toggleActive = async (id: string, isActive: boolean) => {
    return updateLink(id, { is_active: isActive });
  };

  const updateSortOrder = async (orderedIds: string[]) => {
    try {
      const updates = orderedIds.map((id, index) => ({
        id,
        sort_order: index + 1,
      }));

      for (const update of updates) {
        await supabase
          .from("sidebar_links")
          .update({ sort_order: update.sort_order })
          .eq("id", update.id);
      }

      return true;
    } catch (error) {
      console.error("Error updating sort order:", error);
      toast.error("حدث خطأ أثناء حفظ الترتيب");
      return false;
    }
  };

  return {
    links,
    setLinks,
    loading,
    addLink,
    updateLink,
    deleteLink,
    toggleActive,
    updateSortOrder,
    refetch: fetchLinks,
  };
};
