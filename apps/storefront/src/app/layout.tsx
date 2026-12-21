import { SpeedInsights } from "@vercel/speed-insights/next";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AccountMenu } from "@weavelink/auth/account-menu";
import { LANG_COOKIE, toLang } from "@weavelink/auth/language";
import { readSessionToken } from "@weavelink/auth/security";
import { LanguageToggle } from "@weavelink/auth/language-toggle";
import { AutoTranslate } from "@weavelink/auth/auto-translate";
import { cookies } from "next/headers";
import { StorefrontAnalytics } from "./storefront-analytics";
import Link from "next/link";
import { StoreNavigation } from "./store-navigation";
import { Copilot } from "./catalog/copilot";
import { companyContacts, displayPhone } from "../lib/company-contacts";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import "../../../../packages/auth/src/notification-panel.css";
import "../../../../packages/auth/src/status-badge.css";
import "./select.css";

const font = Plus_Jakarta_Sans({ subsets: ["latin", "vietnamese"], weight: ["400", "500", "600", "700", "800"], variable: "--font-sans-brand", display: "swap" });

export const metadata: Metadata = {
  title: "WeaveLink | Storefront",
  description: "Made-to-order garment manufacturing by Dony.",
  robots: { index: false, follow: false },
  referrer: "strict-origin",
};

// "Order" alone is the button on My designs; the shared dictionary has the noun Staff tables use.
const viMessages = { Order: "Đặt hàng" };

const footerText = {
  en: { about: "About Dony", catalog: "Product catalog", contactUs: "Contact us", contact: "Contact", made: "Made in Ho Chi Minh City, Vietnam" },
  vi: { about: "Về Dony", catalog: "Danh mục sản phẩm", contactUs: "Liên hệ với chúng tôi", contact: "Liên hệ", made: "Sản xuất tại TP. Hồ Chí Minh, Việt Nam" },
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const jar = await cookies(), lang = toLang(jar.get(LANG_COOKIE)?.value), signedIn = Boolean(readSessionToken(jar.toString(), "Customer")), t = footerText[lang];
  return (
    <html lang={lang} className={font.variable}>
      <body><AutoTranslate lang={lang} messages={viMessages} /><header className="store-header"><Link className="store-brand" href="/" aria-label="Dony Garment Manufacturing home"><img className="brand-mark" src="/brand/dony-mark.png" alt="" /><span>DONY<small>GARMENT MANUFACTURING</small></span></Link><StoreNavigation lang={lang} signedIn={signedIn} /><LanguageToggle lang={lang} /><AccountMenu portal="Customer" /></header>{children}<footer className="store-footer"><div className="footer-company"><Link className="store-brand" href="/" aria-label="Dony Garment Manufacturing home"><img className="brand-mark" src="/brand/dony-mark.png" alt="" /><span>DONY<small>GARMENT MANUFACTURING</small></span></Link><FooterContacts /></div><nav aria-label="Company information"><strong>{t.about}</strong><Link href="/catalog">{t.catalog}</Link><Link href="/contact">{t.contactUs}</Link></nav><nav aria-label="Contact"><strong>{t.contact}</strong><FooterPhone /></nav><small className="footer-copyright">© 2026 DONY Garment Manufacturing Co., Ltd.<span>{t.made}</span></small></footer><Copilot language={lang} /><StorefrontAnalytics /><SpeedInsights /></body>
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
