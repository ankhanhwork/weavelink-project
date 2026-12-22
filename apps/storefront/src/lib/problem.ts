/** Shown when the connection drops: nobody knows whether the server got the request, and a retry is safe (BUG-41). */
export const LOST_CONNECTION="The connection was lost, so we don't know if this went through. What you entered is still here. Check your connection and try again.";
/** The text a Customer reads for a failed request. fetch() rejects with a TypeError when there is no answer at all. */
export const problemText=(error:unknown,otherwise:string)=>error instanceof TypeError?LOST_CONNECTION:error instanceof Error&&error.message?error.message:otherwise;
/** The Customer's session ended while a form was open (BUG-39). */
export const sessionEnded=(message:string)=>message.startsWith("AUTHENTICATION_REQUIRED")||message.startsWith("Your session has ended");
