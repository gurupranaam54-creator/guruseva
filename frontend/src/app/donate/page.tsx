import type { Metadata } from "next";

import { DonateForm } from "@/components/donate-form";
import { Intro, Section } from "@/components/site/section";

export const metadata: Metadata = { title: "Donate" };

export default function DonatePage() {
  return (
    <Section tone="cream" className="max-w-2xl">
      <Intro as="h1" eyebrow="Offered with love" title="Support the Sangat">
        <p>Your offering helps with satsangs, langar and seva. Every amount is received with gratitude.</p>
      </Intro>
      <DonateForm />
    </Section>
  );
}
