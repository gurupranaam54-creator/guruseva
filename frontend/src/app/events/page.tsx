import type { Metadata } from "next";

import { HostEventButton } from "@/components/events/event-form";
import { EventList } from "@/components/events/event-list";
import { Intro, Section } from "@/components/site/section";

export const metadata: Metadata = { title: "Satsang & Seva" };

export default function EventsPage() {
  return (
    <>
      <Section>
        <Intro as="h1" eyebrow="Sangat · Sewa · Togetherness" title="Satsang & seva">
          <p>Join a satsang or group prayer, let the host know you are coming, and offer seva.</p>
          <div className="mt-6">
            <HostEventButton />
          </div>
        </Intro>
        <EventList />
      </Section>
      <Section tone="lavender">
        <h2 className="mb-6 text-3xl">Past gatherings</h2>
        <EventList past limit={5} />
      </Section>
    </>
  );
}
