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
      <body><header className="store-header"><a className="store-brand" href="/"><span className="brand-mark">W</span><span>WeaveLink<small>MADE TO ORDER</small></span></a><nav className="store-nav" aria-label="Main navigation"><a href="/">Home</a><a href="/catalog">Catalog</a><a href="/designs">My designs</a><a href="/orders">My orders</a><a href="/about">About Dony</a><a href="/contact">Contact</a></nav><AccountMenu portal="Customer" /></header>{children}<footer className="store-footer"><div><strong>WeaveLink · Dony</strong><p>Configurable garments, made to order.</p><small>Group B · DBIZ3 classroom demonstration</small></div><nav aria-label="Footer navigation"><a href="/">Home</a><a href="/catalog">Product catalog</a><a href="/orders">My orders</a><a href="/about">About Dony</a><a href="/contact">Contact</a></nav></footer></body>
    </html>
  );
}
