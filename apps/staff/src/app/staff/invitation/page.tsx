import { AcceptInvitation } from "./accept";

export default function InvitationPage() {
  return <main className="staff-login">
    <div className="login-wordmark">DONY</div>
    <div className="login-card"><p className="login-kicker">STAFF PORTAL</p><h1>Accept your invitation</h1><AcceptInvitation /></div>
  </main>;
}
