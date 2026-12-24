import type { Metadata } from "next";
import { Suspense } from "react";

import { RegisterForm } from "@/components/auth-forms";
import { Intro, Section } from "@/components/site/section";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Join the Sangat" };

export default function RegisterPage() {
  return (
    <Section className="max-w-lg">
      <Intro as="h1" eyebrow="Become a member" title="Join our Sangat" />
      <Suspense fallback={<Skeleton className="h-72 rounded-xl" />}>
        <RegisterForm />
      </Suspense>
    </Section>
  );
}
