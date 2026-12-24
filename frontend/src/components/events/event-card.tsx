"use client";

import { CarIcon, HeartHandshakeIcon, MapPinIcon, UsersIcon, VideoIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { ReviewBadge } from "@/components/feedback";
import { ChoiceField } from "@/components/form";
import { Panel } from "@/components/site/section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { api, useAction, useMe } from "@/lib/api";
import { dayOf, longDate, monthOf, timeRange } from "@/lib/format";
import type { SangatEvent, SevaNeed } from "@/lib/types";

import { EditEventButton } from "./event-form";

export const KINDS = {
  satsang: "Satsang",
  group_prayer: "Group prayer",
  meeting: "Meeting",
} as const;
export const FORMATS = { online: "Online", in_person: "In person", hybrid: "In person & online" } as const;

const PARTY = Object.fromEntries(
  Array.from({ length: 10 }, (_, i) => [i + 1, i === 0 ? "Just me" : `${i + 1} people`]),
);

function Detail({ icon: Icon, children }: { icon: typeof MapPinIcon; children: React.ReactNode }) {
  return (
    <p className="flex gap-2.5">
      <Icon className="text-gold-ink mt-1 size-5 shrink-0" aria-hidden="true" />
      <span className="min-w-0 break-words">{children}</span>
    </p>
  );
}

function Rsvp({ event }: { event: SangatEvent }) {
  const [size, setSize] = useState(event.my_party_size ?? 1);
  const going = event.my_party_size !== null;
  const save = useAction(
    () => api(`/events/${event.id}/rsvp`, "PUT", { party_size: size }),
    { success: "Your place is saved. Jai Guruji!" },
  );
  const leave = useAction(() => api(`/events/${event.id}/rsvp`, "DELETE"), {
    success: "Your RSVP was removed.",
  });
  const busy = save.isPending || leave.isPending;
  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="w-40">
        <ChoiceField
          label="Who is coming?"
          options={PARTY}
          value={size}
          onChange={(e) => setSize(Number(e.target.value))}
        />
      </div>
      <Button disabled={busy || size === event.my_party_size} onClick={() => save.mutate()}>
        {going ? "Update" : "I will attend"}
      </Button>
      {going && (
        <Button variant="ghost" disabled={busy} onClick={() => leave.mutate()}>
          I can&apos;t come
        </Button>
      )}
    </div>
  );
}

function Seva({ need, open }: { need: SevaNeed; open: boolean }) {
  const full = need.people_signed_up >= need.people_needed;
  const toggle = useAction(
    () => api(`/seva/${need.id}/signup`, need.signed_up ? "DELETE" : "PUT", need.signed_up ? undefined : {}),
    { success: need.signed_up ? "You are no longer signed up." : "Thank you for your seva!" },
  );
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 border-t py-3 first:border-0">
      <div className="min-w-0">
        <p className="font-bold">
          {need.title}{" "}
          <span className="text-muted-foreground font-normal">
            · {need.people_signed_up} of {need.people_needed}
          </span>
        </p>
        {need.details && <p className="text-base">{need.details}</p>}
        {need.volunteers.length > 0 && (
          <p className="text-muted-foreground text-base">{need.volunteers.join(", ")}</p>
        )}
      </div>
      {open && (need.signed_up || !full) && (
        <Button
          size="sm"
          variant={need.signed_up ? "ghost" : "outline"}
          disabled={toggle.isPending}
          onClick={() => toggle.mutate()}
        >
          {need.signed_up ? "Withdraw" : "I can help"}
        </Button>
      )}
      {full && !need.signed_up && <Badge variant="secondary">Filled</Badge>}
    </li>
  );
}

