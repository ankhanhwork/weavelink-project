export type StaffRole = "Sales" | "SalesAdmin" | "SystemAdmin";
type MenuLink = { href: string; label: string; icon: NavIconName; roles: StaffRole[]; also?: string[] };
export type NavIconName = "pipeline" | "design" | "orders" | "contracts" | "payments" | "planning" | "products" | "analytics" | "staff" | "settings" | "logs";
// Screen list actors: S27/S16/S36/S46/S47 Sales Admin; S28/S29 Sales (S29 also Sales Admin); S36 also assigned Sales; S48–S50 System Admin.
// The menu only hides links; every page and API still authorizes on the server.
export const staffLinks: MenuLink[] = [
  { href: "/admin/pipeline", label: "Sales Pipeline", icon: "pipeline", roles: ["SalesAdmin"], also: ["/admin/orders", "/admin/design-requests", "/admin/payments"] },
  { href: "/consultant/pipeline", label: "Sales Pipeline", icon: "pipeline", roles: ["Sales"], also: ["/consultant/design-workspace"] },
  { href: "/admin/production-planning", label: "Production Planning", icon: "planning", roles: ["SalesAdmin"] },
  { href: "/admin/customers", label: "Customer", icon: "staff", roles: ["SalesAdmin"] },
  { href: "/consultant/customers", label: "Customers", icon: "staff", roles: ["Sales"] },
  { href: "/admin/contracts", label: "Contract", icon: "contracts", roles: ["SalesAdmin"] },
  { href: "/consultant/contracts", label: "Contracts", icon: "contracts", roles: ["Sales"] },
  { href: "/admin/products", label: "Product", icon: "products", roles: ["SalesAdmin"] },
  { href: "/consultant/products", label: "Product", icon: "products", roles: ["Sales"] },
  { href: "/admin/analytics", label: "Analytics", icon: "analytics", roles: ["SalesAdmin"] },
  { href: "/system/staff", label: "Staff accounts", icon: "staff", roles: ["SystemAdmin"] },
  { href: "/system/customers", label: "Customer accounts", icon: "staff", roles: ["SystemAdmin"] },
  { href: "/system/configuration", label: "Configuration", icon: "settings", roles: ["SystemAdmin"] },
  { href: "/system/logs", label: "System logs", icon: "logs", roles: ["SystemAdmin"] },
];
export const linksFor = (roles: StaffRole | readonly StaffRole[] | null) => {
  const grants = typeof roles === "string" ? [roles] : roles ?? [];
  return staffLinks.filter(link => link.roles.some(role => grants.includes(role)));
};

// short: the group name on the collapsed sidebar; "SA" alone could mean either admin role.
const roleGroups = [
  { role: "SalesAdmin", label: "Sales Admin", short: "S.Ad" },
  { role: "Sales", label: "Sales", short: "Sales" },
  { role: "SystemAdmin", label: "System Admin", short: "Sys.Ad" },
] as const;

export const groupsFor = (roles: readonly StaffRole[]) => roleGroups
  .filter(({ role }) => roles.includes(role))
  .map(group => ({ ...group, links: linksFor(group.role) }));
