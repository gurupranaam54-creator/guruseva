"use client";

import { useRef } from "react";

import { HostEventButton } from "@/components/events/event-form";
import { EventList } from "@/components/events/event-list";
import { Loaded } from "@/components/feedback";
import { CheckField, LongTextField, readForm, SubmitButton, TextField } from "@/components/form";
import { Panel } from "@/components/site/section";
import { SongLibrary } from "@/components/song-library";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api, useAction, useApi, useMe } from "@/lib/api";
import { dollars, shortDate } from "@/lib/format";
import type { Announcement, DonationSummary, ReviewItem, User } from "@/lib/types";

const TYPES = { event: "Gathering", prayer: "Prayer request", reflection: "Experience" };

function ReviewQueue() {
  const queue = useApi<ReviewItem[]>("/admin/review");
  const decide = useAction(
    ({ item, decision }: { item: ReviewItem; decision: "approved" | "rejected" }) =>
      api(`/admin/review/${item.type}/${item.id}`, "POST", { decision }),
    { success: "Done." },
  );
  return (
    <Loaded query={queue} empty="Nothing is waiting for review. Jai Guruji!">
      {(items) => (
        <div className="grid gap-4">
          {items.map((item) => (
            <Panel key={item.id}>
              <Badge variant="secondary">{TYPES[item.type]}</Badge>
              <h3 className="mt-2 text-2xl">{item.title}</h3>
              <p className="text-muted-foreground text-base">
                {item.author_name} · {item.detail}
              </p>
              <p className="mt-3 break-words whitespace-pre-line">{item.body}</p>
              <div className="mt-5 flex gap-3">
                <Button
                  disabled={decide.isPending}
                  onClick={() => decide.mutate({ item, decision: "approved" })}
                >
                  Approve
                </Button>
                <Button
                  variant="outline"
                  disabled={decide.isPending}
                  onClick={() => decide.mutate({ item, decision: "rejected" })}
                >
                  Do not publish
                </Button>
              </div>
            </Panel>
          ))}
        </div>
      )}
    </Loaded>
  );
}

const ORDER = { pending: 0, approved: 1, suspended: 2, rejected: 3 };

function Members() {
  const { user: me } = useMe();
  const members = useApi<User[]>("/admin/members");
  const update = useAction(
    ({ id, ...change }: { id: string; status?: User["status"]; role?: User["role"] }) =>
      api(`/admin/members/${id}`, "PATCH", change),
    { success: "Saved." },
  );
  return (
    <Loaded query={members} empty="No members yet.">
      {(items) => (
        <ul className="grid gap-3">
          {items
            .toSorted((a, b) => ORDER[a.status] - ORDER[b.status])
            .map((user) => (
              <li
                key={user.id}
                className="bg-card flex flex-wrap items-center justify-between gap-4 rounded-xl border p-5"
              >
                <div className="min-w-0">
                  <p className="font-bold">
                    {user.full_name}{" "}
                    {user.role === "admin" && <Badge>Admin</Badge>}{" "}
                    {user.status !== "approved" && (
                      <Badge variant={user.status === "pending" ? "outline" : "destructive"}>
                        {user.status}
                      </Badge>
                    )}
                  </p>
                  <p className="text-muted-foreground text-base break-words">
                    {user.email}
                    {user.phone && ` · ${user.phone}`} · asked {shortDate(user.created_at)}
                  </p>
                  {user.introduction && <p className="mt-1">“{user.introduction}”</p>}
                </div>
                {user.id !== me?.id && (
                  <div className="flex flex-wrap gap-2">
                    {user.status !== "approved" && (
                      <Button
                        size="sm"
                        disabled={update.isPending}
                        onClick={() => update.mutate({ id: user.id, status: "approved" })}
                      >
                        Approve
                      </Button>
                    )}
                    {user.status === "pending" && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={update.isPending}
                        onClick={() => update.mutate({ id: user.id, status: "rejected" })}
                      >
                        Decline
                      </Button>
                    )}
                    {user.status === "approved" && (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={update.isPending}
                          onClick={() => {
                            const role = user.role === "admin" ? "member" : "admin";
                            const question =
                              role === "admin"
                                ? `Make ${user.full_name} an admin? They will see all members and donations.`
                                : `Remove admin access from ${user.full_name}?`;
                            if (window.confirm(question)) update.mutate({ id: user.id, role });
                          }}
                        >
                          {user.role === "admin" ? "Remove admin" : "Make admin"}
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          disabled={update.isPending}
                          onClick={() => {
                            if (window.confirm(`Suspend ${user.full_name}?`))
                              update.mutate({ id: user.id, status: "suspended" });
                          }}
                        >
                          Suspend
                        </Button>
                      </>
                    )}
                  </div>
                )}
              </li>
            ))}
        </ul>
      )}
    </Loaded>
  );
}

