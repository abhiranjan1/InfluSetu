export type Role = "SUPER_ADMIN" | "AGENCY" | "BRAND" | "INFLUENCER";

export const DASHBOARD_PATH_BY_ROLE: Record<Role, string> = {
  SUPER_ADMIN: "/admin",
  AGENCY: "/agency",
  BRAND: "/brand",
  INFLUENCER: "/influencer",
};

export const ROLE_LABEL: Record<Role, string> = {
  SUPER_ADMIN: "Super Admin",
  AGENCY: "Agency",
  BRAND: "Brand",
  INFLUENCER: "Influencer",
};
