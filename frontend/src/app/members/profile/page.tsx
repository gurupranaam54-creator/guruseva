import type { Metadata } from "next";

import { ProfileForm } from "@/components/profile-form";
import { Intro, Section } from "@/components/site/section";

export const metadata: Metadata = { title: "My profile" };

export default function ProfilePage() {
  return (
    <Section className="max-w-lg">
      <Intro as="h1" eyebrow="My Sangat" title="My profile" />
      <ProfileForm />
    </Section>
  );
}
