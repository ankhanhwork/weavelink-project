import type { ReactNode } from "react";
import { StaffShell } from "../staff-shell";
export default function ConsultantLayout({ children }: { children: ReactNode }) { return <StaffShell consultant>{children}</StaffShell>; }
