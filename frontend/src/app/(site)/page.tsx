import { ArrowRightIcon, HandHeartIcon, NotebookPenIcon, type LucideIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { EventRows, NextGathering } from "@/components/events/event-list";
import { RadioTile } from "@/components/radio-tile";
import { ReadingCompanion } from "@/components/reading-companion";
import { ExternalLink, Section } from "@/components/site/section";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function Hero() {
  return (
    <section className="relative isolate -mt-16 pt-16">
      <div className="hero-photo absolute inset-0 -z-10">
        <Image
          src="/images/portland.webp"
          alt="Portland at dusk, with Mount Hood on the horizon"
          fill
          preload
          className="object-cover object-[35%_0%]"
        />
        {/* Shade behind the words, so they stay easy to read over the city. */}
        <div className="absolute inset-0 bg-linear-to-b from-transparent via-black/55 via-45% to-black/70 md:bg-[radial-gradient(46rem_22rem_at_26%_60%,rgb(0_0_0/0.75),rgb(0_0_0/0.5)_45%,transparent)]" />
      </div>
      <div className="shell grid items-center gap-8 pt-10 pb-10 md:min-h-[36rem] md:grid-cols-[1.35fr_1fr] md:gap-14 md:pt-14">
        <div className="text-white md:order-first md:pt-24">
          <p lang="hi" className="font-medium text-white/90">
            ॐ नमः शिवाय · जय गुरुजी · शुक्राना गुरुजी
          </p>
          <h1 className="mt-3 text-4xl sm:text-5xl lg:text-6xl">
            Welcome to Guruji’s Sangat in Portland
          </h1>
          <p className="mt-4 max-w-md text-lg text-white/90">
            Join us in remembrance of Guruji through shabads, Shiv Puran reading and the sharing of
            satsangs.
          </p>
        </div>
        <Image
          src="/images/shivling.webp"
          alt="The Shivling at Bade Mandir"
          width={639}
          height={425}
          preload
          className="order-first aspect-[3/2] w-full rounded-3xl object-cover object-[46%_50%] shadow-2xl ring-4 ring-white/25 md:order-none md:aspect-square"
        />
      </div>
      <div className="shell pb-4">
        <NextGathering />
      </div>
    </section>
  );
}

function Tile({ className, ...props }: React.ComponentProps<"section">) {
  return (
    <section
      className={cn("bg-card ring-foreground/10 reveal rounded-2xl p-5 ring-1 sm:p-7", className)}
      {...props}
    />
  );
}

/** A tile that is one large link. */
function LinkTile({
  href,
  icon: Icon,
  title,
  children,
}: {
  href: string;
  icon: LucideIcon;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="group bg-card ring-foreground/10 focus-visible:ring-ring reveal flex gap-4 rounded-2xl p-5 ring-1 transition-shadow outline-none hover:shadow-lg focus-visible:ring-3 sm:p-7"
    >
      <span className="bg-secondary text-primary grid size-12 shrink-0 place-content-center rounded-xl">
        <Icon className="size-6" aria-hidden="true" />
      </span>
      <span className="flex-1">
        <h2 className="text-xl">{title}</h2>
        <span className="text-muted-foreground mt-1 block">{children}</span>
      </span>
      <ArrowRightIcon
        aria-hidden="true"
        className="text-muted-foreground mt-1 size-5 shrink-0 transition-transform group-hover:translate-x-1"
      />
    </Link>
  );
}

export default function HomePage() {
  return (
    <>
      <Hero />

      <div className="shell grid gap-4 py-10 sm:py-14 lg:grid-cols-5">
        <Tile className="lg:col-span-3">
          <div className="mb-4 flex items-center justify-between gap-4">
            <h2 className="text-2xl">Upcoming gatherings</h2>
            <Button
              variant="link"
              className="px-0"
              nativeButton={false}
              render={<Link href="/events" />}
            >
              See all
            </Button>
          </div>
          <EventRows limit={4} />
        </Tile>
        <RadioTile className="reveal lg:col-span-2" />

        <Tile id="reading" className="lg:col-span-3 lg:row-span-2">
          <Image
            src="/images/japanese-garden.webp"
            alt="A small waterfall and stone lantern in the Portland Japanese Garden"
            width={1500}
            height={1000}
            className="mb-6 h-44 w-full rounded-xl object-cover object-[50%_72%] sm:h-52"
          />
          <h2 className="mb-4 text-2xl">A reading for you</h2>
          <ReadingCompanion />
          <p className="text-muted-foreground mt-6 max-w-prose text-sm">
            Chosen at random from the published teachings and books. It is not Guruji speaking, and
            not a substitute for professional care.
          </p>
        </Tile>
        <div className="grid gap-4 lg:col-span-2 lg:row-span-2">
          <LinkTile href="/members/prayers" icon={HandHeartIcon} title="Prayer requests">
            Members can ask the Sangat to pray with them, by name or anonymously.
          </LinkTile>
          <LinkTile href="/reflections" icon={NotebookPenIcon} title="Experiences">
            Read feelings, memories and satsangs shared by devotees, and add your own.
          </LinkTile>
        </div>
      </div>

      <Section id="about" className="grid items-center gap-10 md:grid-cols-[1fr_1.35fr] md:gap-16">
        <figure className="reveal">
          <Image
            src="/images/multnomah-falls.webp"
            alt="Multnomah Falls and its footbridge, among autumn leaves"
            width={1100}
            height={1648}
            className="aspect-[4/3] w-full rounded-3xl object-cover object-[50%_45%] md:aspect-[3/4]"
          />
          <figcaption className="text-muted-foreground mt-2 text-sm">
            Multnomah Falls, near Portland
          </figcaption>
        </figure>
        <div className="grid max-w-prose gap-4 text-lg">
          <h2 className="text-3xl sm:text-4xl">About Guruji</h2>
          <p>
            Devotees remember Guruji as their spiritual master and as a form of Lord Shiva.
            According to the Guruji Maharaj website, he was born in Dugri, Punjab, and welcomed
            people from all backgrounds to his satsangs.
          </p>
          <p>
            His message centered on love for God, compassion, practical spirituality, selfless
            service and the unity of all religions.
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-3 text-base">
            <Button nativeButton={false} render={<Link href="/teachings" />}>
              Teachings &amp; library
            </Button>
            <ExternalLink href="https://www.gurujimaharaj.com/about-guruji-en.html">
              Read the original account
            </ExternalLink>
          </div>
        </div>
      </Section>
    </>
  );
}
