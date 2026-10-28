import { LoginForm } from "@weavelink/auth/login-form";

export default async function Login({ searchParams }: { searchParams: Promise<{ return_to?: string }> }) {
  const { return_to } = await searchParams;
  return (
    <main>
      <p className="eyebrow">WEAVELINK · DONY STAFF</p>
      <h1>Dony Staff Portal</h1>
      <p>Sign in with your Dony employee account.</p>
      <LoginForm returnTo={return_to} />
    </main>
  );
}
