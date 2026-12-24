"use client";

import { useRef } from "react";

import { Loaded, ReviewBadge } from "@/components/feedback";
import { CheckField, LongTextField, readForm, SubmitButton, TextField } from "@/components/form";
import { Panel } from "@/components/site/section";
import { Button } from "@/components/ui/button";
import { api, useAction, useApi, useMe } from "@/lib/api";
import { shortDate } from "@/lib/format";
import type { Prayer } from "@/lib/types";

function AskForPrayer() {
  const form = useRef<HTMLFormElement>(null);
  const { isAdmin } = useMe();
  const ask = useAction(
    ({ title, body, is_anonymous }: Record<string, string>) =>
      api("/prayers", "POST", { title, body, is_anonymous: is_anonymous === "on" }),
    {
      success: isAdmin ? "Shared with the Sangat." : "Thank you. An admin will review it shortly.",
      onSuccess: () => form.current?.reset(),
    },
  );
  return (
    <Panel>
      <h2 className="mb-5 text-3xl">Ask for prayers</h2>
      <form ref={form} className="grid gap-5" onSubmit={(e) => ask.mutate(readForm(e))}>
        <TextField
          label="Who or what is this for?"
          name="title"
          required
          minLength={2}
          maxLength={160}
          placeholder="My mother's health"
        />
        <LongTextField label="Your request" name="body" required maxLength={10000} />
        <CheckField
          name="is_anonymous"
          label="Do not show my name to other members. The admins who review it will still see it."
        />
        <SubmitButton pending={ask.isPending}>Send request</SubmitButton>
      </form>
    </Panel>
  );
}

function PrayerCard({ prayer }: { prayer: Prayer }) {
  const { isAdmin } = useMe();
  const pray = useAction(() => api(`/prayers/${prayer.id}/offering`, "PUT"));
  const remove = useAction(() => api(`/prayers/${prayer.id}`, "DELETE"), {
    success: "The request was removed.",
  });
  const name = prayer.author_name ?? "A devotee";
  return (
    <Panel>
      <ReviewBadge status={prayer.status} />
      <h2 className="mt-1 text-3xl">{prayer.title}</h2>
      <p className="text-muted-foreground mt-1 text-base">
        {name}
        {prayer.is_mine && prayer.is_anonymous && " (your name is hidden)"} ·{" "}
        {shortDate(prayer.created_at)}
      </p>
      <p className="mt-4 break-words whitespace-pre-line">{prayer.body}</p>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        {prayer.status === "approved" && (
          <>
            <Button
              variant={prayer.i_prayed ? "secondary" : "default"}
              disabled={prayer.i_prayed || pray.isPending}
              onClick={() => pray.mutate()}
            >
              <span aria-hidden="true">🙏</span> {prayer.i_prayed ? "You prayed" : "I prayed"}
            </Button>
            {prayer.prayed_count > 0 && (
              <span>
                {prayer.prayed_count} {prayer.prayed_count === 1 ? "person has" : "people have"} prayed
              </span>
            )}
          </>
        )}
        {(prayer.is_mine || isAdmin) && (
          <Button
            size="sm"
            variant="ghost"
            className="ml-auto"
            onClick={() => {
              if (window.confirm(`Delete "${prayer.title}"?`)) remove.mutate();
            }}
          >
            Delete
          </Button>
        )}
      </div>
    </Panel>
  );
}

export function Prayers() {
  const prayers = useApi<Prayer[]>("/prayers");
  return (
    <div className="grid gap-6">
      <AskForPrayer />
      <Loaded query={prayers} empty="There are no prayer requests right now.">
        {(items) => items.map((prayer) => <PrayerCard key={prayer.id} prayer={prayer} />)}
      </Loaded>
    </div>
  );
}
