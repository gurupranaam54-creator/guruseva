import type { Metadata } from "next";
import { Suspense } from "react";

import { ForgotPasswordForm } from "@/components/auth-forms";
import { PageHeader } from "@/components/site/section";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Forgot password" };

export default function ForgotPasswordPage() {
  return (
    <>
      <PageHeader title="Forgot your password?" />
      <Suspense fallback={<Skeleton className="h-72 rounded-xl" />}>
        <ForgotPasswordForm />
      </Suspense>
    </>
  );
}
