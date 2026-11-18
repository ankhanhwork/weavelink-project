import { VerifyEmail } from "./verify-email";
export default function VerifyEmailPage() {
  return <main className="store-auth-page"><section className="store-auth-card" aria-labelledby="verify-title"><span className="store-auth-accent" aria-hidden="true" />
    <p className="store-auth-kicker">WEAVELINK · STOREFRONT</p><h1 id="verify-title">Verify email</h1><VerifyEmail /><p><a href="/login">Return to sign in</a></p></section></main>;
}
