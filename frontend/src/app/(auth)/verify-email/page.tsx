import type { Metadata } from "next";
import { Suspense } from "react";

import { VerifyEmail } from "@/components/auth-forms";
import { Intro, Section } from "@/components/site/section";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Confirm your email" };

export default function VerifyEmailPage() {
  return (
    <Section className="max-w-lg">
      <Intro as="h1" eyebrow="Almost there" title="Confirm your email" />
      <Suspense fallback={<Skeleton className="h-72 rounded-xl" />}>
        <VerifyEmail />
      </Suspense>
    </Section>
  );
}
