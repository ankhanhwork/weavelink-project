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
      <body><header className="store-header"><a className="store-brand" href="/"><span className="brand-mark">W</span><span>WeaveLink<small>MADE TO ORDER</small></span></a><nav className="store-nav" aria-label="Main navigation"><a href="/">Home</a><a href="/catalog">Catalog</a></nav><AccountMenu portal="Customer" /></header>{children}</body>
    </html>
  );
}
