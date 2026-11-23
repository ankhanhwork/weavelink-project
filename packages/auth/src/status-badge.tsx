// Each lifecycle group gets its own colour so statuses are easy to tell apart and scan for.
const done = /^(Completed|Succeeded|Signed|Settled|Active|Published|Approved|Accepted|Ready|Qualified|QUALIFIED|CLOSED_WON|Started)$/;
const bad = /^(Cancelled|Failed|Voided|Overdue|Rejected|Suspended|CLOSED_LOST)$/;
const muted = /^(Superseded|Archived|Refunded|Hidden|Released|Expired|Deleted)$/;
const ship = /^(Shipped|Delivered|SampleShipped)/;
const wait = /^(Awaiting|Pending|Due|Draft|Not |FeeProposed|Requested)/;
const review = /^(Submitted|UnderReview|DigitalDesign|Sample|DESIGN_CONSULTATION|PROPOSAL|LEAD_IN)/;
const flow = /^(InProduction|InProgress|Confirmed|ScheduledOpen|Locked|Assigned|ASSIGNED|CONTACTED|Processing)/;

export type StatusTone = "done" | "bad" | "muted" | "ship" | "wait" | "review" | "flow" | "plain";
export const statusTone = (status: string): StatusTone =>
  done.test(status) ? "done" : bad.test(status) ? "bad" : muted.test(status) ? "muted" : ship.test(status) ? "ship"
  : wait.test(status) ? "wait" : review.test(status) ? "review" : flow.test(status) ? "flow" : "plain";

// The text stays the raw state code; the interface translator turns it into readable English or Vietnamese.
export function StatusBadge({ status }: { status: string }) {
  return <span className={`status-badge tone-${statusTone(status)}`}>{status}</span>;
}
