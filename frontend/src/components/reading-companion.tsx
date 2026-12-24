"use client";

import { useMutation } from "@tanstack/react-query";

import { ExternalLink, Panel } from "@/components/site/section";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import type { Reading } from "@/lib/types";

export function ReadingCompanion() {
  const next = useMutation({
    mutationFn: (current?: string) =>
      api<Reading>(`/readings/random${current ? `?exclude=${current}` : ""}`),
  });
  const reading = next.data;

  return (
    <Panel className="mx-auto max-w-2xl text-center">
      <div aria-live="polite" className="grid min-h-44 place-content-center gap-4">
        {next.isError ? (
          <p>{next.error.message}</p>
        ) : reading ? (
          <>
            <h3 className="text-3xl">{reading.title}</h3>
            <p className="whitespace-pre-line">{reading.body}</p>
            <p className="text-muted-foreground text-base">
              Reflection based on:{" "}
              {reading.source_url ? (
                <ExternalLink href={reading.source_url}>{reading.source}</ExternalLink>
              ) : (
                reading.source
              )}
            </p>
          </>
        ) : (
          <p className="font-heading text-deep text-2xl">
            Jai Guruji. Take a quiet moment and receive a reading with an open heart.
          </p>
        )}
      </div>
      <Button className="mt-6" disabled={next.isPending} onClick={() => next.mutate(reading?.id)}>
        {reading ? "Another reading" : "Receive a reading"}
      </Button>
    </Panel>
  );
}
