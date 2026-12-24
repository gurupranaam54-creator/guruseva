import type { Metadata } from "next";

import { MembersOnly } from "@/components/feedback";
import { Prayers } from "@/components/prayers";
import { Intro, Section } from "@/components/site/section";

export const metadata: Metadata = { title: "Prayer requests" };

export default function PrayersPage() {
  return (
    <Section className="max-w-3xl">
      <Intro as="h1" eyebrow="Praying together" title="Prayer requests">
        <p>Share what you are carrying, and hold one another in prayer.</p>
      </Intro>
      <MembersOnly>
        <Prayers />
      </MembersOnly>
    </Section>
  );
}
