import type { Metadata } from "next";

import { SongsContent } from "@/components/pages";
import { Section } from "@/components/site/section";

export const metadata: Metadata = { title: "Shabads & devotional songs" };

export default function SongsPage() {
  return (
    <Section>
      <SongsContent />
    </Section>
  );
}
