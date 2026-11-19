"use client";

import { Analytics } from "@vercel/analytics/next";
import { filterStorefrontAnalyticsEvent } from "../lib/web-analytics";

export function StorefrontAnalytics() {
  return <Analytics beforeSend={filterStorefrontAnalyticsEvent} />;
}
