import { LoginForm } from "@weavelink/auth/login-form";

export default async function Login({ searchParams }: { searchParams: Promise<{ return_to?: string }> }) {
  const { return_to } = await searchParams;
  return (
    <main>
      <p className="eyebrow">WEAVELINK · STOREFRONT</p>
      <h1>Log In</h1>
      <p>Sign in to your customer account.</p>
      <LoginForm returnTo={return_to} allowRegistration />
    </main>
  );
}
