"use client";

import { useId } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

function Field({
  id,
  label,
  hint,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid content-start gap-1.5">
      <Label htmlFor={id} className="text-base">
        {label}
      </Label>
      {children}
      {hint && (
        <p id={`${id}-hint`} className="text-muted-foreground text-sm">
          {hint}
        </p>
      )}
    </div>
  );
}

type Common = { label: string; hint?: string };

export function TextField({ label, hint, ...props }: Common & React.ComponentProps<"input">) {
  const id = useId();
  return (
    <Field id={id} label={label} hint={hint}>
      <Input id={id} aria-describedby={hint && `${id}-hint`} {...props} />
    </Field>
  );
}

export function LongTextField({ label, hint, ...props }: Common & React.ComponentProps<"textarea">) {
  const id = useId();
  return (
    <Field id={id} label={label} hint={hint}>
      <Textarea id={id} rows={4} aria-describedby={hint && `${id}-hint`} {...props} />
    </Field>
  );
}

/** The phone's own picker is easier for most people than a custom dropdown. */
export function ChoiceField({
  label,
  hint,
  options,
  className,
  ...props
}: Common & React.ComponentProps<"select"> & { options: Record<string, string> }) {
  const id = useId();
  return (
    <Field id={id} label={label} hint={hint}>
      <select
        id={id}
        aria-describedby={hint && `${id}-hint`}
        className={cn(
          "border-input bg-card focus-visible:border-ring focus-visible:ring-ring/50 h-11 w-full rounded-lg border px-3 text-base outline-none focus-visible:ring-3",
          className,
        )}
        {...props}
      >
        {Object.entries(options).map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
    </Field>
  );
}

export function CheckField({ label, ...props }: { label: string } & React.ComponentProps<"input">) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input type="checkbox" className="accent-primary mt-1 size-5 shrink-0" {...props} />
      <span>{label}</span>
    </label>
  );
}

export function SubmitButton({ pending, children }: { pending: boolean; children: React.ReactNode }) {
  return (
    <Button type="submit" disabled={pending} className="w-full sm:w-fit">
      {pending ? "One moment…" : children}
    </Button>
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
