import { expect, test } from "vitest";

import { calendarFile, googleCalendarUrl } from "./calendar";
import { daysAway } from "./format";
import type { SangatEvent } from "./types";

const event = {
  id: "1",
  title: "Satsang, with langar; all welcome",
  description: "Shabads\nShiv Puran",
  starts_at: "2027-01-05T01:40:00Z",
  ends_at: "2027-01-05T03:05:00Z",
  venue: null,
  address: null,
  meeting_url: null,
} as SangatEvent;

test("the calendar file keeps the time and survives commas and new lines", () => {
  const unfolded = calendarFile(event).replaceAll("\r\n ", "");
  expect(unfolded).toContain("DTSTART:20270105T014000Z\r\nDTEND:20270105T030500Z");
  expect(unfolded).toContain("SUMMARY:Satsang\\, with langar\\; all welcome");
  expect(unfolded).toContain("DESCRIPTION:Shabads\\nShiv Puran");
});

test("no line is longer than the format allows, even in Hindi", () => {
  const lines = calendarFile({ ...event, description: "ॐ नमः शिवाय ".repeat(30) }).split("\r\n");
  expect(Math.max(...lines.map((line) => new TextEncoder().encode(line).length))).toBeLessThanOrEqual(75);
});

test("the Google link carries the title and time", () => {
  const { searchParams } = new URL(googleCalendarUrl(event));
  expect(searchParams.get("text")).toBe(event.title);
  expect(searchParams.get("dates")).toBe("20270105T014000Z/20270105T030500Z");
});

test.each([
  ["2027-01-05T01:40:00Z", "Today"], // still Monday evening in Portland
  ["2027-01-06T01:40:00Z", "Tomorrow"],
  ["2027-01-12T01:40:00Z", "In 7 days"],
])("%s is %s", (iso, words) => {
  expect(daysAway(iso, "2027-01-04T20:00:00Z")).toBe(words);
});
