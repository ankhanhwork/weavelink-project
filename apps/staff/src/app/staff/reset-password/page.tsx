import { ResetPasswordForm } from "@weavelink/auth/recovery-forms";
export default function StaffResetPasswordPage() {
  return <main className="staff-login"><div className="login-wordmark"><img className="staff-brand-mark" src="/brand/dony-mark.png" alt="" /><span>DONY<small>STAFF PORTAL</small></span></div><div className="login-card">
    <span className="staff-auth-accent" aria-hidden="true"/><h1>Set a new password</h1><p>Choose a strong password to secure your staff account.</p>
    <ResetPasswordForm portal="Staff" />
  </div></main>;
}
