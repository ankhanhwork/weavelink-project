const DAY = 86_400_000;
const LOCAL_OFFSET = 7 * 60 * 60 * 1000;

function dateValue(value: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error("INVALID_REPORTING_DATE");
  const parsed = Date.parse(`${value}T00:00:00Z`);
  if (!Number.isFinite(parsed) || new Date(parsed).toISOString().slice(0, 10) !== value) {
    throw new Error("INVALID_REPORTING_DATE");
  }
  return parsed;
}

const dateLabel = (value: number) => new Date(value).toISOString().slice(0, 10);

/** MFG-11 §5.7: calendar dates in Vietnam; API end dates are exclusive. */
export function reportingWindow(now: Date, input: { start_date?: string; end_date?: string } = {}) {
  if (!Number.isFinite(now.getTime())) throw new Error("INVALID_REPORTING_CLOCK");
  const today = dateValue(dateLabel(now.getTime() + LOCAL_OFFSET));
  const availableEnd = today + DAY;
  const end = new Date(availableEnd);
  const previousYear = end.getUTCFullYear() - 1;
  const month = end.getUTCMonth();
  const lastDay = new Date(Date.UTC(previousYear, month + 1, 0)).getUTCDate();
  const availableStart = Date.UTC(previousYear, month, Math.min(end.getUTCDate(), lastDay));
  if ((input.start_date === undefined) !== (input.end_date === undefined)) {
    throw new Error("REPORTING_RANGE_REQUIRES_BOTH_DATES");
  }
  const start = input.start_date === undefined ? availableEnd - 30 * DAY : dateValue(input.start_date);
  const finish = input.end_date === undefined ? availableEnd : dateValue(input.end_date);
  if (start < availableStart || start >= finish || finish > availableEnd || finish - start > 366 * DAY) {
    throw new Error("REPORTING_RANGE_OUT_OF_BOUNDS");
  }
  return {
    timezone: "Asia/Ho_Chi_Minh" as const,
    available_start: dateLabel(availableStart),
    available_end_exclusive: dateLabel(availableEnd),
    start_date: dateLabel(start),
    end_date: dateLabel(finish),
    start_at: new Date(start - LOCAL_OFFSET).toISOString(),
    end_at_exclusive: new Date(finish - LOCAL_OFFSET).toISOString(),
  };
}
