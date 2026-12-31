"use client";

import { Volume2Icon, VolumeXIcon } from "lucide-react";
import Image from "next/image";

import { SoundBars } from "@/components/radio";
import { Button } from "@/components/ui/button";
import { radio, useRadio } from "@/lib/radio";
import { cn } from "@/lib/utils";

/** The home page's way into Sangat Radio, over the Willamette at night. */
export function RadioTile({ className }: { className?: string }) {
  const { on, playing, song } = useRadio();
  return (
    <section
      className={cn(
        "relative isolate flex min-h-80 flex-col justify-end overflow-hidden rounded-2xl p-5 text-white sm:p-7",
        className,
      )}
    >
      <Image
        src="/images/willamette.webp"
        alt="City lights on the Willamette River in downtown Portland"
        fill
        className="-z-20 object-cover object-[45%_50%]"
      />
      <div className="absolute inset-0 -z-10 bg-linear-to-t from-black/80 via-black/45 to-black/5" />
      <div className="flex items-center gap-3">
        <h2 className="text-2xl">Sangat Radio</h2>
        {on && <SoundBars playing={playing} />}
      </div>
      <p className="mt-1 mb-5 text-white/90">
        {on && song
          ? `${song.title} · ${song.artist}`
          : "Shabads, mantras and quiet flute, one after another. It stays on as you move between pages."}
      </p>
      <Button size="lg" className="w-fit" onClick={radio.toggle}>
        {on ? <Volume2Icon /> : <VolumeXIcon />}
        {on ? "Mute" : "Unmute to listen"}
      </Button>
    </section>
  );
}
