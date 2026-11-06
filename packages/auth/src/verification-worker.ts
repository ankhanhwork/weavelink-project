import "server-only";
import { timingSafeEqual } from "node:crypto";
import { withMailerConnection } from "./database.ts";
import { failure, headers, originFor } from "./http.ts";
import { tokenHash } from "./security.ts";
import { verificationToken } from "./verification.ts";

export async function runVerificationWorker(request: Request): Promise<Response> {
  const secret=process.env.OUTBOX_WORKER_SECRET;
  if (!secret || !/^[a-f0-9]{64}$/.test(secret)) return failure(503,"MAIL_UNAVAILABLE","Email delivery is unavailable.");
  const supplied=request.headers.get("authorization")??"";
  const expected=`Bearer ${secret}`;
  if (Buffer.byteLength(supplied)!==Buffer.byteLength(expected) || !timingSafeEqual(Buffer.from(supplied),Buffer.from(expected))) {
    return failure(403,"ORIGIN_DENIED","This request is not allowed.");
  }
  const apiKey=process.env.RESEND_API_KEY, from=process.env.RESEND_FROM;
  if (!apiKey || !from) return failure(503,"MAIL_UNAVAILABLE","Email delivery is unavailable.");
  try {
    const origin=originFor("Customer");
    const result=await withMailerConnection(client=>client.query("select * from app_private.claim_verification_mail()"));
    const mail=result.rows[0];
    if (!mail) return Response.json({processed:0},{headers});
    let success=false;
    try {
      const token=verificationToken(mail.token_id);
      if (tokenHash(token)!==mail.token_hash) throw new Error("Verification token key mismatch");
      const link=`${origin}/verify-email#token=${token}`;
      const sent=await fetch("https://api.resend.com/emails",{
        method:"POST",signal:AbortSignal.timeout(10000),
        headers:{Authorization:`Bearer ${apiKey}`,"Content-Type":"application/json","Idempotency-Key":`verification/${mail.outbox_event_id}`},
        body:JSON.stringify({from,to:[mail.recipient],subject:"Verify your WeaveLink email",html:`<p>Confirm your email address:</p><p><a href="${link}">Verify email</a></p><p>This link expires in 24 hours.</p>`}),
      });
      success=sent.ok;
    } catch { success=false; }
    const finish=await withMailerConnection(client=>client.query("select app_private.finish_verification_mail($1,$2,$3) as finished",[mail.outbox_event_id,mail.lease_id,success]));
    if (!success || !finish.rows[0].finished) return failure(503,"MAIL_UNAVAILABLE","Email delivery is unavailable.");
    return Response.json({processed:1},{headers});
  } catch { return failure(503,"MAIL_UNAVAILABLE","Email delivery is unavailable."); }
}
