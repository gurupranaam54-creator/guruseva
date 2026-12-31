import type { Metadata } from "next";

import { ReflectionsContent } from "@/components/pages";
import { Section } from "@/components/site/section";

export const metadata: Metadata = { title: "Experiences" };

export default function ReflectionsPage() {
  return (
    <Section className="max-w-4xl">
      <ReflectionsContent />
    </Section>
  );
}
