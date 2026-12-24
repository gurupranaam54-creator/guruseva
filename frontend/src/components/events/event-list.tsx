"use client";

import { Loaded } from "@/components/feedback";
import { useApi } from "@/lib/api";
import type { SangatEvent } from "@/lib/types";

import { EventCard } from "./event-card";

export function EventList({ limit, past = false }: { limit?: number; past?: boolean }) {
  const events = useApi<SangatEvent[]>(past ? "/events?past=true" : "/events");
  return (
    <Loaded
      query={events}
      empty={past ? "No past gatherings yet." : "New gatherings will be announced soon."}
    >
      {(items) => (
        <div className="grid gap-5">
          {items.slice(0, limit).map((event) => (
            <EventCard key={event.id} event={event} past={past} />
          ))}
        </div>
      )}
    </Loaded>
  );
}
