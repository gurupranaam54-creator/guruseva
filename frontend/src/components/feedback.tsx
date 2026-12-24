"use client";

import type { UseQueryResult } from "@tanstack/react-query";
import Link from "next/link";

import { Panel } from "@/components/site/section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useMe } from "@/lib/api";
import type { ReviewStatus } from "@/lib/types";

/** Shows loading, failure and empty states so each page only describes its content. */
export function Loaded<T>({
  query,
  empty,
  children,
}: {
  query: UseQueryResult<T[]>;
  empty: string;
  children: (items: T[]) => React.ReactNode;
}) {
  if (query.isPending) {
    return (
      <div className="grid gap-4" aria-busy="true" aria-label="Loading">
        <Skeleton className="h-36 rounded-xl" />
        <Skeleton className="h-36 rounded-xl" />
      </div>
    );
  }
  if (query.isError) {
    return (
      <Panel role="alert" className="text-center">
        <p>{query.error.message}</p>
        <Button variant="outline" className="mt-4" onClick={() => query.refetch()}>
          Try again
        </Button>
      </Panel>
    );
  }
  if (query.data.length === 0) {
    return <Panel className="text-muted-foreground text-center">{empty}</Panel>;
  }
  return children(query.data);
}

/** The server enforces access; this explains it kindly instead of showing errors. */
export function MembersOnly({
  adminOnly = false,
  children,
}: {
  adminOnly?: boolean;
  children: React.ReactNode;
}) {
  const { user, isMember, isAdmin, isPending } = useMe();
  if (isPending) return <Skeleton className="mx-auto h-48 max-w-xl rounded-xl" />;
  if (!user) {
    return (
      <Panel className="mx-auto max-w-xl text-center">
        <h2 className="text-3xl">This page is for our Sangat</h2>
        <p className="text-muted-foreground mt-3">Please sign in, or ask to join us.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button nativeButton={false} render={<Link href="/login" />}>
            Sign in
          </Button>
          <Button variant="outline" nativeButton={false} render={<Link href="/register" />}>
            Become a member
          </Button>
        </div>
      </Panel>
    );
  }
  if (!isMember) {
    return (
      <Panel className="mx-auto max-w-xl text-center">
        <h2 className="text-3xl">Jai Guruji, {user.full_name}</h2>
        <p className="text-muted-foreground mt-3">
          {user.status === "pending"
            ? "Thank you for asking to join. An admin will review your request, and we will email you once it is approved."
            : "Your membership is not active. Please speak with a Sangat admin."}
        </p>
      </Panel>
    );
  }
  if (adminOnly && !isAdmin) {
    return <Panel className="mx-auto max-w-xl text-center">Only admins can open this page.</Panel>;
  }
  return children;
}

export function ReviewBadge({ status }: { status: ReviewStatus }) {
  if (status === "approved") return null;
  return (
    <Badge variant={status === "pending" ? "outline" : "destructive"}>
      {status === "pending" ? "Waiting for review" : "Not approved"}
    </Badge>
  );
}
