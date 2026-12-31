import type { Metadata } from "next";
import { Suspense } from "react";

import { ResetPasswordForm } from "@/components/auth-forms";
import { PageHeader } from "@/components/site/section";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "New password" };

export default function ResetPasswordPage() {
  return (
    <>
      <PageHeader title="Choose a new password" />
      <Suspense fallback={<Skeleton className="h-72 rounded-xl" />}>
        <ResetPasswordForm />
      </Suspense>
    </>
  );
}
