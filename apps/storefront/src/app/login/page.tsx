import { LoginForm } from "@weavelink/auth/login-form";

export default async function Login({ searchParams }: { searchParams: Promise<{ return_to?: string }> }) {
  const { return_to } = await searchParams;
  return (
    <main className="store-auth-page">
      <section className="store-auth-card" aria-labelledby="login-title">
        <span className="store-auth-accent" aria-hidden="true" />
        <p className="store-auth-kicker">WEAVELINK · STOREFRONT</p>
        <h1 id="login-title">Log In</h1>
        <p>Sign in to your customer account.</p>
        <LoginForm returnTo={return_to} allowRegistration />
      </section>
    </main>
  );
}
