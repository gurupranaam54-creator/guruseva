import type { Metadata } from "next";

import { Members } from "@/components/admin/members";
import { MembersOnly } from "@/components/feedback";
import { PageHeader } from "@/components/site/section";

export const metadata: Metadata = { title: "Members" };

export default function AdminMembersPage() {
  return (
    <MembersOnly adminOnly>
      <PageHeader title="Members">People asking to join are listed first.</PageHeader>
      <Members />
    </MembersOnly>
  );
}
