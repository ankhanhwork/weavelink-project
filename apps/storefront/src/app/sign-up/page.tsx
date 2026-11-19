import { SignupForm } from "./signup-form";
export default function SignupPage() {
  return <main className="store-auth-page">
    <section className="store-auth-card" aria-labelledby="signup-title"><span className="store-auth-accent" aria-hidden="true" />
      <p className="store-auth-kicker">WEAVELINK · STOREFRONT</p><h1 id="signup-title">Sign Up</h1>
      <p>Create a customer account to start your made-to-order journey.</p><SignupForm />
      <p>Already have an account? <a href="/login">Sign in</a></p></section></main>;
}
