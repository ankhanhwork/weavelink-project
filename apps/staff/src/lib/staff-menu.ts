export type StaffRole = "Sales" | "SalesAdmin" | "SystemAdmin";
type MenuLink = { href: string; label: string; icon: NavIconName; roles: StaffRole[]; also?: string[] };
export type NavIconName = "pipeline" | "design" | "orders" | "contracts" | "payments" | "planning" | "products" | "analytics" | "staff" | "settings" | "logs";
// Screen list actors: S27/S16/S36/S46/S47 Sales Admin; S28/S29 Sales (S29 also Sales Admin); S36 also assigned Sales; S48–S50 System Admin.
// The menu only hides links; every page and API still authorizes on the server.
export const staffLinks: MenuLink[] = [
  { href: "/admin/pipeline", label: "Sales pipeline", icon: "pipeline", roles: ["SalesAdmin"] },
  { href: "/consultant/pipeline", label: "My sales pipeline", icon: "pipeline", roles: ["Sales"] },
  { href: "/admin/design-requests", label: "Design requests", icon: "design", roles: ["SalesAdmin"] },
  { href: "/consultant/design-workspace", label: "Design workspace", icon: "design", roles: ["Sales"] },
  // S46 is opened from the S36 toolbar, so it has no menu entry of its own; Orders stays highlighted there.
  { href: "/admin/orders", label: "Orders", icon: "orders", roles: ["SalesAdmin", "Sales"], also: ["/admin/production-planning"] },
  { href: "/admin/contracts", label: "Contracts", icon: "contracts", roles: ["SalesAdmin"] },
  { href: "/admin/payments", label: "Payments", icon: "payments", roles: ["SalesAdmin"] },
  { href: "/admin/products", label: "Products", icon: "products", roles: ["SalesAdmin"] },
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

const roleGroups = [
  { role: "SalesAdmin", label: "Sales Admin" },
  { role: "Sales", label: "Sales" },
  { role: "SystemAdmin", label: "System Admin" },
] as const;

export const groupsFor = (roles: readonly StaffRole[]) => roleGroups
  .filter(({ role }) => roles.includes(role))
  .map(group => ({ ...group, links: linksFor(group.role) }));
