import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { LoginForm } from "@weavelink/auth/login-form";
import { session } from "@weavelink/auth/server";
import { safeReturnTo } from "@weavelink/auth/security";

export const dynamic = "force-dynamic";

export default async function Login({ searchParams }: { searchParams: Promise<{ return_to?: string }> }) {
  const { return_to } = await searchParams;
  // QA #3: a valid session (checked on the server, not just a cookie) skips the form; a stale cookie still sees it.
  const cookie = (await cookies()).toString();
  if (cookie && (await session(new Request("http://storefront.invalid/api/auth/session", { headers: { cookie } }), "Customer")).ok)
    redirect(return_to ? safeReturnTo(return_to, "Customer") : "/");
  return (
    <main className="store-auth-page">
      <section className="store-auth-card" aria-labelledby="login-title">
        <span className="store-auth-accent" aria-hidden="true" />
        <p className="store-auth-kicker">WEAVELINK · STOREFRONT</p>
        <h1 id="login-title">Sign in</h1>
        <p>Sign in to your customer account.</p>
        <LoginForm returnTo={return_to} allowRegistration />
      </section>
    </main>
  );
}
