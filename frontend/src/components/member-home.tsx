"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { EventList } from "@/components/events/event-list";
import { Loaded } from "@/components/feedback";
import { Panel } from "@/components/site/section";
import { Button } from "@/components/ui/button";
import { api, useAction, useApi, useMe } from "@/lib/api";
import { shortDate } from "@/lib/format";
import type { Announcement } from "@/lib/types";

const SHORTCUTS = [
  { href: "/members/prayers", title: "Prayer requests", about: "Ask for prayers, and pray for others." },
  { href: "/reflections", title: "Share your heart", about: "Write about your feelings and experiences." },
  { href: "/events", title: "Host or offer seva", about: "Open your home, or help at a gathering." },
  { href: "/songs", title: "Listen to shabads", about: "Devotional songs chosen by the Sangat." },
];

export function MemberHome() {
  const router = useRouter();
  const { user } = useMe();
  const announcements = useApi<Announcement[]>("/announcements");
  const logout = useAction(() => api("/auth/logout", "POST"), {
    onSuccess: () => router.push("/"),
  });
  return (
    <div className="grid gap-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="eyebrow">My Sangat</span>
          <h1 className="mt-2 text-4xl sm:text-5xl">Jai Guruji, {user?.full_name}</h1>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" nativeButton={false} render={<Link href="/members/profile" />}>
            My profile
          </Button>
          <Button variant="ghost" disabled={logout.isPending} onClick={() => logout.mutate()}>
            Sign out
          </Button>
        </div>
      </div>

      <nav aria-label="Member pages" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {SHORTCUTS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="bg-lavender hover:border-primary rounded-xl border p-5"
          >
            <span className="font-heading text-deep block text-2xl font-medium">{item.title}</span>
            <span className="mt-1 block text-base">{item.about}</span>
          </Link>
        ))}
      </nav>

      <div className="grid items-start gap-10 lg:grid-cols-[1.4fr_1fr]">
        <section>
          <h2 className="mb-5 text-3xl">Next gatherings</h2>
          <EventList limit={2} />
        </section>
        <section>
          <h2 className="mb-5 text-3xl">Announcements</h2>
          <Loaded query={announcements} empty="There are no announcements right now.">
            {(items) => (
              <div className="grid gap-4">
                {items.slice(0, 6).map((item) => (
                  <Panel key={item.id}>
                    <h3 className="text-2xl">{item.title}</h3>
                    <p className="text-muted-foreground text-base">{shortDate(item.created_at)}</p>
                    <p className="mt-3 break-words whitespace-pre-line">{item.body}</p>
                  </Panel>
                ))}
              </div>
            )}
          </Loaded>
        </section>
      </div>
    </div>
  );
}
