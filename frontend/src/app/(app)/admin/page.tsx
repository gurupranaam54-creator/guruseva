import type { Metadata } from "next";

import { ReviewQueue } from "@/components/admin/review-queue";
import { MembersOnly } from "@/components/feedback";
import { PageHeader } from "@/components/site/section";

export const metadata: Metadata = { title: "To review" };

export default function ReviewPage() {
  return (
    <MembersOnly adminOnly>
      <PageHeader title="To review">
        Gatherings, prayer requests and experiences stay hidden until an admin approves them.
      </PageHeader>
      <ReviewQueue />
    </MembersOnly>
  );
}
