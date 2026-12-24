"use client";

import { useRef } from "react";

import { Loaded, ReviewBadge } from "@/components/feedback";
import { ChoiceField, LongTextField, readForm, SubmitButton, TextField } from "@/components/form";
import { Panel } from "@/components/site/section";
import { Button } from "@/components/ui/button";
import { api, useAction, useApi, useMe } from "@/lib/api";
import { shortDate } from "@/lib/format";
import type { Reflection } from "@/lib/types";

function WriteReflection() {
  const form = useRef<HTMLFormElement>(null);
  const { isAdmin } = useMe();
  const share = useAction(
    (values: Record<string, string>) => api("/reflections", "POST", values),
    {
      success: isAdmin ? "Shared with the Sangat." : "Thank you. An admin will review it shortly.",
      onSuccess: () => form.current?.reset(),
    },
  );
  return (
    <Panel>
      <h2 className="mb-5 text-3xl">Share what is in your heart</h2>
      <form ref={form} className="grid gap-5" onSubmit={(e) => share.mutate(readForm(e))}>
        <TextField label="Title" name="title" required minLength={2} maxLength={160} />
        <LongTextField label="Your words" name="body" rows={6} required maxLength={10000} />
        <ChoiceField
          label="Who can read this?"
          name="visibility"
          options={{ members: "Only our Sangat members", public: "Anyone who visits the website" }}
          hint="Your name is shown with it."
        />
        <SubmitButton pending={share.isPending}>Share</SubmitButton>
      </form>
    </Panel>
  );
}

export function Reflections() {
  const reflections = useApi<Reflection[]>("/reflections");
  const { isMember, isAdmin } = useMe();
  const remove = useAction((id: string) => api(`/reflections/${id}`, "DELETE"), {
    success: "It was removed.",
  });
  return (
    <div className="grid gap-6">
      {isMember && <WriteReflection />}
      <Loaded query={reflections} empty="The first experiences will appear here soon.">
        {(items) =>
          items.map((item) => (
            <Panel key={item.id}>
              <ReviewBadge status={item.status} />
              <h2 className="mt-1 text-3xl">{item.title}</h2>
              <p className="text-muted-foreground mt-1 text-base">
                {item.author_name} · {shortDate(item.created_at)}
                {isMember && item.visibility === "members" && " · Members only"}
              </p>
              <p className="mt-4 break-words whitespace-pre-line">{item.body}</p>
              {(item.is_mine || isAdmin) && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="mt-4 -ml-3"
                  onClick={() => {
                    if (window.confirm(`Delete "${item.title}"?`)) remove.mutate(item.id);
                  }}
                >
                  Delete
                </Button>
              )}
            </Panel>
          ))
        }
      </Loaded>
    </div>
  );
}
