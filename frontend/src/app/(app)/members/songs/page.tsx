import type { Metadata } from "next";

import { MembersOnly } from "@/components/feedback";
import { SongsContent } from "@/components/pages";

export const metadata: Metadata = { title: "Shabads & devotional songs" };

export default function MemberSongsPage() {
  return (
    <MembersOnly>
      <SongsContent />
    </MembersOnly>
  );
}
