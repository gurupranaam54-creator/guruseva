import type { Metadata } from "next";

import { AppShell } from "@/components/site/app-shell";

export const metadata: Metadata = { robots: { index: false } };

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
