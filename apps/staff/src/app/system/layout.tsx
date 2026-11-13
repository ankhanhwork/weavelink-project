import type { ReactNode } from "react";
import { StaffShell } from "../staff-shell";
export default function SystemLayout({ children }: { children: ReactNode }) { return <StaffShell>{children}</StaffShell>; }
