import type { Metadata } from "next";

import { AdminPanel } from "@/components/admin-panel";
import { MembersOnly } from "@/components/feedback";
import { Intro, Section } from "@/components/site/section";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

export default function AdminPage() {
  return (
    <Section>
      <Intro as="h1" eyebrow="Seva of the Sangat" title="Admin" />
      <MembersOnly adminOnly>
        <AdminPanel />
      </MembersOnly>
    </Section>
  );
}
