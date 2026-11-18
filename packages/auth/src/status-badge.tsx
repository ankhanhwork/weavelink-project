const done = /^(Completed|Succeeded|Signed|Settled|Active|Published|Delivered|Approved|Ready|Qualified|CLOSED_WON)$/;
const bad = /^(Cancelled|Failed|Voided|Overdue|Rejected|Suspended|Refunded|CLOSED_LOST|Superseded)$/;
const wait = /^(Awaiting|Pending|Due|Draft|Locked|Not )/;
const flow = /^(InProduction|Shipped|Confirmed|Sample|DigitalDesign|ScheduledOpen|UnderReview|ASSIGNED|CONTACTED|DESIGN_CONSULTATION|PROPOSAL|LEAD_IN|Requested)/;

export type StatusTone = "done" | "bad" | "wait" | "flow" | "plain";
export const statusTone = (status: string): StatusTone => done.test(status) ? "done" : bad.test(status) ? "bad" : wait.test(status) ? "wait" : flow.test(status) ? "flow" : "plain";

// The text stays the raw state code; the interface translator turns it into readable English or Vietnamese.
export function StatusBadge({ status }: { status: string }) {
  return <span className={`status-badge tone-${statusTone(status)}`}>{status}</span>;
}
