// The Sangat meets in Portland, so times are always shown and entered in Pacific Time,
// even when someone opens the site from another part of the world.
const ZONE = "America/Los_Angeles";

const format = (options: Intl.DateTimeFormatOptions) => {
  const formatter = new Intl.DateTimeFormat("en-US", { timeZone: ZONE, ...options });
  return (iso: string) => formatter.format(new Date(iso));
};

export const longDate = format({ weekday: "long", month: "long", day: "numeric" });
export const shortDate = format({ month: "short", day: "numeric", year: "numeric" });
export const monthOf = format({ month: "short" });
export const dayOf = format({ day: "numeric" });
const clock = format({ hour: "numeric", minute: "2-digit" });

export const timeRange = (start: string, end: string) =>
  `${clock(start)} – ${clock(end)} Pacific`;

export const dollars = (cents: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);

const parts = new Intl.DateTimeFormat("en-CA", {
  timeZone: ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** An instant as the value of a datetime-local input, in Pacific Time. */
export function toPacificInput(iso: string): string {
  const p = Object.fromEntries(parts.formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

/** The reverse: read a datetime-local value as Pacific Time. */
export function fromPacificInput(local: string): string {
  const asUtc = Date.parse(`${local}:00Z`);
  let instant = asUtc;
  // Twice, because the offset at the first guess can differ across a clock change.
  for (let i = 0; i < 2; i++) {
    const shown = Date.parse(`${toPacificInput(new Date(instant).toISOString())}:00Z`);
    instant += asUtc - shown;
  }
  return new Date(instant).toISOString();
}

/** The Portland day an instant falls on, such as "2027-01-04". */
export const pacificDay = (iso: string) => toPacificInput(iso).slice(0, 10);

/** "Today", "Tomorrow" or "In 5 days", counted in Portland days. */
export function daysAway(iso: string, now = new Date().toISOString()): string {
  const days = Math.round((Date.parse(pacificDay(iso)) - Date.parse(pacificDay(now))) / 86_400_000);
  if (days <= 0) return "Today";
  return days === 1 ? "Tomorrow" : `In ${days} days`;
}
