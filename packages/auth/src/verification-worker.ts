import "server-only";
import { withMailerConnection } from "./database.ts";
import { originFor } from "./http.ts";
import { tokenHash } from "./security.ts";
import { sendSupabaseInvitation } from "./supabase-auth.ts";
import { invitationToken } from "./verification.ts";

/** MFG-03 FR-003: one delivery attempt through Supabase Auth SMTP; the outcome is stored on the invitation for S48. */
export async function deliverStaffInvitation(invitationId: string): Promise<"Delivered"|"Failed"|"Pending"> {
  try {
    const mail=(await withMailerConnection(client=>client.query("select * from app_private.claim_staff_invitation_mail($1)",[invitationId]))).rows[0];
    if (!mail) return "Pending";
    let success=false;
    try {
      const token=invitationToken(mail.invitation_id);
      if (tokenHash(token)!==mail.token_hash) throw new Error("Invitation token key mismatch");
      // The app token rides in the query: Supabase appends its own session to the URL fragment.
      await sendSupabaseInvitation(mail.recipient,`${originFor("Staff")}/staff/invitation?token=${token}`);
      success=true;
    } catch { success=false; }
    await withMailerConnection(client=>client.query("select app_private.finish_staff_invitation_mail($1,$2,$3)",[mail.outbox_event_id,mail.lease_id,success]));
    return success?"Delivered":"Failed";
  } catch { return "Pending"; }
}
