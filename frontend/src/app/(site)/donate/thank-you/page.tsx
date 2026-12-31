import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader, Section } from "@/components/site/section";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Thank you", robots: { index: false } };

export default function ThankYouPage() {
  return (
    <Section className="max-w-2xl">
      <PageHeader title="Shukrana Guruji. Thank you.">
        We are grateful for your offering. Once your payment is confirmed, a receipt will arrive by
        email.
      </PageHeader>
      <Button nativeButton={false} render={<Link href="/" />}>
        Return home
      </Button>
    </Section>
  );
}
