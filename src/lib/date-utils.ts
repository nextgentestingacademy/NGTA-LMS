/**
 * Calendar-month date utilities for scheduling rules (INS-05 & INS-07).
 * Uses Asia/Kolkata (IST, UTC+05:30) as default application timezone.
 */

export const DEFAULT_APP_TIMEZONE = "Asia/Kolkata";

/**
 * Adds exactly `months` calendar months, clamping day-of-month to the target month's last day
 * (e.g., Jan 31 + 1 month -> Feb 28/29; Dec 15 + 1 month -> Jan 15).
 */
export function addCalendarMonths(baseDate: Date, months: number): Date {
  const result = new Date(baseDate.getTime());
  const originalDay = result.getDate();
  result.setDate(1);
  result.setMonth(result.getMonth() + months);
  const lastDayOfTargetMonth = new Date(
    result.getFullYear(),
    result.getMonth() + 1,
    0
  ).getDate();
  result.setDate(Math.min(originalDay, lastDayOfTargetMonth));
  return result;
}

/**
 * Returns YYYY-MM-DD in the given IANA timezone (default Asia/Kolkata).
 */
export function toDateKeyInTimezone(date: Date, timeZone = DEFAULT_APP_TIMEZONE): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/**
 * Checks whether a target workshop start date is within [now, now + 1 calendar month] in Asia/Kolkata.
 */
export function isWithinOneCalendarMonth(
  target: Date,
  now = new Date(),
  timeZone = DEFAULT_APP_TIMEZONE
): { ok: boolean; reason?: string; maxDateKey: string } {
  const targetKey = toDateKeyInTimezone(target, timeZone);
  const todayKey = toDateKeyInTimezone(now, timeZone);
  const maxDate = addCalendarMonths(now, 1);
  const maxDateKey = toDateKeyInTimezone(maxDate, timeZone);

  if (target.getTime() < now.getTime() - 60_000) {
    return {
      ok: false,
      reason: "Workshop start date/time cannot be in the past.",
      maxDateKey,
    };
  }
  if (targetKey < todayKey) {
    return {
      ok: false,
      reason: "Workshop date cannot be before today.",
      maxDateKey,
    };
  }
  if (targetKey > maxDateKey) {
    return {
      ok: false,
      reason: `Workshops can only be scheduled up to one calendar month in advance (on or before ${maxDateKey}, ${timeZone}).`,
      maxDateKey,
    };
  }
  return { ok: true, maxDateKey };
}
