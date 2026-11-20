import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { LANG_COOKIE, toLang } from "@weavelink/auth/language";
import { StaffShell } from "../staff-shell";
// Notifications use the same workspace shell (sidebar and toolbar) as every other Staff screen.
export default async function NotificationsLayout({ children }: { children: ReactNode }) { return <StaffShell lang={toLang((await cookies()).get(LANG_COOKIE)?.value)}>{children}</StaffShell>; }
