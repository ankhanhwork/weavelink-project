import type { Instrumentation } from "next";

export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") (await import("@weavelink/auth/metrics")).startTelemetry("storefront");
}
export const onRequestError: Instrumentation.onRequestError = async (error, _request, context) => {
  if (process.env.NEXT_RUNTIME === "nodejs") (await import("@weavelink/auth/metrics")).logServerError(error, context.routePath);
};
