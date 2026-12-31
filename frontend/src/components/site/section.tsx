import { ArrowUpRightIcon } from "lucide-react";

import { cn } from "@/lib/utils";

export function Section({
  muted = false,
  className,
  children,
  ...props
}: React.ComponentProps<"section"> & { muted?: boolean }) {
  return (
    <section className={cn("py-16 sm:py-24", muted && "via-muted bg-linear-to-b from-transparent via-50% to-transparent")} {...props}>
      <div className={cn("shell", className)}>{children}</div>
    </section>
  );
}

/** A section's title on the left with its content beside it, stacked on phones. */
export function SplitSection({
  title,
  about,
  children,
  ...props
}: React.ComponentProps<typeof Section> & { title: string; about?: React.ReactNode }) {
  return (
    <Section {...props} className="grid gap-8 md:grid-cols-[1fr_1.7fr] md:gap-16">
      <div>
        <h2 className="text-3xl">{title}</h2>
        {about && <p className="text-muted-foreground mt-3">{about}</p>}
      </div>
      <div className="min-w-0">{children}</div>
    </Section>
  );
}

export function PageHeader({
  title,
  action,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
      <div className="max-w-2xl">
        <h1 className="text-3xl sm:text-4xl">{title}</h1>
        {children && <p className="text-muted-foreground mt-2">{children}</p>}
      </div>
      {action}
    </header>
  );
}

export function ExternalLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-primary font-medium underline-offset-4 hover:underline"
    >
      {children}
      <ArrowUpRightIcon className="ml-0.5 inline size-4" aria-hidden="true" />
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  );
}
