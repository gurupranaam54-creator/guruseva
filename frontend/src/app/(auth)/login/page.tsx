import type { Metadata } from "next";
import { Suspense } from "react";

import { LoginForm } from "@/components/auth-forms";
import { PageHeader } from "@/components/site/section";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <>
      <PageHeader title="Sign in" />
      <Suspense fallback={<Skeleton className="h-72 rounded-xl" />}>
        <LoginForm />
      </Suspense>
    </>
  );
}