function Songs() {
  const form = useRef<HTMLFormElement>(null);
  const add = useAction((values: Record<string, string>) => api("/songs", "POST", values), {
    success: "The song was added.",
    onSuccess: () => form.current?.reset(),
  });
  return (
    <div className="grid gap-8">
      <Panel>
        <form ref={form} className="grid gap-5" onSubmit={(e) => add.mutate(readForm(e))}>
          <TextField
            label="YouTube or Spotify link"
            name="url"
            type="url"
            required
            placeholder="https://www.youtube.com/watch?v=…"
          />
          <div className="grid gap-5 sm:grid-cols-3">
            <TextField label="Title" name="title" required maxLength={200} />
            <TextField label="Singer" name="artist" maxLength={200} />
            <TextField label="Group" name="category" required maxLength={60} defaultValue="Shabad" />
          </div>
          <SubmitButton pending={add.isPending}>Add song</SubmitButton>
        </form>
      </Panel>
      <SongLibrary />
    </div>
  );
}

function Announcements() {
  const form = useRef<HTMLFormElement>(null);
  const announcements = useApi<Announcement[]>("/announcements");
  const publish = useAction(
    ({ title, body, send_email }: Record<string, string>) =>
      api("/announcements", "POST", { title, body, send_email: send_email === "on" }),
    { success: "The announcement is published.", onSuccess: () => form.current?.reset() },
  );
  const remove = useAction((id: string) => api(`/announcements/${id}`, "DELETE"), {
    success: "The announcement was removed.",
  });
  return (
    <div className="grid gap-6">
      <Panel>
        <form ref={form} className="grid gap-5" onSubmit={(e) => publish.mutate(readForm(e))}>
          <TextField label="Title" name="title" required minLength={2} maxLength={160} />
          <LongTextField label="Message" name="body" required maxLength={10000} />
          <CheckField name="send_email" label="Also email this to all members" />
          <SubmitButton pending={publish.isPending}>Publish</SubmitButton>
        </form>
      </Panel>
      <Loaded query={announcements} empty="No announcements yet.">
        {(items) =>
          items.map((item) => (
            <Panel key={item.id}>
              <h3 className="text-2xl">{item.title}</h3>
              <p className="text-muted-foreground text-base">
                {shortDate(item.created_at)}
                {item.emailed_at && ` · emailed to ${item.email_recipient_count}`}
              </p>
              <p className="mt-3 break-words whitespace-pre-line">{item.body}</p>
              <Button
                size="sm"
                variant="ghost"
                className="mt-3 -ml-3"
                onClick={() => {
                  if (window.confirm(`Delete "${item.title}"?`)) remove.mutate(item.id);
                }}
              >
                Delete
              </Button>
            </Panel>
          ))
        }
      </Loaded>
    </div>
  );
}

function Donations() {
  const summary = useApi<DonationSummary>("/donations");
  if (summary.isError) return <Panel role="alert">{summary.error.message}</Panel>;
  if (!summary.data) return <Skeleton className="h-40 rounded-xl" />;
  const { total_paid_cents, paid_count, donations } = summary.data;
  return (
    <Panel>
      <p className="font-heading text-deep text-4xl">{dollars(total_paid_cents)}</p>
      <p className="text-muted-foreground">
        from {paid_count} {paid_count === 1 ? "donation" : "donations"}
      </p>
      {donations.length > 0 && (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-left text-base">
            <thead>
              <tr className="border-b">
                <th className="py-2 pr-4">Date</th>
                <th className="py-2 pr-4">Donor</th>
                <th className="py-2 pr-4">Email</th>
                <th className="py-2 text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {donations.map((item) => (
                <tr key={item.id} className="border-b last:border-0">
                  <td className="py-2.5 pr-4 whitespace-nowrap">{shortDate(item.created_at)}</td>
                  <td className="py-2.5 pr-4">{item.donor_name}</td>
                  <td className="py-2.5 pr-4">{item.donor_email}</td>
                  <td className="py-2.5 text-right whitespace-nowrap">
                    {dollars(item.amount_cents)}
                    {item.status === "refunded" && " (refunded)"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}

function Gatherings() {
  return (
    <div className="grid gap-6">
      <div>
        <HostEventButton />
      </div>
      <EventList />
    </div>
  );
}

const TABS = [
  { id: "review", label: "To review", panel: ReviewQueue },
  { id: "members", label: "Members", panel: Members },
  { id: "events", label: "Gatherings", panel: Gatherings },
  { id: "announcements", label: "Announcements", panel: Announcements },
  { id: "songs", label: "Songs", panel: Songs },
  { id: "donations", label: "Donations", panel: Donations },
];

export function AdminPanel() {
  return (
    <Tabs defaultValue="review">
      <TabsList className="mb-6 h-auto! w-full flex-wrap gap-1 p-1.5">
        {TABS.map((tab) => (
          <TabsTrigger key={tab.id} value={tab.id} className="h-11 px-4 text-base">
            {tab.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {TABS.map(({ id, panel: TabPanel }) => (
        <TabsContent key={id} value={id} className="text-[1.0625rem]">
          <TabPanel />
        </TabsContent>
      ))}
    </Tabs>
  );
}
