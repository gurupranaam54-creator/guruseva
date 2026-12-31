import type { Metadata } from "next";

import { MembersOnly } from "@/components/feedback";
import { ReflectionsContent } from "@/components/pages";

export const metadata: Metadata = { title: "Experiences" };

export default function MemberReflectionsPage() {
  return (
    <MembersOnly>
      <ReflectionsContent />
    </MembersOnly>
  );
}
