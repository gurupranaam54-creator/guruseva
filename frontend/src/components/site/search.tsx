"use client";

import { SearchIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { ALL_LINKS, RADIO } from "@/components/site/links";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { useApi, useMe } from "@/lib/api";
import { longDate } from "@/lib/format";
import { radio } from "@/lib/radio";
import type { SangatEvent, Song } from "@/lib/types";

/** Every typed word must appear somewhere in the item's keywords. */
function matches(_value: string, search: string, keywords: string[] = []): number {
  const text = keywords.join(" ").toLowerCase();
  return search.toLowerCase().split(/\s+/).every((word) => text.includes(word)) ? 1 : 0;
}

function Results({ close }: { close: () => void }) {
  const router = useRouter();
  const { isMember } = useMe();
  const events = useApi<SangatEvent[]>("/events").data ?? [];
  const songs = useApi<Song[]>("/songs").data ?? [];
  const run = (action: () => void) => () => {
    close();
    action();
  };
  return (
    <CommandList>
      <CommandEmpty>Nothing found. Try another word.</CommandEmpty>
      <CommandGroup heading="Go to">
        {ALL_LINKS.map(({ href, label, about, icon: Icon }) => (
          <CommandItem key={href} value={label} keywords={[label, about]} onSelect={run(() => router.push(href))}>
            <Icon /> <span className="flex-1">{label}</span>
            <span className="text-muted-foreground hidden text-xs sm:block">{about}</span>
          </CommandItem>
        ))}
        <CommandItem value={RADIO.label} keywords={[RADIO.label, RADIO.about, "music play"]} onSelect={run(radio.unmute)}>
          <RADIO.icon /> <span className="flex-1">Turn on Sangat Radio</span>
        </CommandItem>
      </CommandGroup>
      {events.length > 0 && (
        <CommandGroup heading="Gatherings">
          {events.map((event) => (
            <CommandItem
              key={event.id}
              value={event.id}
              keywords={[event.title, longDate(event.starts_at)]}
              onSelect={run(() => router.push(isMember ? "/members/events" : "/events"))}
            >
              <span className="flex-1 truncate">{event.title}</span>
              <span className="text-muted-foreground text-xs">{longDate(event.starts_at)}</span>
            </CommandItem>
          ))}
        </CommandGroup>
      )}
      {songs.length > 0 && (
        <CommandGroup heading="Play a song">
          {songs.map((song) => (
            <CommandItem
              key={song.id}
              value={song.id}
              keywords={[song.title, song.artist, song.category]}
              onSelect={run(() => radio.play(song))}
            >
              <span className="flex-1 truncate">{song.title}</span>
              <span className="text-muted-foreground max-w-1/2 truncate text-xs">{song.artist}</span>
            </CommandItem>
          ))}
        </CommandGroup>
      )}
    </CommandList>
  );
}

/** Finds pages, gatherings and songs. Also opens with Ctrl+K, or ⌘K on a Mac. */
export function Search() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setOpen((now) => !now);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  return (
    <>
      <Button variant="ghost" size="icon" aria-label="Search" onClick={() => setOpen(true)}>
        <SearchIcon />
      </Button>
      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        title="Search"
        description="Find a page, a gathering or a song."
        className="sm:max-w-xl"
      >
        <Command filter={matches}>
          <CommandInput placeholder="Find a page, a gathering or a song…" />
          <Results close={() => setOpen(false)} />
        </Command>
      </CommandDialog>
    </>
  );
}
