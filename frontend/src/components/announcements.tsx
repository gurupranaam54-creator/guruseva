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
import { WrittenCard } from "@/components/written-card";
import { api, useAction, useApi } from "@/lib/api";
import { shortDate } from "@/lib/format";
import type { Announcement } from "@/lib/types";

function AnnouncementForm({ onDone }: { onDone: () => void }) {
  const publish = useAction(
    ({ title, body, send_email }: Record<string, string>) =>
      api("/announcements", "POST", { title, body, send_email: send_email === "on" }),
    { success: "The announcement is published.", onSuccess: onDone },
  );
  return (
    <form className="grid gap-5" onSubmit={(e) => publish.mutate(readForm(e))}>
      <TextField label="Title" name="title" required minLength={2} maxLength={160} />
      <LongTextField label="Message" name="body" required maxLength={10000} />
      <CheckField name="send_email" label="Also email this to all members" />
      <SubmitButton pending={publish.isPending}>Publish</SubmitButton>
    </form>
  );
}

export function NewAnnouncementButton() {
  return (
    <FormDialog label="New announcement" title="New announcement">
      {(close) => <AnnouncementForm onDone={close} />}
    </FormDialog>
  );
}

export function Announcements({ limit, manage = false }: { limit?: number; manage?: boolean }) {
  const announcements = useApi<Announcement[]>("/announcements");
  const remove = useAction((id: string) => api(`/announcements/${id}`, "DELETE"), {
    success: "The announcement was removed.",
  });
  return (
    <Loaded query={announcements} empty="There are no announcements right now.">
      {(items) => (
        <div className="grid gap-4">
          {items.slice(0, limit).map((item) => (
            <WrittenCard
              key={item.id}
              title={item.title}
              body={item.body}
              byline={
                <>
                  {shortDate(item.created_at)}
                  {manage && item.emailed_at && ` · emailed to ${item.email_recipient_count}`}
                </>
              }
              footer={
                manage && (
                  <ConfirmButton
                    size="sm"
                    variant="ghost"
                    className="ml-auto"
                    question={`Delete “${item.title}”?`}
                    detail="Members will no longer see it. Emails already sent cannot be taken back."
                    confirmLabel="Delete"
                    onConfirm={() => remove.mutate(item.id)}
                  >
                    Delete
                  </ConfirmButton>
                )
              }
            />
          ))}
        </div>
      )}
    </Loaded>
  );
}
