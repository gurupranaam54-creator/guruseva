import type { Metadata } from "next";

import { EventsContent } from "@/components/pages";
import { Section } from "@/components/site/section";

export const metadata: Metadata = { title: "Satsang & Seva" };

export default function EventsPage() {
  return (
    <Section className="max-w-4xl">
      <EventsContent />
    </Section>
  );
}
