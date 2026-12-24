"use client";

import { PlusIcon, XIcon } from "lucide-react";
import { useState } from "react";

import { ChoiceField, LongTextField, readForm, SubmitButton, TextField } from "@/components/form";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { api, useAction, useMe } from "@/lib/api";
import { fromPacificInput, toPacificInput } from "@/lib/format";
import type { SangatEvent } from "@/lib/types";

import { FORMATS, KINDS } from "./event-card";

interface NeedDraft {
  key: number;
  title: string;
  people_needed: number;
}

function SevaDrafts({ needs, onChange }: { needs: NeedDraft[]; onChange: (n: NeedDraft[]) => void }) {
  const update = (key: number, change: Partial<NeedDraft>) =>
    onChange(needs.map((need) => (need.key === key ? { ...need, ...change } : need)));
  return (
    <fieldset className="grid gap-3">
      <legend className="mb-2 font-medium">Seva needed (optional)</legend>
      {needs.map((need) => (
        <div key={need.key} className="grid grid-cols-[1fr_6rem_auto] items-end gap-2">
          <TextField
            label="Seva"
            placeholder="Chai prasad"
            required
            minLength={2}
            maxLength={120}
            value={need.title}
            onChange={(e) => update(need.key, { title: e.target.value })}
          />
          <TextField
            label="People"
            type="number"
            min={1}
            max={100}
            required
            value={need.people_needed || ""}
            onChange={(e) => update(need.key, { people_needed: Number(e.target.value) })}
          />
          <Button
            type="button"
            variant="ghost"
            aria-label={`Remove ${need.title || "seva"}`}
            onClick={() => onChange(needs.filter((n) => n.key !== need.key))}
          >
            <XIcon />
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="w-fit"
        onClick={() =>
          onChange([
            ...needs,
            { key: Math.max(0, ...needs.map((n) => n.key)) + 1, title: "", people_needed: 1 },
          ])
        }
      >
        <PlusIcon /> Add seva
      </Button>
    </fieldset>
  );
}

function EventForm({ event, onDone }: { event?: SangatEvent; onDone: () => void }) {
  const { isAdmin } = useMe();
  const [format, setFormat] = useState(event?.format ?? "in_person");
  const [needs, setNeeds] = useState<NeedDraft[]>([]);

  const save = useAction(
    async (v: Record<string, string>) => {
      const body = {
        kind: v.kind,
        format,
        title: v.title,
        description: v.description,
        starts_at: fromPacificInput(v.starts_at),
        ends_at: fromPacificInput(v.ends_at),
        venue: v.venue || null,
        address: v.address || null,
        parking_notes: v.parking_notes || null,
        meeting_url: v.meeting_url || null,
        capacity: v.capacity ? Number(v.capacity) : null,
      };
      if (event) {
        await api(`/events/${event.id}`, "PUT", body);
        for (const { title, people_needed } of needs)
          await api(`/events/${event.id}/seva`, "POST", { title, people_needed });
        return;
      }
      await api("/events", "POST", {
        ...body,
        seva_needs: needs.map(({ title, people_needed }) => ({ title, people_needed })),
        repeat_weeks: Number(v.repeat_weeks || 1),
      });
    },
    {
      success: isAdmin ? "The gathering is saved." : "Thank you! An admin will review it shortly.",
      onSuccess: onDone,
    },
  );

  return (
    <form className="grid gap-5" onSubmit={(e) => save.mutate(readForm(e))}>
      <TextField
        label="Title"
        name="title"
        required
        minLength={2}
        maxLength={160}
        defaultValue={event?.title}
        placeholder="Satsang at our home"
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <ChoiceField label="Type" name="kind" options={KINDS} defaultValue={event?.kind} />
        <ChoiceField
          label="How people join"
          options={FORMATS}
          value={format}
          onChange={(e) => setFormat(e.target.value as SangatEvent["format"])}
        />
        <TextField
          label="Starts (Pacific Time)"
          name="starts_at"
          type="datetime-local"
          required
          defaultValue={event && toPacificInput(event.starts_at)}
        />
        <TextField
          label="Ends (Pacific Time)"
          name="ends_at"
          type="datetime-local"
          required
          defaultValue={event && toPacificInput(event.ends_at)}
        />
      </div>
      <LongTextField
        label="Description"
        name="description"
        maxLength={5000}
        defaultValue={event?.description}
      />
      {format !== "online" && (
        <>
          <TextField
            label="Venue"
            name="venue"
            maxLength={160}
            defaultValue={event?.venue ?? ""}
            placeholder="Sharma family home"
          />
          <TextField
            label="Address"
            name="address"
            required
            maxLength={300}
            defaultValue={event?.address ?? ""}
            hint="Only approved members can see this."
          />
          <TextField
            label="Parking"
            name="parking_notes"
            maxLength={1000}
            defaultValue={event?.parking_notes ?? ""}
          />
        </>
      )}
      {format !== "in_person" && (
        <TextField
          label="Zoom or meeting link"
          name="meeting_url"
          type="url"
          defaultValue={event?.meeting_url ?? ""}
          hint="Only approved members can see this."
        />
      )}
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          label="Most people you can host"
          name="capacity"
          type="number"
          min={1}
          max={5000}
          defaultValue={event?.capacity ?? ""}
          hint="Leave empty for no limit."
        />
        {isAdmin && !event && (
          <TextField
            label="Repeat weekly"
            name="repeat_weeks"
            type="number"
            min={1}
            max={26}
            defaultValue={1}
            hint="Number of weeks. 1 means once."
          />
        )}
      </div>
      <SevaDrafts needs={needs} onChange={setNeeds} />
      <SubmitButton pending={save.isPending}>
        {event || isAdmin ? "Save gathering" : "Send for approval"}
      </SubmitButton>
    </form>
  );
}

function EventDialog({
  event,
  trigger,
  label,
}: {
  event?: SangatEvent;
  trigger: React.ReactElement;
  label: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger}>{label}</DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{event ? "Edit gathering" : "Host a gathering"}</DialogTitle>
          <DialogDescription className="text-base">
            All times are Portland time.
          </DialogDescription>
        </DialogHeader>
        <EventForm event={event} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

export function EditEventButton({ event }: { event: SangatEvent }) {
  return (
    <EventDialog event={event} trigger={<Button size="sm" variant="outline" />} label="Edit" />
  );
}

export function HostEventButton() {
  const { isMember } = useMe();
  return isMember && <EventDialog trigger={<Button />} label="Host a gathering" />;
}
