import type { ReactNode } from "react";
import { StaffShell } from "../staff-shell";
export default function AdminLayout({ children }: { children: ReactNode }) { return <StaffShell>{children}</StaffShell>; }
