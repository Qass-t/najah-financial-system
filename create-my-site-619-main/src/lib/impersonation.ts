export const ADMIN_RETURN_LINK_KEY = "admin_return_link";
export const ADMIN_INFO_KEY = "admin_impersonation_info";

export interface AdminInfo {
  email: string;
  name: string;
  timestamp: number;
}

// Helper functions for managing impersonation state.
// IMPORTANT: This is NOT used for security decisions; only UX (return link + banner).
export const saveAdminReturnLink = (link: string, adminInfo: AdminInfo) => {
  localStorage.setItem(ADMIN_RETURN_LINK_KEY, link);
  localStorage.setItem(ADMIN_INFO_KEY, JSON.stringify(adminInfo));
};

export const clearAdminReturnLink = () => {
  localStorage.removeItem(ADMIN_RETURN_LINK_KEY);
  localStorage.removeItem(ADMIN_INFO_KEY);
};

export const getAdminReturnLink = (): string | null => {
  return localStorage.getItem(ADMIN_RETURN_LINK_KEY);
};

export const getAdminInfo = (): AdminInfo | null => {
  const info = localStorage.getItem(ADMIN_INFO_KEY);
  if (!info) return null;
  try {
    return JSON.parse(info);
  } catch {
    return null;
  }
};
