import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { LANG_COOKIE, toLang } from "@weavelink/auth/language";
import { StaffShell } from "../staff-shell";
export default async function ConsultantLayout({ children }: { children: ReactNode }) { return <StaffShell consultant lang={toLang((await cookies()).get(LANG_COOKIE)?.value)}>{children}</StaffShell>; }
