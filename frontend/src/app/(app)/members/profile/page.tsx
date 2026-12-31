import type { Metadata } from "next";

import { MembersOnly } from "@/components/feedback";
import { ProfileForm } from "@/components/profile-form";
import { PageHeader } from "@/components/site/section";

export const metadata: Metadata = { title: "My profile" };

export default function ProfilePage() {
  return (
    <MembersOnly>
      <PageHeader title="My profile" />
      <ProfileForm />
    </MembersOnly>
  );
}
