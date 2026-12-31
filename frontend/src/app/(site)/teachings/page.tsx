import type { Metadata } from "next";
import Image from "next/image";

import { ExternalLink, PageHeader, Section, SplitSection } from "@/components/site/section";

export const metadata: Metadata = { title: "Teachings & library" };

const SOURCE = "https://www.gurujimaharaj.com";

const COMMANDMENTS: LinkRow[] = [
  {
    title: "Commandments, Part One",
    href: `${SOURCE}/gurujibani.html`,
    about: "Compassion, self-effort and living without harming others.",
    link: "Read Part One",
  },
  {
    title: "Commandments, Part Two",
    href: `${SOURCE}/gurujibani2.html`,
    about: "Quiet prayer, charity and remembrance.",
    link: "Read Part Two",
  },
  {
    title: "Commandments, Part Three",
    href: `${SOURCE}/gurujibani3.html`,
    about: "A direct connection with Guruji and selfless sewa.",
    link: "Read Part Three",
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
  { title: "दिव्य आभा", about: "Divya Abha · Hindi" },
  { title: "Pradakshina", about: "Jitendra Pant", cover: "pradakshina" },
  { title: "Surcharged with Divine Love", about: "Sukhmani", cover: "divine-love" },
];

const MANDIR: LinkRow[] = [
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

interface LinkRow {
  title: string;
  about: string;
  href: string;
  link: string;
}

function LinkRows({ rows }: { rows: LinkRow[] }) {
  return (
    <ul className="divide-y">
      {rows.map((row) => (
        <li key={row.title} className="py-5 first:pt-0 last:pb-0">
          <h3 className="text-lg">{row.title}</h3>
          <p className="text-muted-foreground mt-1 mb-2 max-w-prose">{row.about}</p>
          <ExternalLink href={row.href}>{row.link}</ExternalLink>
        </li>
      ))}
    </ul>
  );
}

export default function TeachingsPage() {
  return (
    <>
      <div className="shell -mb-12 pt-16 sm:-mb-16 sm:pt-24">
        <PageHeader title="Teachings & library">
          Guruji&apos;s Commandments, books by devotees, and Bade Mandir.
        </PageHeader>
      </div>
      <SplitSection
        id="bani"
        title="Guruji Bani"
        about="Guruji's Commandments, as published on GurujiMaharaj.com."
      >
        <LinkRows rows={COMMANDMENTS} />
      </SplitSection>

      <Section id="library" muted>
        <h2 className="mb-8 text-3xl">Spiritual library</h2>
        <ul className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
          {BOOKS.map((book) => (
            <li key={book.title}>
              <div className="mb-4 flex h-56 items-end sm:h-64">
                {book.cover ? (
                  <Image
                    src={`/images/${book.cover}.webp`}
                    alt=""
                    width={180}
                    height={275}
                    className="h-full w-auto max-w-full rounded-md object-contain object-left-bottom"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="bg-primary text-primary-foreground flex aspect-[2/3] h-full max-w-full items-end rounded-md p-4 text-xl leading-tight font-semibold"
                  >
                    {book.title}
                  </span>
                )}
              </div>
              <h3 className="text-base">{book.title}</h3>
              <p className="text-muted-foreground mt-0.5 text-sm">{book.about}</p>
              {book.href && (
                <p className="mt-2">
                  <ExternalLink href={book.href}>Read online</ExternalLink>
                </p>
              )}
            </li>
          ))}
        </ul>
      </Section>

      <Section id="mandir" className="grid items-center gap-10 md:grid-cols-2 md:gap-16">
        <Image
          src="/images/shivling.webp"
          alt="The Shivling at Bade Mandir"
          width={639}
          height={425}
          className="w-full rounded-2xl"
        />
        <div>
          <h2 className="mb-6 text-3xl">Bade Mandir &amp; satsangs</h2>
          <LinkRows rows={MANDIR} />
        </div>
      </Section>
    </>
  );
}
