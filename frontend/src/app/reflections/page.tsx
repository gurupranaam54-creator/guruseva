import type { Metadata } from "next";

import { Reflections } from "@/components/reflections";
import { Intro, Section } from "@/components/site/section";

export const metadata: Metadata = { title: "Experiences" };

export default function ReflectionsPage() {
  return (
    <Section className="max-w-3xl">
      <Intro as="h1" eyebrow="From the heart" title="Experiences of the Sangat">
        <p>Feelings, memories and satsangs shared by devotees.</p>
      </Intro>
      <Reflections />
    </Section>
  );
}
