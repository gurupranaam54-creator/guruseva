"use client";

import { Loaded } from "@/components/feedback";
import { Button } from "@/components/ui/button";
import { WrittenCard } from "@/components/written-card";
import { api, useAction, useApi } from "@/lib/api";
import type { ReviewItem } from "@/lib/types";

const TYPES = { event: "Gathering", prayer: "Prayer request", reflection: "Experience" };

export function ReviewQueue() {
  const queue = useApi<ReviewItem[]>("/admin/review");
  const decide = useAction(
    ({ item, decision }: { item: ReviewItem; decision: "approved" | "rejected" }) =>
      api(`/admin/review/${item.type}/${item.id}`, "POST", { decision }),
    { success: "Done." },
  );
  return (
    <Loaded query={queue} empty="Nothing is waiting for review. Jai Guruji!">
      {(items) => (
        <div className="grid gap-5">
          {items.map((item) => (
            <WrittenCard
              key={item.id}
              title={item.title}
              body={item.body}
              byline={`${TYPES[item.type]} · ${item.author_name} · ${item.detail}`}
              footer={
                <>
                  <Button
                    disabled={decide.isPending}
                    onClick={() => decide.mutate({ item, decision: "approved" })}
                  >
                    Approve
                  </Button>
                  <Button
                    variant="outline"
                    disabled={decide.isPending}
                    onClick={() => decide.mutate({ item, decision: "rejected" })}
                  >
                    Do not publish
                  </Button>
                </>
              }
            />
          ))}
        </div>
      )}
    </Loaded>
  );
}
