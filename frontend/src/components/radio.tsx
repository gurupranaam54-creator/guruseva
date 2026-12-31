"use client";

import { SkipForwardIcon, Volume2Icon, VolumeXIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { radio, SCREEN_ID, useRadio } from "@/lib/radio";
import { cn } from "@/lib/utils";

/** Three small bars that move while music is playing. */
export function SoundBars({ playing, className }: { playing: boolean; className?: string }) {
  return (
    <span aria-hidden="true" className={cn("flex h-4 items-end gap-0.5", className)}>
      {[0, 1, 2].map((bar) => (
        <span
          key={bar}
          className={cn(
            "h-full w-1 origin-bottom rounded-full bg-current",
            playing ? "sound-bar scale-y-75" : "scale-y-25",
          )}
          style={{ animationDelay: `${bar * -350}ms` }}
        />
      ))}
    </span>
  );
}

/**
 * Sangat Radio, in the corner of every page. Muted, it is one small button.
 * YouTube asks that its video stays in view while it plays, so the card shows it.
 */
export function RadioPlayer() {
  const { on, playing, song, volume, note } = useRadio();
  const spotify = on && song?.provider === "spotify";
  return (
    <section aria-label="Sangat Radio" className="fixed right-4 bottom-4 z-30 sm:right-6 sm:bottom-6">
      {!on && (
        <Button
          variant="outline"
          className="bg-card/90 dark:bg-card/90 h-12 min-w-12 rounded-full px-0 shadow-lg backdrop-blur-md min-[100rem]:px-5"
          aria-label="Turn on Sangat Radio"
          title="Turn on Sangat Radio"
          onClick={radio.unmute}
        >
          <VolumeXIcon className="size-5" />
          {/* Only where there is room beside the page for it. */}
          <span className="hidden min-[100rem]:inline">Sangat Radio</span>
        </Button>
      )}
      <div
        className={cn(
          "bg-card ring-foreground/10 w-[min(21rem,calc(100vw-2rem))] overflow-hidden rounded-2xl shadow-2xl ring-1",
          !on && "hidden",
        )}
      >
        <div
          id={SCREEN_ID}
          className={cn("h-[208px] bg-black [&_iframe]:size-full", spotify && "hidden")}
        />
        {spotify && (
          <iframe
            key={song.id}
            src={`https://open.spotify.com/embed/${song.external_id}`}
            title={song.title}
            allow="autoplay; encrypted-media"
            className="h-[152px] w-full"
          />
        )}
        <div className="grid gap-2 p-3">
          <div className="flex items-center gap-3">
            <SoundBars playing={playing} className="text-primary ml-1" />
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate font-medium">{song?.title ?? "Sangat Radio"}</p>
              <p className="text-muted-foreground truncate text-sm">
                {note ?? (song ? song.artist : "Finding a song…")}
              </p>
            </div>
            <Button variant="ghost" size="icon" aria-label="Next song" onClick={radio.next}>
              <SkipForwardIcon />
            </Button>
            <Button size="icon" aria-label="Mute Sangat Radio" onClick={radio.mute}>
              <Volume2Icon />
            </Button>
          </div>
          {!spotify && (
            <Slider
              aria-label="Volume"
              value={[volume]}
              onValueChange={(value) => radio.setVolume([value].flat()[0])}
              className="px-1 py-1.5"
            />
          )}
        </div>
      </div>
    </section>
  );
}
