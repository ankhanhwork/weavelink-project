import type { BeforeSendEvent } from "@vercel/analytics/next";

const publicPages = new Set(["/", "/about", "/catalog", "/contact"]);
const productPage = /^\/products\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function filterStorefrontAnalyticsEvent(event: BeforeSendEvent): BeforeSendEvent | null {
  if (event.type !== "pageview") return null;

  const url = new URL(event.url);
  if (!publicPages.has(url.pathname) && !productPage.test(url.pathname)) return null;

  return { ...event, url: `${url.origin}${url.pathname}` };
}
