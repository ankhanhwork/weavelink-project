import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AccountMenu } from "@weavelink/auth/account-menu";
import Link from "next/link";
import { StoreNavigation } from "./store-navigation";
import "./globals.css";
import "../../../../packages/auth/src/notification-panel.css";

export const metadata: Metadata = {
  title: "WeaveLink | Storefront",
  description: "Made-to-order garment manufacturing by Dony.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body><header className="store-header"><Link className="store-brand" href="/" aria-label="Dony Garment Manufacturing home"><span className="brand-mark">D</span><span>DONY<small>GARMENT MANUFACTURING</small></span></Link><StoreNavigation /><AccountMenu portal="Customer" /></header>{children}<footer className="store-footer"><div className="footer-company"><Link className="store-brand" href="/" aria-label="Dony Garment Manufacturing home"><span className="brand-mark">D</span><span>DONY<small>GARMENT MANUFACTURING</small></span></Link><p>DONY Garment Manufacturing Co., Ltd.<br/>C2/1F Quách Điêu, Vĩnh Lộc A,<br/>Bình Chánh, TP. Hồ Chí Minh</p><a href="tel:+84901893234">090 189 3234</a></div><nav aria-label="Company information"><strong>About Dony</strong><Link href="/about">About Dony</Link><Link href="/catalog">Product catalog</Link><Link href="/contact">Contact us</Link></nav><nav aria-label="Contact"><strong>Contact</strong><a href="tel:+84901893234">090 189 3234</a></nav><small className="footer-copyright">© 2026 DONY Garment Manufacturing Co., Ltd.<span>Made in Ho Chi Minh City, Vietnam</span></small></footer></body>
    </html>
  );
}
