import { SignupForm } from "./signup-form";
export default function SignupPage() {
  return <main><p className="eyebrow">WEAVELINK · STOREFRONT</p><h1>Sign Up</h1>
    <p>Create a customer account to start your made-to-order journey.</p><SignupForm />
    <p>Already have an account? <a href="/login">Sign in</a></p></main>;
}
