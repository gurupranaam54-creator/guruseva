"use client";

import { ConfirmButton } from "@/components/confirm-button";
import { Loaded } from "@/components/feedback";
import {
  ChoiceField,
  FormDialog,
  LongTextField,
  readForm,
  SubmitButton,
  TextField,
} from "@/components/form";
import type { Button } from "@/components/ui/button";
import { WrittenCard } from "@/components/written-card";
import { api, useAction, useApi, useMe } from "@/lib/api";
import { shortDate } from "@/lib/format";
import type { Reflection } from "@/lib/types";

function ReflectionForm({ onDone }: { onDone: () => void }) {
  const { isAdmin } = useMe();
  const share = useAction(
    (values: Record<string, string>) => api("/reflections", "POST", values),
    {
      success: isAdmin ? "Shared with the Sangat." : "Thank you. An admin will review it shortly.",
      onSuccess: onDone,
    },
  );
  return (
    <form className="grid gap-5" onSubmit={(e) => share.mutate(readForm(e))}>
      <TextField label="Title" name="title" required minLength={2} maxLength={160} />
      <LongTextField
        label="Your words"
        name="body"
        rows={8}
        className="min-h-48"
        required
        maxLength={10000}
      />
      <ChoiceField
        label="Who can read this?"
        name="visibility"
        options={{ members: "Only our Sangat members", public: "Anyone who visits the website" }}
        hint="Your name is shown with it."
      />
      <SubmitButton pending={share.isPending}>Share</SubmitButton>
    </form>
  );
}

export function ShareReflectionButton({ variant }: Pick<React.ComponentProps<typeof Button>, "variant">) {
  const { isMember } = useMe();
  if (!isMember) return null;
  return (
    <FormDialog
      variant={variant}
      label="Share your experience"
      title="Share what is in your heart"
      description="An admin reads each experience before others see it."
    >
      {(close) => <ReflectionForm onDone={close} />}
    </FormDialog>
  );
}

export function Reflections() {
  const reflections = useApi<Reflection[]>("/reflections");
  const { isMember, isAdmin } = useMe();
  const remove = useAction((id: string) => api(`/reflections/${id}`, "DELETE"), {
    success: "It was removed.",
  });
  return (
    <Loaded query={reflections} empty="The first experiences will appear here soon.">
      {(items) => (
        <div className="grid gap-5">
          {items.map((item) => (
            <WrittenCard
              key={item.id}
              title={item.title}
              status={item.status}
              body={item.body}
              byline={
                <>
                  {item.author_name} · {shortDate(item.created_at)}
                  {isMember && item.visibility === "members" && " · Members only"}
                </>
              }
              footer={
                (item.is_mine || isAdmin) && (
                  <ConfirmButton
                    size="sm"
                    variant="ghost"
                    className="ml-auto"
                    question={`Delete “${item.title}”?`}
                    detail="This cannot be undone."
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
