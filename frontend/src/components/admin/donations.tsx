"use client";

import { Notice } from "@/components/feedback";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useApi } from "@/lib/api";
import { dollars, shortDate } from "@/lib/format";
import type { DonationSummary } from "@/lib/types";

export function Donations() {
  const summary = useApi<DonationSummary>("/donations");
  if (summary.isError) return <Notice role="alert">{summary.error.message}</Notice>;
  if (!summary.data) return <Skeleton className="h-40 rounded-xl" />;
  const { total_paid_cents, paid_count, donations } = summary.data;
  return (
    <div className="grid gap-8">
      <p>
        <span className="block text-4xl font-semibold tracking-tight tabular-nums">
          {dollars(total_paid_cents)}
        </span>
        <span className="text-muted-foreground">
          from {paid_count} {paid_count === 1 ? "donation" : "donations"}
        </span>
      </p>
      {donations.length > 0 && (
        <Card>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Donor</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {donations.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>{shortDate(item.created_at)}</TableCell>
                    <TableCell>{item.donor_name}</TableCell>
                    <TableCell>{item.donor_email}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {dollars(item.amount_cents)}
                      {item.status === "refunded" && " (refunded)"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
