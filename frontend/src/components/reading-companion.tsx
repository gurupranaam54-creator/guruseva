"use client";

import { useMutation } from "@tanstack/react-query";

import { ExternalLink } from "@/components/site/section";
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
    <div>
      <div aria-live="polite">
        {next.isError ? (
          <p>{next.error.message}</p>
        ) : reading ? (
          <>
            <h3 className="text-xl">{reading.title}</h3>
            <p className="mt-3 max-w-prose text-lg whitespace-pre-line">{reading.body}</p>
            <p className="text-muted-foreground mt-4 text-sm">
              Reflection based on:{" "}
              {reading.source_url ? (
                <ExternalLink href={reading.source_url}>{reading.source}</ExternalLink>
              ) : (
                reading.source
              )}
            </p>
          </>
        ) : (
          <p className="max-w-prose text-xl text-balance">
            Jai Guruji. Take a quiet moment and receive a reading with an open heart.
          </p>
        )}
      </div>
      <Button
        className="mt-6"
        variant={reading ? "outline" : "default"}
        disabled={next.isPending}
        onClick={() => next.mutate(reading?.id)}
      >
        {reading ? "Another reading" : "Receive a reading"}
      </Button>
    </div>
  );
}
