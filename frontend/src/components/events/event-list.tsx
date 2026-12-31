"use client";

import { CalendarDaysIcon, ChevronRightIcon, ListFilterIcon } from "lucide-react";
import { format, parseISO } from "date-fns";
import Link from "next/link";
import { useState } from "react";

import { Loaded, Notice } from "@/components/feedback";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Item, ItemActions, ItemContent, ItemMedia, ItemTitle } from "@/components/ui/item";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useApi, useMe } from "@/lib/api";
import { daysAway, longDate, pacificDay, timeRange } from "@/lib/format";
import type { SangatEvent } from "@/lib/types";

import { DateTile, EventCard, FORMATS, JoinOnline, KINDS } from "./event-card";

const NONE = "New gatherings will be announced soon.";

/** Members keep their side menu; visitors stay on the public pages. */
const useEventsHref = () => (useMe().isMember ? "/members/events" : "/events");

function FilterMenu({
  chosen,
  onChange,
}: {
  chosen: string[];
  onChange: (chosen: string[]) => void;
}) {
  const option = ([key, label]: [string, string]) => (
    <DropdownMenuCheckboxItem
      key={key}
      checked={chosen.includes(key)}
      onCheckedChange={(checked) =>
        onChange(checked ? [...chosen, key] : chosen.filter((other) => other !== key))
      }
    >
      {label}
    </DropdownMenuCheckboxItem>
  );
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" />}>
        <ListFilterIcon /> Filter
        {chosen.length > 0 && <Badge className="ml-0.5 px-1.5">{chosen.length}</Badge>}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-52">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Type</DropdownMenuLabel>
          {Object.entries(KINDS).map(option)}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>How people join</DropdownMenuLabel>
          {Object.entries(FORMATS).map(option)}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function DayMenu({
  days,
  day,
  onChange,
}: {
  days: string[];
  day: string | null;
  onChange: (day: string | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const busy = days.map((key) => parseISO(key));
  const choose = (key: string | null) => {
    onChange(key);
    setOpen(false);
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger render={<Button variant="outline" />}>
        <CalendarDaysIcon /> {day ? format(parseISO(day), "MMM d") : "Any day"}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-auto">
        <Calendar
          mode="single"
          selected={day ? parseISO(day) : undefined}
          defaultMonth={day ? parseISO(day) : busy[0]}
          onSelect={(date) => choose(date ? format(date, "yyyy-MM-dd") : null)}
          disabled={(date) => !days.includes(format(date, "yyyy-MM-dd"))}
          modifiers={{ busy }}
          modifiersClassNames={{ busy: "[&_button]:bg-primary/12 [&_button]:font-semibold" }}
        />
        {day && (
          <Button variant="ghost" size="sm" onClick={() => choose(null)}>
            Show every day
          </Button>
        )}
      </PopoverContent>
    </Popover>
  );
}

function EventCards({ events, past }: { events: SangatEvent[]; past: boolean }) {
  const [chosen, setChosen] = useState<string[]>([]);
  const [day, setDay] = useState<string | null>(null);
  // Within one group any choice will do; across the two groups both must match.
  const allows = (group: object, value: string) => {
    const wanted = chosen.filter((key) => key in group);
    return wanted.length === 0 || wanted.includes(value);
  };
  const shown = events.filter(
    (event) =>
      allows(KINDS, event.kind) &&
      allows(FORMATS, event.format) &&
      (!day || pacificDay(event.starts_at) === day),
  );
  const clear = () => {
    setChosen([]);
    setDay(null);
  };
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-muted-foreground text-sm" aria-live="polite">
          {shown.length} {shown.length === 1 ? "gathering" : "gatherings"}
        </p>
        <div className="flex gap-2">
          <DayMenu
            days={events.map((event) => pacificDay(event.starts_at))}
            day={day}
            onChange={setDay}
          />
          <FilterMenu chosen={chosen} onChange={setChosen} />
        </div>
      </div>
      {shown.length === 0 ? (
        <Notice
          action={
            <Button variant="outline" onClick={clear}>
              Show all gatherings
            </Button>
          }
        >
          No gatherings match these choices.
        </Notice>
      ) : (
        <div className="grid gap-3">
          {shown.map((event, index) => (
            <EventCard key={event.id} event={event} past={past} defaultOpen={!past && index === 0} />
          ))}
        </div>
      )}
    </>
  );
}

function EventList({ past = false }: { past?: boolean }) {
  const events = useApi<SangatEvent[]>(past ? "/events?past=true" : "/events");
  return (
    <Loaded query={events} empty={past ? "No past gatherings yet." : NONE}>
      {(items) => <EventCards events={items} past={past} />}
    </Loaded>
  );
}

export function EventTabs() {
  return (
    <Tabs defaultValue="upcoming" className="gap-5">
      <TabsList>
        <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
        <TabsTrigger value="past">Past</TabsTrigger>
      </TabsList>
      <TabsContent value="upcoming" className="text-base">
        <EventList />
      </TabsContent>
      <TabsContent value="past" className="text-base">
        <EventList past />
      </TabsContent>
    </Tabs>
  );
}

/** One line for each gathering, leading to the full details. */
export function EventRows({ limit }: { limit: number }) {
  const events = useApi<SangatEvent[]>("/events");
  const href = useEventsHref();
  return (
    <Loaded query={events} empty={NONE}>
      {(items) => (
        <ul className="grid gap-1">
          {items.slice(0, limit).map((event) => (
            <li key={event.id}>
              <Item className="flex-nowrap gap-4 px-2" render={<Link href={href} />}>
                <ItemMedia>
                  <DateTile iso={event.starts_at} />
                </ItemMedia>
                <ItemContent className="min-w-0 gap-0">
                  <ItemTitle className="text-base">{event.title}</ItemTitle>
                  <span className="text-muted-foreground">
                    {longDate(event.starts_at)}, {timeRange(event.starts_at, event.ends_at)}
                  </span>
                </ItemContent>
                <ItemActions>
                  {event.cancelled && <Badge variant="destructive">Cancelled</Badge>}
                  <ChevronRightIcon className="text-muted-foreground size-4" aria-hidden="true" />
                </ItemActions>
              </Item>
            </li>
          ))}
        </ul>
      )}
    </Loaded>
  );
}

/** The very next gathering, as a bar across the foot of the home page's picture. */
export function NextGathering() {
  const events = useApi<SangatEvent[]>("/events");
  const { isPending } = useMe();
  const href = useEventsHref();
  if (events.isPending || isPending) return <Skeleton className="h-28 rounded-2xl" />;
  const next = events.data?.find((event) => !event.cancelled && event.status === "approved");
  return (
    <div className="bg-card/85 ring-foreground/10 flex flex-wrap items-center gap-x-5 gap-y-4 rounded-2xl p-4 shadow-xl ring-1 backdrop-blur-xl sm:p-5">
      {next && <DateTile iso={next.starts_at} />}
      <div className="min-w-0 flex-1 basis-56">
        <p className="text-primary text-sm font-medium">
          Next gathering{next && ` · ${daysAway(next.starts_at)}`}
        </p>
        <h2 className="text-xl">{next?.title ?? "Weekly satsang"}</h2>
        <p className="text-muted-foreground">
          {next
            ? `${longDate(next.starts_at)}, ${timeRange(next.starts_at, next.ends_at)} · ${FORMATS[next.format]}`
            : "Mondays at 5:40 PM Pacific, online on Zoom."}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {next?.meeting_url && <JoinOnline url={next.meeting_url} />}
        <Button
          variant={next?.meeting_url ? "outline" : "default"}
          nativeButton={false}
          render={<Link href={href} />}
        >
          See how to join
        </Button>
      </div>
    </div>
  );
}
