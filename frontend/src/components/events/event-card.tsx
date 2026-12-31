"use client";

import {
  CalendarPlusIcon,
  CarIcon,
  ChevronDownIcon,
  MapPinIcon,
  UsersIcon,
  VideoIcon,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { ConfirmButton } from "@/components/confirm-button";
import { ReviewBadge } from "@/components/feedback";
import { ChoiceField } from "@/components/form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { api, useAction, useMe } from "@/lib/api";
import { downloadCalendarFile, googleCalendarUrl } from "@/lib/calendar";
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

/** The day at a glance. Hidden from screen readers, which hear the full date instead. */
export function DateTile({ iso }: { iso: string }) {
  return (
    <span
      aria-hidden="true"
      className="bg-secondary grid size-14 shrink-0 place-content-center rounded-lg text-center leading-none"
    >
      <span className="text-primary text-xs font-medium">{monthOf(iso)}</span>
      <span className="mt-1 text-xl font-semibold tabular-nums">{dayOf(iso)}</span>
    </span>
  );
}

function Detail({ icon: Icon, children }: { icon: typeof MapPinIcon; children: React.ReactNode }) {
  return (
    <p className="flex gap-2.5">
      <Icon className="text-muted-foreground mt-1 size-4 shrink-0" aria-hidden="true" />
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
    <div className="flex flex-wrap items-end gap-2">
      <div className="w-36">
        <ChoiceField
          label="Who is coming?"
          options={PARTY}
          value={String(size)}
          onChange={(value) => setSize(Number(value))}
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
    <li className="flex flex-wrap items-center justify-between gap-3 border-t py-3 last:pb-0">
      <div className="min-w-0">
        <p className="font-medium">
          {need.title}{" "}
          <span className="text-muted-foreground font-normal">
            · {need.people_signed_up} of {need.people_needed}
          </span>
        </p>
        {need.details && <p className="text-sm">{need.details}</p>}
        {need.volunteers.length > 0 && (
          <p className="text-muted-foreground text-sm">{need.volunteers.join(", ")}</p>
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

function AddToCalendar({ event }: { event: SangatEvent }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" />}>
        <CalendarPlusIcon /> Add to calendar <ChevronDownIcon className="text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="min-w-56">
        <DropdownMenuItem
          render={<a href={googleCalendarUrl(event)} target="_blank" rel="noopener noreferrer" />}
        >
          Google Calendar
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => downloadCalendarFile(event)}>
          Apple Calendar or Outlook
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** One gathering. Closed it is a single row; open it shows everything. */
export function EventCard({
  event,
  past = false,
  defaultOpen = false,
}: {
  event: SangatEvent;
  past?: boolean;
  defaultOpen?: boolean;
}) {
  const { isMember, isAdmin, user } = useMe();
  const open = isMember && !past && !event.cancelled && event.status === "approved";
  const canManage = event.can_manage && !past && !event.cancelled;
  const cancel = useAction(() => api(`/events/${event.id}/cancel`, "POST"), {
    success: "The gathering was cancelled.",
  });

  return (
    <Collapsible
      defaultOpen={defaultOpen}
      render={<Card className="gap-0 py-0 text-base transition-shadow hover:shadow-md" />}
    >
      <h3>
        <CollapsibleTrigger className="group focus-visible:ring-ring/50 flex w-full cursor-pointer items-center gap-4 rounded-xl p-4 text-left outline-none focus-visible:ring-3 sm:p-5">
          <DateTile iso={event.starts_at} />
          <span className="grid min-w-0 flex-1 gap-0.5">
            <span className="text-lg leading-snug font-semibold">{event.title}</span>
            <span className="text-muted-foreground text-sm font-normal tracking-normal">
              {longDate(event.starts_at)}, {timeRange(event.starts_at, event.ends_at)}
            </span>
            <span className="mt-1.5 flex flex-wrap gap-1.5 tracking-normal">
              <Tags event={event} />
            </span>
          </span>
          <ChevronDownIcon
            aria-hidden="true"
            className="text-muted-foreground size-5 shrink-0 transition-transform duration-200 group-data-panel-open:rotate-180"
          />
        </CollapsibleTrigger>
      </h3>

      <CollapsibleContent className="h-(--collapsible-panel-height) overflow-hidden transition-[height] duration-200 data-ending-style:h-0 data-starting-style:h-0">
        <CardContent className="grid gap-4 px-4 pb-5 sm:px-5">
          {event.host_name && <p className="text-muted-foreground">Hosted by {event.host_name}</p>}
          {event.description && (
            <p className="max-w-prose whitespace-pre-line">{event.description}</p>
          )}

          {event.details_visible ? (
            <div className="grid gap-2 empty:hidden">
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
            </div>
          ) : (
            !past &&
            !user && (
              <p className="text-muted-foreground">
                <Link
                  href="/login"
                  className="text-primary font-medium underline-offset-4 hover:underline"
                >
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

          {!past && !event.cancelled && (
            <div className="flex flex-wrap gap-2">
              {event.meeting_url && <JoinOnline url={event.meeting_url} />}
              <AddToCalendar event={event} />
            </div>
          )}

          {event.seva_needs.length > 0 && (
            <div>
              <h4 className="mb-2 font-medium">Seva</h4>
              <ul>
                {event.seva_needs.map((need) => (
                  <Seva key={need.id} need={need} open={open} />
                ))}
              </ul>
            </div>
          )}
        </CardContent>

        {(open || canManage) && (
          <CardFooter className="flex-wrap items-end justify-between gap-4 sm:px-5">
            {open && <Rsvp key={event.my_party_size} event={event} />}
            {canManage && (
              <div className="ml-auto flex flex-wrap gap-2">
                {isAdmin && <EditEventButton event={event} />}
                <ConfirmButton
                  size="sm"
                  variant="ghost"
                  disabled={cancel.isPending}
                  question={`Cancel “${event.title}”?`}
                  detail="This cannot be undone."
                  confirmLabel="Cancel gathering"
                  onConfirm={() => cancel.mutate()}
                >
                  Cancel gathering
                </ConfirmButton>
              </div>
            )}
          </CardFooter>
        )}
      </CollapsibleContent>
    </Collapsible>
  );
}

function Tags({ event }: { event: SangatEvent }) {
  return (
    <>
      {event.cancelled && <Badge variant="destructive">Cancelled</Badge>}
      <ReviewBadge status={event.status} />
      <Badge variant="secondary">{KINDS[event.kind]}</Badge>
      <Badge variant="outline">{FORMATS[event.format]}</Badge>
    </>
  );
}

export function JoinOnline({
  url,
  ...button
}: { url: string } & Pick<React.ComponentProps<typeof Button>, "variant" | "size">) {
  return (
    <Button
      nativeButton={false}
      className="w-fit"
      render={<a href={url} target="_blank" rel="noopener noreferrer" />}
      {...button}
    >
      <VideoIcon /> Join online
    </Button>
  );
}
