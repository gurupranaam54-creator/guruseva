import type { Metadata } from "next";

import { MembersOnly } from "@/components/feedback";
import { MemberHome } from "@/components/member-home";
import { Section } from "@/components/site/section";

export const metadata: Metadata = { title: "My Sangat" };

export default function MembersPage() {
  return (
    <Section>
      <MembersOnly>
        <MemberHome />
      </MembersOnly>
    </Section>
  );
}
