import {Breadcrumbs} from "../breadcrumbs";
import { ForgotPasswordForm } from "@weavelink/auth/recovery-forms";
export default function ForgotPasswordPage() {
  return <main className="store-auth-page"><Breadcrumbs trail={[["Sign in","/login"],["Forgot password"]]}/>
    <section className="store-auth-card" aria-labelledby="forgot-title"><span className="store-auth-accent" aria-hidden="true"/><p className="store-auth-kicker">WEAVELINK · STOREFRONT</p><h1 id="forgot-title">Forgot your password?</h1>
    <p>Enter your email address and we’ll send you a link to reset your password.</p><ForgotPasswordForm portal="Customer" />
    <a className="auth-back-link" href="/login">← Back to sign in</a><p className="auth-help-note">If an eligible account matches, a reset link will be sent. The link expires in 30 minutes and can only be used once.</p></section>
  </main>;
}
