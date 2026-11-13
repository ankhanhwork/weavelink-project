import { ResetPasswordForm } from "@weavelink/auth/recovery-forms";
export default function ResetPasswordPage() {
  return <main className="store-auth-page"><nav className="catalog-breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><span>Set a new password</span></nav>
    <section className="store-auth-card store-reset-card" aria-labelledby="reset-title"><span className="store-auth-accent" aria-hidden="true"/><h1 id="reset-title">Set a new password</h1>
    <p>Create a new password for your Dony account to continue accessing your orders and designs.</p><ResetPasswordForm portal="Customer"/><p className="auth-help-note">This reset link or 6-digit code is valid for 30 minutes and can only be used once.</p></section>
  </main>;
}
