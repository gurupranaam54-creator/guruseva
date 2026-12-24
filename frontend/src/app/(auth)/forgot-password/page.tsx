import type { Metadata } from "next";
import { Suspense } from "react";

import { ForgotPasswordForm } from "@/components/auth-forms";
import { Intro, Section } from "@/components/site/section";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Forgot password" };

export default function ForgotPasswordPage() {
  return (
    <Section className="max-w-lg">
      <Intro as="h1" eyebrow="We can help" title="Forgot your password?" />
      <Suspense fallback={<Skeleton className="h-72 rounded-xl" />}>
        <ForgotPasswordForm />
      </Suspense>
    </Section>
  );
}
