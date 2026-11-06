import { LoginForm } from "@weavelink/auth/login-form";

export default async function Login({ searchParams }: { searchParams: Promise<{ return_to?: string }> }) {
  const { return_to } = await searchParams;
  return (
    <main className="staff-login">
      <div className="login-wordmark">DONY</div>
      <div className="login-card">
        <p className="login-kicker">STAFF PORTAL</p>
        <h1>Dony Staff Portal</h1>
        <p>Sign in to your staff account</p>
        <LoginForm returnTo={return_to} />
      </div>
    </main>
  );
}
