"use client";

import type { UseQueryResult } from "@tanstack/react-query";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { useMe } from "@/lib/api";
import type { ReviewStatus } from "@/lib/types";

/** A calm message in place of content, with an optional next step. */
export function Notice({
  title,
  children,
  action,
  ...props
}: React.ComponentProps<"div"> & { title?: string; action?: React.ReactNode }) {
  return (
    <Empty className="bg-card border border-solid py-10" {...props}>
      <EmptyHeader className="max-w-md">
        {title && (
          <EmptyTitle className="text-xl font-semibold">
            <h2>{title}</h2>
          </EmptyTitle>
        )}
        {children && <EmptyDescription className="text-base">{children}</EmptyDescription>}
      </EmptyHeader>
      {action && <EmptyContent className="flex-row justify-center">{action}</EmptyContent>}
    </Empty>
  );
}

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
        <Skeleton className="h-28 rounded-xl" />
        <Skeleton className="h-28 rounded-xl" />
      </div>
    );
  }
  if (query.isError) {
    return (
      <Notice
        role="alert"
        action={
          <Button variant="outline" onClick={() => query.refetch()}>
            Try again
          </Button>
        }
      >
        {query.error.message}
      </Notice>
    );
  }
  if (query.data.length === 0) return <Notice>{empty}</Notice>;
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
  const { user, isMember, isAdmin, isPending, error } = useMe();
  if (isPending) {
    return (
      <div className="grid gap-4" aria-busy="true" aria-label="Loading">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-48 rounded-xl" />
      </div>
    );
  }
  if (!user && error) return <Notice role="alert">{error.message}</Notice>;
  if (!user) {
    return (
      <Notice
        title="This page is for our Sangat"
        action={
          <>
            <Button nativeButton={false} render={<Link href="/login" />}>
              Sign in
            </Button>
            <Button variant="outline" nativeButton={false} render={<Link href="/register" />}>
              Become a member
            </Button>
          </>
        }
      >
        Please sign in, or ask to join us.
      </Notice>
    );
  }
  if (!isMember) {
    return (
      <Notice title={`Jai Guruji, ${user.full_name}`}>
        {user.status === "pending"
          ? "Thank you for asking to join. An admin will review your request, and we will email you once it is approved."
          : "Your membership is not active. Please speak with a Sangat admin."}
      </Notice>
    );
  }
  if (adminOnly && !isAdmin) return <Notice>Only admins can open this page.</Notice>;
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
