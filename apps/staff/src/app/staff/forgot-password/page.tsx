import { ForgotPasswordForm } from "@weavelink/auth/recovery-forms";
export default function StaffForgotPasswordPage() {
  return <main className="staff-login"><div className="login-wordmark"><img className="staff-brand-mark" src="/brand/dony-mark.png" alt="" /><span>DONY<small>STAFF PORTAL</small></span></div><div className="login-card">
    <span className="staff-auth-accent" aria-hidden="true"/><h1>Reset your staff password</h1>
    <p>If your account is eligible, we will send a password reset link.</p><ForgotPasswordForm portal="Staff" />
    <a className="staff-store-link" href="/staff/login">← Back to staff sign in</a>
  </div></main>;
}
