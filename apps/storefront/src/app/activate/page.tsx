import { ActivateForm } from "./form";

export default function ActivatePage() {
  return <main className="store-auth-page">
    <section className="store-auth-card store-reset-card" aria-labelledby="activate-title"><span className="store-auth-accent" aria-hidden="true"/>
      <h1 id="activate-title">Activate your account</h1>
      <p>Dony created this account after you contacted us. Choose your own password to follow quotes, designs and orders. If you did not contact Dony, ignore the email.</p>
      <ActivateForm/>
    </section>
  </main>;
}
