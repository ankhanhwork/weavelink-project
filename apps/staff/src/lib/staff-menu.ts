export type StaffRole = "Sales" | "SalesAdmin" | "SystemAdmin";
type MenuLink = { href: string; label: string; icon: string; roles: StaffRole[] };
// Screen list actors: S27/S16/S36/S46/S47 Sales Admin; S28/S29 Sales (S29 also Sales Admin); S36 also assigned Sales; S48–S50 System Admin.
// The menu only hides links; every page and API still authorizes on the server.
export const staffLinks: MenuLink[] = [
  { href: "/admin/pipeline", label: "Sales pipeline", icon: "↗", roles: ["SalesAdmin"] },
  { href: "/consultant/pipeline", label: "My sales pipeline", icon: "↗", roles: ["Sales"] },
  { href: "/admin/design-requests", label: "Design requests", icon: "◇", roles: ["SalesAdmin"] },
  { href: "/consultant/design-workspace", label: "Design workspace", icon: "◇", roles: ["Sales"] },
  { href: "/admin/orders", label: "Orders", icon: "▤", roles: ["SalesAdmin", "Sales"] },
  { href: "/admin/contracts", label: "Contracts", icon: "▧", roles: ["SalesAdmin"] },
  { href: "/admin/payments", label: "Payments", icon: "▭", roles: ["SalesAdmin"] },
  { href: "/admin/production-planning", label: "Production planning", icon: "↳", roles: ["SalesAdmin"] },
  { href: "/admin/products", label: "Products", icon: "◈", roles: ["SalesAdmin"] },
  { href: "/admin/analytics", label: "Analytics", icon: "▦", roles: ["SalesAdmin"] },
  { href: "/system/staff", label: "Staff accounts", icon: "◉", roles: ["SystemAdmin"] },
  { href: "/system/configuration", label: "Configuration", icon: "⚙", roles: ["SystemAdmin"] },
  { href: "/system/logs", label: "System logs", icon: "≡", roles: ["SystemAdmin"] },
];
export const linksFor = (role: StaffRole | null) => role ? staffLinks.filter(l => l.roles.includes(role)) : [];
