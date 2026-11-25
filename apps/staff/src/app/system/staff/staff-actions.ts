export type ApiError = { code: string; message: string; field_errors: Record<string, string>; request_id: string };
export const roleLabel: Record<string, string> = { Sales: "Sales", SalesAdmin: "Sales Admin", SystemAdmin: "System Admin" };

export async function call(url: string, method: string, body: unknown, idempotencyKey?: string) {
  const response = await fetch(url, { method, cache: "no-store", headers: { "Content-Type": "application/json", ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}) }, body: JSON.stringify(body) });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw (data?.error ?? { code: "UNAVAILABLE", message: "Request failed. Try again.", field_errors: {}, request_id: "" }) as ApiError;
  return data;
}

export function delivery(status?: string) {
  if (status === "Delivered") return "The invitation email was sent.";
  if (status === "Failed") return "The invitation was created but the email could not be sent. Use Resend invitation to retry.";
  return "The invitation is queued.";
}
