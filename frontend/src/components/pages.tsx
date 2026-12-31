import { HostEventButton } from "@/components/events/event-form";
import { EventTabs } from "@/components/events/event-list";
import { Reflections, ShareReflectionButton } from "@/components/reflections";
import { PageHeader } from "@/components/site/section";
import { AddSongButton, SongLibrary } from "@/components/song-library";

// Shown to visitors under the top menu, and to members beside their side menu.

export function EventsContent() {
  return (
    <>
      <PageHeader title="Satsang & seva" action={<HostEventButton />}>
        Join a satsang or group prayer, let the host know you are coming, and offer seva.
      </PageHeader>
      <EventTabs />
    </>
  );
}

export function SongsContent() {
  return (
    <>
      <PageHeader title="Shabads & devotional songs" action={<AddSongButton />}>
        Recordings chosen by the Sangat, from YouTube and Spotify. They keep playing as you browse.
      </PageHeader>
      <SongLibrary />
    </>
  );
}

export function ReflectionsContent() {
  return (
    <>
      <PageHeader title="Experiences of the Sangat" action={<ShareReflectionButton />}>
        Feelings, memories and satsangs shared by devotees.
      </PageHeader>
      <Reflections />
    </>
  );
}
