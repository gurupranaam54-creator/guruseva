import type { Metadata } from "next";

import { MembersOnly } from "@/components/feedback";
import { EventsContent } from "@/components/pages";

export const metadata: Metadata = { title: "Satsang & Seva" };

export default function MemberEventsPage() {
  return (
    <MembersOnly>
      <EventsContent />
    </MembersOnly>
  );
}
