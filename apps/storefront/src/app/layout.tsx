import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Inter } from "next/font/google";
import { AccountMenu } from "@weavelink/auth/account-menu";
import { StorefrontAnalytics } from "./storefront-analytics";
import Link from "next/link";
import { StoreNavigation } from "./store-navigation";
import { companyContacts, displayPhone } from "../lib/company-contacts";
import "./globals.css";
import "../../../../packages/auth/src/notification-panel.css";

const inter = Inter({ subsets: ["latin", "vietnamese"], variable: "--font-sans", display: "swap" });

export const metadata: Metadata = {
  title: "WeaveLink | Storefront",
  description: "Made-to-order garment manufacturing by Dony.",
  robots: { index: false, follow: false },
  referrer: "strict-origin",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body><header className="store-header"><Link className="store-brand" href="/" aria-label="Dony Garment Manufacturing home"><span className="brand-mark">D</span><span>DONY<small>GARMENT MANUFACTURING</small></span></Link><StoreNavigation /><AccountMenu portal="Customer" /></header>{children}<footer className="store-footer"><div className="footer-company"><Link className="store-brand" href="/" aria-label="Dony Garment Manufacturing home"><span className="brand-mark">D</span><span>DONY<small>GARMENT MANUFACTURING</small></span></Link><FooterContacts /></div><nav aria-label="Company information"><strong>About Dony</strong><Link href="/about">About Dony</Link><Link href="/catalog">Product catalog</Link><Link href="/contact">Contact us</Link></nav><nav aria-label="Contact"><strong>Contact</strong><FooterPhone /></nav><small className="footer-copyright">© 2026 DONY Garment Manufacturing Co., Ltd.<span>Made in Ho Chi Minh City, Vietnam</span></small></footer><StorefrontAnalytics /></body>
    </html>
  );
}

async function FooterContacts() {
  const { phone, address } = await companyContacts();
  return <><p>DONY Garment Manufacturing Co., Ltd.{address && <><br/>{address}</>}</p>{phone && <a href={`tel:${phone}`}>{displayPhone(phone)}</a>}</>;
}
async function FooterPhone() {
  const { phone } = await companyContacts();
  return phone ? <a href={`tel:${phone}`}>{displayPhone(phone)}</a> : null;
}