export function EventCard({ event, past = false }: { event: SangatEvent; past?: boolean }) {
  const { isMember, isAdmin, user } = useMe();
  const open = isMember && !past && !event.cancelled && event.status === "approved";
  const cancel = useAction(() => api(`/events/${event.id}/cancel`, "POST"), {
    success: "The gathering was cancelled.",
  });

  return (
    <Panel className="grid gap-5 sm:grid-cols-[5.5rem_1fr]">
      <div
        aria-hidden="true"
        className="bg-lavender text-deep flex h-fit w-22 flex-col items-center rounded-xl py-3"
      >
        <span className="text-sm font-bold tracking-widest uppercase">
          {monthOf(event.starts_at)}
        </span>
        <span className="font-heading text-4xl font-semibold">{dayOf(event.starts_at)}</span>
      </div>

      <div className="grid min-w-0 gap-4">
        <div>
          <div className="mb-2 flex flex-wrap gap-2">
            <Badge variant="secondary">{KINDS[event.kind]}</Badge>
            <Badge variant="outline">{FORMATS[event.format]}</Badge>
            {event.cancelled && <Badge variant="destructive">Cancelled</Badge>}
            <ReviewBadge status={event.status} />
          </div>
          <h3 className="text-3xl">{event.title}</h3>
          <p className="mt-1 font-bold">
            {longDate(event.starts_at)} · {timeRange(event.starts_at, event.ends_at)}
          </p>
          {event.host_name && (
            <p className="text-muted-foreground text-base">Hosted by {event.host_name}</p>
          )}
        </div>

        {event.description && <p className="whitespace-pre-line">{event.description}</p>}

        {event.details_visible ? (
          <div className="grid gap-2">
            {(event.venue || event.address) && (
              <Detail icon={MapPinIcon}>
                {event.venue}
                {event.venue && event.address && <br />}
                {event.address && (
                  <a
                    className="underline underline-offset-4"
                    target="_blank"
                    rel="noopener noreferrer"
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(event.address)}`}
                  >
                    {event.address}
                  </a>
                )}
              </Detail>
            )}
            {event.parking_notes && <Detail icon={CarIcon}>{event.parking_notes}</Detail>}
            {event.meeting_url && !event.cancelled && !past && (
              <p>
                <Button
                  nativeButton={false}
                  className="bg-gold hover:bg-gold/85 text-[#37283b]"
                  render={<a href={event.meeting_url} target="_blank" rel="noopener noreferrer" />}
                >
                  <VideoIcon /> Join online
                </Button>
              </p>
            )}
          </div>
        ) : (
          !past &&
          !user && (
            <p className="bg-cream rounded-lg px-4 py-3">
              <Link href="/login" className="font-bold underline underline-offset-4">
                Sign in
              </Link>{" "}
              to see the location or online link, RSVP and offer seva.
            </p>
          )
        )}

        {event.attending_count > 0 && (
          <Detail icon={UsersIcon}>
            {event.attending_count} {event.attending_count === 1 ? "person" : "people"} coming
            {event.capacity && ` · room for ${event.capacity}`}
          </Detail>
        )}
        {open && <Rsvp key={event.my_party_size} event={event} />}

        {event.seva_needs.length > 0 && (
          <div>
            <h4 className="text-deep flex items-center gap-2 font-bold">
              <HeartHandshakeIcon className="text-gold-ink size-5" aria-hidden="true" /> Seva
            </h4>
            <ul>
              {event.seva_needs.map((need) => (
                <Seva key={need.id} need={need} open={open} />
              ))}
            </ul>
          </div>
        )}

        {event.can_manage && !past && !event.cancelled && (
          <div className="flex flex-wrap gap-2 border-t pt-4">
            {isAdmin && <EditEventButton event={event} />}
            <Button
              size="sm"
              variant="destructive"
              disabled={cancel.isPending}
              onClick={() => {
                if (window.confirm(`Cancel "${event.title}"? This cannot be undone.`))
                  cancel.mutate();
              }}
            >
              Cancel gathering
            </Button>
          </div>
        )}
      </div>
    </Panel>
  );
}
