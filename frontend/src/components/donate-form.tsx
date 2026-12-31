"use client";

import { useState } from "react";

import { Notice } from "@/components/feedback";
import { readForm, SubmitButton, TextField } from "@/components/form";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FieldLegend, FieldSet } from "@/components/ui/field";
import { Skeleton } from "@/components/ui/skeleton";
import { api, useAction, useMe, useSiteConfig } from "@/lib/api";

const AMOUNTS = [21, 51, 101, 251];

export function DonateForm() {
  const config = useSiteConfig();
  const { user, isPending } = useMe();
  const [amount, setAmount] = useState("51");
  const checkout = useAction(
    (values: Record<string, string>) =>
      api<{ checkout_url: string }>("/donations/checkout", "POST", {
        donor_name: values.donor_name,
        donor_email: values.donor_email,
        amount_cents: Math.round(Number(amount) * 100),
      }),
    { onSuccess: ({ checkout_url }) => window.location.assign(checkout_url) },
  );

  if (!config || isPending) return <Skeleton className="h-80 rounded-xl" />;
  if (!config.donations_enabled) {
    return (
      <Notice>Online donations will open soon. Thank you for your love and patience.</Notice>
    );
  }
  return (
    <Card className="text-base">
      <CardContent>
        <form className="grid gap-6" onSubmit={(e) => checkout.mutate(readForm(e))}>
          <FieldSet>
            <FieldLegend variant="label">Choose an amount</FieldLegend>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {AMOUNTS.map((value) => (
                <Button
                  key={value}
                  type="button"
                  variant={amount === String(value) ? "default" : "outline"}
                  aria-pressed={amount === String(value)}
                  onClick={() => setAmount(String(value))}
                >
                  ${value}
                </Button>
              ))}
            </div>
          </FieldSet>
          <TextField
            label="Amount in US dollars"
            type="number"
            inputMode="decimal"
            min={1}
            max={25000}
            step="0.01"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
          <TextField
            label="Your name"
            name="donor_name"
            autoComplete="name"
            required
            minLength={2}
            maxLength={120}
            defaultValue={user?.full_name}
          />
          <TextField
            label="Email for your receipt"
            name="donor_email"
            type="email"
            autoComplete="email"
            required
            defaultValue={user?.email}
          />
          <SubmitButton pending={checkout.isPending}>Continue to payment</SubmitButton>
          <p className="text-muted-foreground text-sm">
            Donations go to {config.nonprofit_legal_name} (EIN {config.nonprofit_ein}). Payment is
            handled by Stripe, and we never see your card number.
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
