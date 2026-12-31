import type { Metadata } from "next";

import { DonateForm } from "@/components/donate-form";
import { PageHeader, Section } from "@/components/site/section";

export const metadata: Metadata = { title: "Donate" };

export default function DonatePage() {
  return (
    <Section className="max-w-2xl">
      <PageHeader title="Support the Sangat">
        Your offering helps with satsangs, langar and seva. Every amount is received with gratitude.
      </PageHeader>
      <DonateForm />
    </Section>
  );
}
