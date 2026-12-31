"use client";

import { format, parseISO } from "date-fns";
import { CalendarIcon } from "lucide-react";
import { useId, useState } from "react";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type Common = { label: string; hint?: string };

function Labelled({ id, label, hint, children }: Common & { id: string; children: React.ReactNode }) {
  return (
    <Field className="content-start">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {children}
      {hint && <FieldDescription id={`${id}-hint`}>{hint}</FieldDescription>}
    </Field>
  );
}

export function TextField({ label, hint, ...props }: Common & React.ComponentProps<"input">) {
  const id = useId();
  return (
    <Labelled id={id} label={label} hint={hint}>
      <Input id={id} aria-describedby={hint && `${id}-hint`} {...props} />
    </Labelled>
  );
}

export function LongTextField({ label, hint, ...props }: Common & React.ComponentProps<"textarea">) {
  const id = useId();
  return (
    <Labelled id={id} label={label} hint={hint}>
      <Textarea id={id} rows={4} aria-describedby={hint && `${id}-hint`} {...props} />
    </Labelled>
  );
}

/** Starts on the first option unless told otherwise, and is sent with its form by name. */
export function ChoiceField({
  label,
  hint,
  options,
  name,
  value,
  defaultValue = Object.keys(options)[0],
  onChange,
}: Common & {
  options: Record<string, string>;
  name?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
}) {
  const id = useId();
  return (
    <Labelled id={id} label={label} hint={hint}>
      <Select
        items={options}
        name={name}
        value={value}
        defaultValue={value === undefined ? defaultValue : undefined}
        onValueChange={(next) => next !== null && onChange?.(next)}
      >
        <SelectTrigger id={id} aria-describedby={hint && `${id}-hint`} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent alignItemWithTrigger={false}>
          {Object.entries(options).map(([key, text]) => (
            <SelectItem key={key} value={key}>
              {text}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Labelled>
  );
}

const asDay = (date: Date) => format(date, "yyyy-MM-dd");

/**
 * A calendar for the day and a box for the time. The value is "2027-01-04T17:40",
 * and either half may be empty while it is being chosen.
 */
export function DateTimeField({
  label,
  name,
  value,
  onChange,
}: {
  label: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [day = "", time = ""] = value.split("T");
  const date = day ? parseISO(day) : undefined;
  return (
    <Labelled id={id} label={label}>
      <div className="grid grid-cols-[1fr_8rem] gap-2">
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger
            render={
              <Button
                id={id}
                variant="outline"
                className="border-input justify-start bg-transparent px-2.5 font-normal"
              />
            }
          >
            <CalendarIcon className="text-muted-foreground" />
            {date ? format(date, "EEE, MMM d, yyyy") : "Choose a day"}
          </PopoverTrigger>
          <PopoverContent align="start" className="w-auto p-1">
            <Calendar
              mode="single"
              required
              selected={date}
              defaultMonth={date}
              onSelect={(chosen) => {
                onChange(`${asDay(chosen)}T${time}`);
                setOpen(false);
              }}
            />
          </PopoverContent>
        </Popover>
        <Input
          type="time"
          required
          aria-label={`${label}, time`}
          value={time}
          onChange={(e) => onChange(`${day}T${e.target.value}`)}
        />
      </div>
      {/* Lets the browser point out a missing day the way it does for any other field. */}
      <input
        className="pointer-events-none -mt-3 h-0 w-full opacity-0"
        tabIndex={-1}
        aria-hidden="true"
        required
        name={name}
        value={day && value}
        onChange={() => undefined}
      />
    </Labelled>
  );
}

/** Sends "on" when ticked, like an ordinary HTML checkbox. */
export function CheckField({
  label,
  name,
  defaultChecked,
}: {
  label: string;
  name: string;
  defaultChecked?: boolean;
}) {
  const id = useId();
  return (
    <Field orientation="horizontal" className="items-start">
      <Checkbox id={id} name={name} defaultChecked={defaultChecked} className="mt-0.5" />
      <FieldLabel htmlFor={id} className="font-normal">
        {label}
      </FieldLabel>
    </Field>
  );
}

export function SubmitButton({ pending, children }: { pending: boolean; children: React.ReactNode }) {
  return (
    <Button type="submit" disabled={pending} className="w-full sm:w-fit">
      {pending ? "One moment…" : children}
    </Button>
  );
}

/** A button that opens a form. Closing it discards the form, so it opens empty each time. */
export function FormDialog({
  label,
  title,
  description,
  children,
  ...button
}: Omit<React.ComponentProps<typeof Button>, "title" | "children"> & {
  label: React.ReactNode;
  title: string;
  description?: string;
  children: (close: () => void) => React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    // A stray tap outside must not throw away something a person has written.
    <Dialog open={open} onOpenChange={setOpen} disablePointerDismissal>
      <DialogTrigger render={<Button {...button} />}>{label}</DialogTrigger>
      <DialogContent className="max-h-[90dvh] gap-6 overflow-y-auto p-6 sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold">{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {children(() => setOpen(false))}
      </DialogContent>
    </Dialog>
  );
}

/** Reads a submitted form as trimmed text values. */
export function readForm(event: React.FormEvent<HTMLFormElement>): Record<string, string> {
  event.preventDefault();
  const values: Record<string, string> = {};
  new FormData(event.currentTarget).forEach((value, key) => {
    // Passwords may begin or end with a space on purpose.
    values[key] = key === "password" ? String(value) : String(value).trim();
  });
  return values;
}
