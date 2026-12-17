import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AccountMenu } from "@weavelink/auth/account-menu";
import Link from "next/link";
import { Plus_Jakarta_Sans } from "next/font/google";
import { cookies } from "next/headers";
import { LANG_COOKIE, toLang } from "@weavelink/auth/language";
import { AutoTranslate } from "@weavelink/auth/auto-translate";
import { staffViMessages } from "./staff-vi-messages";
import "./globals.css";
import "../../../../packages/auth/src/notification-panel.css";
import "../../../../packages/auth/src/status-badge.css";

const font = Plus_Jakarta_Sans({ subsets: ["latin", "vietnamese"], weight: ["400", "500", "600", "700", "800"], variable: "--font-sans-brand", display: "swap" });

export const metadata: Metadata = {
  title: "WeaveLink | Staff CRM",
  description: "WeaveLink Dony staff portal.",
  robots: { index: false, follow: false },
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const lang = toLang((await cookies()).get(LANG_COOKIE)?.value);
  return (
    <html lang={lang} className={font.variable}>
      <body><AutoTranslate lang={lang} messages={staffViMessages} /><header className="staff-header"><Link className="staff-brand" href="/"><img className="staff-brand-mark" src="/brand/dony-mark.png" alt="" /><span>DONY<small>STAFF PORTAL</small></span></Link><AccountMenu portal="Staff" /></header>{children}<Analytics /><SpeedInsights /></body>
    </html>
  );
}
