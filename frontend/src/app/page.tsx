import Image from "next/image";
import Link from "next/link";

import { EventList } from "@/components/events/event-list";
import { ReadingCompanion } from "@/components/reading-companion";
import { Hero } from "@/components/site/hero";
import { ExternalLink, Intro, Panel, Section } from "@/components/site/section";
import { Button } from "@/components/ui/button";

const SOURCE = "https://www.gurujimaharaj.com";

const COMMANDMENTS = [
  {
    part: "Part One",
    href: `${SOURCE}/gurujibani.html`,
    about: "Compassion, self-effort and living without harming others.",
  },
  {
    part: "Part Two",
    href: `${SOURCE}/gurujibani2.html`,
    about: "Quiet prayer, charity and remembrance.",
  },
  {
    part: "Part Three",
    href: `${SOURCE}/gurujibani3.html`,
    about: "A direct connection with Guruji and selfless sewa.",
  },
];

// Only the first is published online by its source. The others are shown without a
// download until the Sangat has permission to share the PDFs.
const BOOKS = [
  {
    title: "Light of Divinity",
    about: "English · Official online edition",
    href: `${SOURCE}/light-of-divinity-pdf.html`,
  },
  { title: "दिव्य आभा", about: "Divya Abha · Hindi", cover: "divya-abha" },
  { title: "Pradakshina", about: "Jitendra Pant", cover: "pradakshina" },
  { title: "Surcharged with Divine Love", about: "Sukhmani", cover: "divine-love" },
];

const MANDIR = [
  {
    title: "Bade Mandir",
    about:
      "A sacred place of remembrance, with a white marble structure and a prominent Shiva linga.",
    href: `${SOURCE}/bademandir.html`,
    link: "Discover Bade Mandir",
  },
  {
    title: "English Satsangs",
    about: "Experiences shared by devotees in the original satsang collection.",
    href: `${SOURCE}/satsang-en/satsang-en.htm`,
    link: "Explore experiences",
  },
  {
    title: "हिंदी सत्संग",
    about: "गुरुजी की संगत द्वारा साझा किए गए सत्संग पढ़ें।",
    href: `${SOURCE}/satsang-hi/satsang-hi.htm`,
    link: "सत्संग पढ़ें",
  },
];

export default function HomePage() {
  return (
    <>
      <Hero />

      <Section id="about" className="grid items-center gap-12 md:grid-cols-2">
        <div>
          <span className="eyebrow">A path of love and devotion</span>
          <h2 className="mt-3 mb-5 text-4xl sm:text-5xl">About Guruji</h2>
          <div className="grid gap-4">
            <p>
              Devotees remember Guruji as their spiritual master and as a form of Lord Shiva.
              According to the Guruji Maharaj website, he was born in Dugri, Punjab, and welcomed
              people from all backgrounds to his satsangs.
            </p>
            <p>
              His message centered on love for God, compassion, practical spirituality, selfless
              service and the unity of all religions.
            </p>
          </div>
          <p className="mt-6">
            <ExternalLink href={`${SOURCE}/about-guruji-en.html`}>
              Read the original account
            </ExternalLink>
          </p>
        </div>
        <Image
          src="/images/guruji.webp"
          alt="Guruji, seated in his original swaroop"
          width={355}
          height={450}
          className="mx-auto max-h-[28rem] w-full max-w-[22rem] rounded-t-full rounded-b-xl object-cover object-top shadow-[0_14px_40px_#392b3024]"
        />
      </Section>

      <Section id="bani" tone="lavender">
        <Intro eyebrow="Teachings and remembrance" title="Guruji Bani">
          <p>Guruji&apos;s Commandments, as published on GurujiMaharaj.com.</p>
        </Intro>
        <div className="grid gap-5 md:grid-cols-3">
          {COMMANDMENTS.map((item) => (
            <Panel key={item.part}>
              <h3 className="text-2xl">Commandments, {item.part}</h3>
              <p className="text-muted-foreground mt-3 mb-5">{item.about}</p>
              <ExternalLink href={item.href}>Read {item.part}</ExternalLink>
            </Panel>
          ))}
        </div>
      </Section>

      <Section id="gatherings" tone="cream">
        <Intro eyebrow="Together in remembrance" title="Upcoming gatherings">
          <p>Satsangs, group prayers and meetings of the Portland Sangat.</p>
        </Intro>
        <EventList limit={3} />
        <p className="mt-8 text-center">
          <Button variant="outline" nativeButton={false} render={<Link href="/events" />}>
            See all gatherings and seva
          </Button>
        </p>
      </Section>

      <Section id="guidance">
        <Intro eyebrow="A quiet space for reflection" title="A reading for you">
          <p>
            A reflection chosen at random from the published teachings and books. It is not Guruji
            speaking, and not a substitute for professional care.
          </p>
        </Intro>
        <ReadingCompanion />
      </Section>

      <Section id="library" tone="lavender">
        <Intro eyebrow="Read · Reflect · Remember" title="Spiritual library" />
        <ul className="grid grid-cols-2 gap-x-5 gap-y-8 lg:grid-cols-4">
          {BOOKS.map((book) => (
            <li key={book.title} className="flex flex-col">
              <div className="bg-card mb-4 grid h-56 place-items-center overflow-hidden rounded-lg border sm:h-64">
                {book.cover ? (
                  <Image
                    src={`/images/${book.cover}.webp`}
                    alt=""
                    width={180}
                    height={275}
                    className="h-[90%] w-auto object-contain drop-shadow-lg"
                  />
                ) : (
                  <span className="font-heading border-gold from-primary to-deep grid h-[88%] w-[68%] place-content-center border bg-linear-150 p-4 text-center text-2xl text-[#f6e7c5]">
                    {book.title}
                  </span>
                )}
              </div>
              <h3 className="text-xl sm:text-2xl">{book.title}</h3>
              <p className="text-muted-foreground mt-1 mb-3 text-base">{book.about}</p>
              {book.href && (
                <p>
                  <ExternalLink href={book.href}>Read online</ExternalLink>
                </p>
              )}
            </li>
          ))}
        </ul>
      </Section>

      <Section id="mandir">
        <Intro eyebrow="Sacred place · Devotees' experiences" title="Bade Mandir & satsangs" />
        <div className="grid gap-5 md:grid-cols-3">
          {MANDIR.map((item) => (
            <Panel key={item.title}>
              <h3 className="text-2xl">{item.title}</h3>
              <p className="text-muted-foreground mt-3 mb-5">{item.about}</p>
              <ExternalLink href={item.href}>{item.link}</ExternalLink>
            </Panel>
          ))}
        </div>
      </Section>
    </>
  );
}
