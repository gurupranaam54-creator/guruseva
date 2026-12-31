import type { SangatEvent } from "./types";

// Ways to save a gathering in someone's own calendar.

const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]|\.\d{3}/g, "");

// The place and link are only present for people who are allowed to see them.
const whereOf = (event: SangatEvent) =>
  [event.venue, event.address].filter(Boolean).join(", ") || (event.meeting_url ?? "");
const notesOf = (event: SangatEvent) =>
  [event.description, event.meeting_url].filter(Boolean).join("\n\n");

export function googleCalendarUrl(event: SangatEvent): string {
  const query = new URLSearchParams({
    action: "TEMPLATE",
    text: event.title,
    dates: `${stamp(event.starts_at)}/${stamp(event.ends_at)}`,
    details: notesOf(event),
    location: whereOf(event),
  });
  return `https://calendar.google.com/calendar/render?${query}`;
}

const escapeText = (text: string) =>
  text.replace(/[\\;,]/g, (mark) => `\\${mark}`).replace(/\r?\n/g, "\\n");

/** An .ics file, which Apple Calendar and Outlook both open. */
export function calendarFile(event: SangatEvent, now = new Date().toISOString()): string {
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Guruji Sangat Portland//EN",
    "BEGIN:VEVENT",
    `UID:${event.id}@guruji-sangat-portland`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART:${stamp(event.starts_at)}`,
    `DTEND:${stamp(event.ends_at)}`,
    `SUMMARY:${escapeText(event.title)}`,
    `DESCRIPTION:${escapeText(notesOf(event))}`,
    `LOCATION:${escapeText(whereOf(event))}`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ]
    // The format allows 75 bytes in a line. Longer ones continue after a space.
    .map((line) => line.replace(/(.{18})(?=.)/gu, "$1\r\n "))
    .join("\r\n");
}

export function downloadCalendarFile(event: SangatEvent) {
  const url = URL.createObjectURL(new Blob([calendarFile(event)], { type: "text/calendar" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "gathering.ics";
  link.click();
  URL.revokeObjectURL(url);
}
