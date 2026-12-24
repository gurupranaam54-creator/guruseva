import type { Metadata } from "next";
import Link from "next/link";

import { Intro, Section } from "@/components/site/section";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Thank you", robots: { index: false } };

export default function ThankYouPage() {
  return (
    <Section tone="cream">
      <Intro as="h1" eyebrow="Shukrana Guruji" title="Thank you">
        <p>
          We are grateful for your offering. Once your payment is confirmed, a receipt will arrive by
          email.
        </p>
        <div className="mt-7">
          <Button nativeButton={false} render={<Link href="/" />}>
            Return home
          </Button>
        </div>
      </Intro>
    </Section>
  );
}
