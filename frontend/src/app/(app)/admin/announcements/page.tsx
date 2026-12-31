import type { Metadata } from "next";

import { Announcements, NewAnnouncementButton } from "@/components/announcements";
import { MembersOnly } from "@/components/feedback";
import { PageHeader } from "@/components/site/section";

export const metadata: Metadata = { title: "Announcements" };

export default function AdminAnnouncementsPage() {
  return (
    <MembersOnly adminOnly>
      <PageHeader title="Announcements" action={<NewAnnouncementButton />}>
        Members see these on their home page.
      </PageHeader>
      <Announcements manage />
    </MembersOnly>
  );
}
