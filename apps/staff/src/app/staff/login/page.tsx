import { LoginForm } from "@weavelink/auth/login-form";
import Link from "next/link";

export default async function Login({ searchParams }: { searchParams: Promise<{ return_to?: string; reason?: string }> }) {
  const { return_to, reason } = await searchParams;
  return (
    <main className="staff-login">
      <aside className="login-hero" aria-hidden="true"><div className="login-wordmark">DONY</div><p className="login-hero-kicker">STAFF PORTAL</p><h2>Made-to-order operations in one place</h2><p>Orders, contracts, payments and production for the Dony team.</p><ul><li>Orders &amp; fulfilment</li><li>Contracts &amp; payments</li><li>Production planning &amp; analytics</li></ul></aside>
      <div className="login-card">
        <p className="login-kicker">STAFF PORTAL</p>
        <h1>Dony Staff Portal</h1>
        <p>Sign in to your staff account</p>
        {(reason === "expired" || reason === "unsaved") && (
          <div className="auth-error" role="alert">
            {reason === "unsaved"
              ? "Your session has ended. Your changes were not saved. Sign in again."
              : "Your session has ended. Sign in again."}
          </div>
        )}
        <LoginForm returnTo={return_to} />
        <p className="auth-forgot"><Link href="/staff/forgot-password">Forgot password?</Link></p>
      </div>
    </main>
  );
}
