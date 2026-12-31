"use client";

import { PlusIcon, XIcon } from "lucide-react";
import { useState } from "react";

import {
  ChoiceField,
  DateTimeField,
  FormDialog,
  LongTextField,
  readForm,
  SubmitButton,
  TextField,
} from "@/components/form";
import { Button } from "@/components/ui/button";
import { FieldLegend, FieldSet } from "@/components/ui/field";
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
    <FieldSet className="gap-3">
      <FieldLegend variant="label">Seva needed (optional)</FieldLegend>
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
            size="icon"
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
    </FieldSet>
  );
}

function EventForm({ event, onDone }: { event?: SangatEvent; onDone: () => void }) {
  const { isAdmin } = useMe();
  const [format, setFormat] = useState(event?.format ?? "in_person");
  const [starts, setStarts] = useState(event ? toPacificInput(event.starts_at) : "");
  const [ends, setEnds] = useState(event ? toPacificInput(event.ends_at) : "");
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
          onChange={(value) => setFormat(value as SangatEvent["format"])}
        />
        <DateTimeField
          label="Starts (Pacific Time)"
          name="starts_at"
          value={starts}
          onChange={(value) => {
            setStarts(value);
            // Nearly every gathering ends on the day it began.
            const [oldDay] = starts.split("T");
            const [endDay, endTime = ""] = ends.split("T");
            if (endDay === oldDay) setEnds(`${value.split("T")[0]}T${endTime}`);
          }}
        />
        <DateTimeField label="Ends (Pacific Time)" name="ends_at" value={ends} onChange={setEnds} />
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

const TIMES = "All times are Portland time.";

export function EditEventButton({ event }: { event: SangatEvent }) {
  return (
    <FormDialog size="sm" variant="outline" label="Edit" title="Edit gathering" description={TIMES}>
      {(close) => <EventForm event={event} onDone={close} />}
    </FormDialog>
  );
}

export function HostEventButton() {
  const { isMember } = useMe();
  if (!isMember) return null;
  return (
    <FormDialog
      label={
        <>
          <PlusIcon /> Host a gathering
        </>
      }
      title="Host a gathering"
      description={TIMES}
    >
      {(close) => <EventForm onDone={close} />}
    </FormDialog>
  );
}
