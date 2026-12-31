import type { Metadata } from "next";

import { MembersOnly } from "@/components/feedback";
import { MemberHome } from "@/components/member-home";

export const metadata: Metadata = { title: "My Sangat" };

export default function MembersPage() {
  return (
    <MembersOnly>
      <MemberHome />
    </MembersOnly>
  );
}
