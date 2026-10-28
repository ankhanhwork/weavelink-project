import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AccountMenu } from "@weavelink/auth/account-menu";
import "./globals.css";

export const metadata: Metadata = {
  title: "WeaveLink | Staff CRM",
  description: "WeaveLink Dony staff portal.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body><header><a href="/">Dony Staff CRM</a><AccountMenu portal="Staff" /></header>{children}</body>
    </html>
  );
}
