import type { Metadata } from "next";

import { Donations } from "@/components/admin/donations";
import { MembersOnly } from "@/components/feedback";
import { PageHeader } from "@/components/site/section";

export const metadata: Metadata = { title: "Donations" };

export default function AdminDonationsPage() {
  return (
    <MembersOnly adminOnly>
      <PageHeader title="Donations" />
      <Donations />
    </MembersOnly>
  );
}
