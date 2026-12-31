import type { Metadata } from "next";
import { Suspense } from "react";

import { RegisterForm } from "@/components/auth-forms";
import { PageHeader } from "@/components/site/section";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Join the Sangat" };

export default function RegisterPage() {
  return (
    <>
      <PageHeader title="Join our Sangat" />
      <Suspense fallback={<Skeleton className="h-72 rounded-xl" />}>
        <RegisterForm />
      </Suspense>
    </>
  );
}
