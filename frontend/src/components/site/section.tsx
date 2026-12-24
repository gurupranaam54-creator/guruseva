import { cn } from "@/lib/utils";

const TONES = { plain: "", lavender: "bg-lavender", cream: "bg-cream" };

export function Section({
  tone = "plain",
  className,
  children,
  ...props
}: React.ComponentProps<"section"> & { tone?: keyof typeof TONES }) {
  return (
    <section className={cn("patterned py-14 sm:py-20", TONES[tone])} {...props}>
      <div className={cn("shell", className)}>{children}</div>
    </section>
  );
}

export function Intro({
  eyebrow,
  title,
  children,
  as: Heading = "h2",
}: {
  eyebrow: string;
  title: string;
  children?: React.ReactNode;
  as?: "h1" | "h2";
}) {
  return (
    <div className="mx-auto mb-10 max-w-2xl text-center">
      <span className="eyebrow">{eyebrow}</span>
      <Heading className="mt-3 text-4xl sm:text-5xl">{title}</Heading>
      <div className="bg-gold mx-auto my-5 h-px w-14" />
      {children && <div className="text-muted-foreground text-lg">{children}</div>}
    </div>
  );
}

export function Panel({ className, ...props }: React.ComponentProps<"article">) {
  return (
    <article
      className={cn("bg-card rounded-xl border p-6 shadow-[0_5px_20px_#4935520d] sm:p-7", className)}
      {...props}
    />
  );
}

export function ExternalLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-primary border-gold hover:text-gold-ink border-b pb-0.5 font-bold"
    >
      {children} <span aria-hidden="true">↗</span>
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  );
}
