"use client";

import { ConfirmButton } from "@/components/confirm-button";
import { Loaded } from "@/components/feedback";
import {
  CheckField,
  FormDialog,
  LongTextField,
  readForm,
  SubmitButton,
  TextField,
} from "@/components/form";
import { Button } from "@/components/ui/button";
import { WrittenCard } from "@/components/written-card";
import { api, useAction, useApi, useMe } from "@/lib/api";
import { shortDate } from "@/lib/format";
import type { Prayer } from "@/lib/types";

function PrayerForm({ onDone }: { onDone: () => void }) {
  const { isAdmin } = useMe();
  const ask = useAction(
    ({ title, body, is_anonymous }: Record<string, string>) =>
      api("/prayers", "POST", { title, body, is_anonymous: is_anonymous === "on" }),
    {
      success: isAdmin ? "Shared with the Sangat." : "Thank you. An admin will review it shortly.",
      onSuccess: onDone,
    },
  );
  return (
    <form className="grid gap-5" onSubmit={(e) => ask.mutate(readForm(e))}>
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
  );
}

export function AskForPrayersButton({ variant }: Pick<React.ComponentProps<typeof Button>, "variant">) {
  const { isMember } = useMe();
  if (!isMember) return null;
  return (
    <FormDialog
      variant={variant}
      label="Ask for prayers"
      title="Ask for prayers"
      description="An admin reads each request before the Sangat sees it."
    >
      {(close) => <PrayerForm onDone={close} />}
    </FormDialog>
  );
}

function PrayerCard({ prayer }: { prayer: Prayer }) {
  const { isAdmin } = useMe();
  const pray = useAction(() => api(`/prayers/${prayer.id}/offering`, "PUT"));
  const remove = useAction(() => api(`/prayers/${prayer.id}`, "DELETE"), {
    success: "The request was removed.",
  });
  const approved = prayer.status === "approved";
  const canDelete = prayer.is_mine || isAdmin;
  return (
    <WrittenCard
      title={prayer.title}
      status={prayer.status}
      body={prayer.body}
      byline={
        <>
          {prayer.author_name ?? "A devotee"}
          {prayer.is_mine && prayer.is_anonymous && " (your name is hidden)"} ·{" "}
          {shortDate(prayer.created_at)}
        </>
      }
      footer={
        (approved || canDelete) && (
          <>
            {approved && (
              <Button
                variant={prayer.i_prayed ? "secondary" : "default"}
                disabled={prayer.i_prayed || pray.isPending}
                onClick={() => pray.mutate()}
              >
                <span aria-hidden="true">🙏</span> {prayer.i_prayed ? "You prayed" : "I prayed"}
              </Button>
            )}
            {approved && prayer.prayed_count > 0 && (
              <span className="text-muted-foreground text-sm">
                {prayer.prayed_count} {prayer.prayed_count === 1 ? "person has" : "people have"} prayed
              </span>
            )}
            {canDelete && (
              <ConfirmButton
                size="sm"
                variant="ghost"
                className="ml-auto"
                question={`Delete “${prayer.title}”?`}
                detail="This cannot be undone."
                confirmLabel="Delete"
                onConfirm={() => remove.mutate()}
              >
                Delete
              </ConfirmButton>
            )}
          </>
        )
      }
    />
  );
}

export function Prayers() {
  const prayers = useApi<Prayer[]>("/prayers");
  return (
    <Loaded query={prayers} empty="There are no prayer requests right now.">
      {(items) => (
        <div className="grid gap-5">
          {items.map((prayer) => (
            <PrayerCard key={prayer.id} prayer={prayer} />
          ))}
        </div>
      )}
    </Loaded>
  );
}
