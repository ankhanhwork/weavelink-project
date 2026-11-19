import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Inter } from "next/font/google";
import { AccountMenu } from "@weavelink/auth/account-menu";
import Link from "next/link";
import "./globals.css";
import "../../../../packages/auth/src/notification-panel.css";

const inter = Inter({ subsets: ["latin", "vietnamese"], variable: "--font-sans", display: "swap" });

export const metadata: Metadata = {
  title: "WeaveLink | Staff CRM",
  description: "WeaveLink Dony staff portal.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body><header className="staff-header"><Link className="staff-brand" href="/"><span className="staff-brand-mark">D</span><span>DONY<small>STAFF PORTAL</small></span></Link><nav className="staff-nav"><Link href="/admin/orders">Orders</Link><Link href="/admin/design-requests">Design requests</Link><Link href="/admin/products">Products</Link></nav><AccountMenu portal="Staff" /></header>{children}</body>
    </html>
  );
}
