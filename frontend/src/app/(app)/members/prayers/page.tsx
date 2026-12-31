import type { Metadata } from "next";

import { MembersOnly } from "@/components/feedback";
import { AskForPrayersButton, Prayers } from "@/components/prayers";
import { PageHeader } from "@/components/site/section";

export const metadata: Metadata = { title: "Prayer requests" };

export default function PrayersPage() {
  return (
    <MembersOnly>
      <PageHeader title="Prayer requests" action={<AskForPrayersButton />}>
        Share what you are carrying, and hold one another in prayer.
      </PageHeader>
      <Prayers />
    </MembersOnly>
  );
}
