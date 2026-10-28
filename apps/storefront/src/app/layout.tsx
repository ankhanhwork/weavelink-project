import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AccountMenu } from "@weavelink/auth/account-menu";
import "./globals.css";

export const metadata: Metadata = {
  title: "WeaveLink | Storefront",
  description: "WeaveLink customer storefront.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body><header><a href="/">WeaveLink</a><AccountMenu portal="Customer" /></header>{children}</body>
    </html>
  );
}
