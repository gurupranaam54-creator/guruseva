"use client";

import { MembersOnly } from "@/components/feedback";
import { CheckField, LongTextField, readForm, SubmitButton, TextField } from "@/components/form";
import { Panel } from "@/components/site/section";
import { api, useAction, useMe } from "@/lib/api";
import type { User } from "@/lib/types";

function Fields({ user }: { user: User }) {
  const save = useAction(
    (v: Record<string, string>) =>
      api("/auth/me", "PUT", {
        full_name: v.full_name,
        phone: v.phone,
        introduction: v.introduction,
        wants_announcement_emails: v.wants_announcement_emails === "on",
      }),
    { success: "Your profile is saved." },
  );
  return (
    <Panel>
      <form className="grid gap-5" onSubmit={(e) => save.mutate(readForm(e))}>
        <TextField label="Email" type="email" value={user.email} disabled readOnly />
        <TextField
          label="Your name"
          name="full_name"
          autoComplete="name"
          required
          minLength={2}
          maxLength={120}
          defaultValue={user.full_name}
        />
        <TextField
          label="Phone (optional)"
          name="phone"
          type="tel"
          autoComplete="tel"
          maxLength={40}
          defaultValue={user.phone ?? ""}
          hint="Only admins see this."
        />
        <LongTextField
          label="About you (optional)"
          name="introduction"
          maxLength={1000}
          defaultValue={user.introduction ?? ""}
          hint="Only admins see this."
        />
        <CheckField
          name="wants_announcement_emails"
          defaultChecked={user.wants_announcement_emails}
          label="Email me Sangat announcements"
        />
        <SubmitButton pending={save.isPending}>Save</SubmitButton>
      </form>
    </Panel>
  );
}

export function ProfileForm() {
  const { user } = useMe();
  return <MembersOnly>{user && <Fields user={user} />}</MembersOnly>;
}
