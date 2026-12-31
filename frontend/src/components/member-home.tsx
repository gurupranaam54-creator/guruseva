"use client";

import Image from "next/image";
import Link from "next/link";

import { Announcements } from "@/components/announcements";
import { HostEventButton } from "@/components/events/event-form";
import { EventRows } from "@/components/events/event-list";
import { AskForPrayersButton } from "@/components/prayers";
import { ShareReflectionButton } from "@/components/reflections";
import { Button } from "@/components/ui/button";
import { useMe } from "@/lib/api";

export function MemberHome() {
  const { user } = useMe();
  return (
    <>
      <header className="relative isolate mb-10 flex min-h-56 flex-col justify-end overflow-hidden rounded-2xl p-5 text-white sm:p-7">
        <Image
          src="/images/mount-hood.webp"
          alt=""
          fill
          preload
          className="-z-20 object-cover object-[50%_55%]"
        />
        <div className="absolute inset-0 -z-10 bg-linear-to-t from-black/75 to-black/25" />
        <h1 className="text-3xl sm:text-4xl">Jai Guruji, {user?.full_name}</h1>
        <p className="mt-1 text-white/90">What is happening in our Sangat.</p>
      </header>
      <div className="mb-12 flex flex-wrap gap-2">
        <HostEventButton />
        <AskForPrayersButton variant="outline" />
        <ShareReflectionButton variant="outline" />
      </div>
      <div className="grid gap-12">
        <section>
          <div className="mb-3 flex items-center justify-between gap-4">
            <h2 className="text-xl">Next gatherings</h2>
            <Button
              variant="link"
              className="px-0"
              nativeButton={false}
              render={<Link href="/members/events" />}
            >
              See all
            </Button>
          </div>
          <EventRows limit={3} />
        </section>
        <section>
          <h2 className="mb-4 text-xl">Announcements</h2>
          <Announcements limit={6} />
        </section>
      </div>
    </>
  );
}
