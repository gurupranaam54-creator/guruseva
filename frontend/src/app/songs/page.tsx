import type { Metadata } from "next";

import { Intro, Section } from "@/components/site/section";
import { SongLibrary } from "@/components/song-library";

export const metadata: Metadata = { title: "Shabads & devotional songs" };

export default function SongsPage() {
  return (
    <Section>
      <Intro as="h1" eyebrow="Listen with devotion" title="Shabads & devotional songs">
        <p>Recordings chosen by the Sangat, played from YouTube and Spotify.</p>
      </Intro>
      <SongLibrary />
    </Section>
  );
}
