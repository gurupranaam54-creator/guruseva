"use client";

import { PlayIcon } from "lucide-react";
import { useState } from "react";

import { Loaded } from "@/components/feedback";
import { Panel } from "@/components/site/section";
import { Button } from "@/components/ui/button";
import { api, useAction, useApi, useMe } from "@/lib/api";
import type { Song } from "@/lib/types";

const playerUrl = (song: Song) =>
  song.provider === "youtube"
    ? `https://www.youtube-nocookie.com/embed/${song.external_id}?autoplay=1`
    : `https://open.spotify.com/embed/${song.external_id}`;

function Player({ song }: { song: Song }) {
  return (
    <iframe
      key={song.id}
      src={playerUrl(song)}
      title={`Now playing: ${song.title}`}
      allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
      // YouTube refuses to play when it cannot see which site is embedding it.
      referrerPolicy="strict-origin-when-cross-origin"
      className={
        song.provider === "youtube"
          ? "aspect-video w-full rounded-xl"
          : "h-[352px] w-full rounded-xl"
      }
    />
  );
}

export function SongLibrary() {
  const songs = useApi<Song[]>("/songs");
  const { isAdmin } = useMe();
  // Nothing loads from YouTube or Spotify until someone presses play.
  const [playing, setPlaying] = useState<Song | null>(null);
  const remove = useAction((id: string) => api(`/songs/${id}`, "DELETE"), {
    success: "The song was removed.",
  });

  return (
    <Loaded query={songs} empty="Shabads will be added here soon.">
      {(items) => (
        <div className="grid items-start gap-8 lg:grid-cols-2">
          <div className="grid gap-8">
            {[...new Set(items.map((song) => song.category))].map((category) => (
              <div key={category}>
                <h2 className="mb-3 text-3xl">{category}</h2>
                <ul className="grid gap-2">
                  {items
                    .filter((song) => song.category === category)
                    .map((song) => (
                      <li key={song.id} className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setPlaying(song)}
                          aria-pressed={playing?.id === song.id}
                          className="bg-card hover:bg-lavender aria-pressed:bg-lavender aria-pressed:border-primary focus-visible:ring-ring flex min-w-0 flex-1 cursor-pointer items-center gap-4 rounded-xl border p-3 text-left outline-none focus-visible:ring-3"
                        >
                          <span className="bg-primary grid size-11 shrink-0 place-items-center rounded-full text-white">
                            <PlayIcon className="size-5 fill-current" aria-hidden="true" />
                          </span>
                          <span className="min-w-0">
                            <span className="block font-bold">{song.title}</span>
                            <span className="text-muted-foreground block text-base">
                              {song.artist}
                            </span>
                          </span>
                        </button>
                        {isAdmin && (
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => {
                              if (window.confirm(`Remove "${song.title}"?`)) remove.mutate(song.id);
                            }}
                          >
                            Remove
                          </Button>
                        )}
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="order-first lg:sticky lg:top-28 lg:order-none">
            {playing ? (
              <Player song={playing} />
            ) : (
              <Panel className="text-muted-foreground grid min-h-56 place-content-center text-center">
                Choose a shabad to begin.
              </Panel>
            )}
          </div>
        </div>
      )}
    </Loaded>
  );
}
