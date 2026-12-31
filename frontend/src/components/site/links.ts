import {
  BookOpenIcon,
  CalendarIcon,
  HandHeartIcon,
  HeartIcon,
  LandmarkIcon,
  LibraryIcon,
  MusicIcon,
  NotebookPenIcon,
  RadioIcon,
  ScrollTextIcon,
  SunriseIcon,
  type LucideIcon,
} from "lucide-react";

export interface SiteLink {
  label: string;
  about: string;
  icon: LucideIcon;
  href: string;
}

/** Turning the radio on is an action, not a page, so it has no address of its own. */
export const RADIO = { label: "Sangat Radio", about: "Shabads and mantras, one after another", icon: RadioIcon };

export const MENUS: { label: string; links: SiteLink[]; radio?: boolean }[] = [
  {
    label: "Guruji",
    links: [
      { href: "/#about", label: "About Guruji", about: "His life and his message", icon: SunriseIcon },
      { href: "/teachings#bani", label: "Guruji Bani", about: "The Commandments, in three parts", icon: ScrollTextIcon },
      { href: "/teachings#library", label: "Spiritual library", about: "Books by and about devotees", icon: LibraryIcon },
      { href: "/teachings#mandir", label: "Bade Mandir", about: "The temple, and satsangs to read", icon: LandmarkIcon },
    ],
  },
  {
    label: "Gather",
    links: [
      { href: "/events", label: "Satsang & seva", about: "Dates, RSVPs and ways to help", icon: CalendarIcon },
      { href: "/members/prayers", label: "Prayer requests", about: "Ask our members to pray with you", icon: HandHeartIcon },
      { href: "/reflections", label: "Experiences", about: "Written by our Sangat", icon: NotebookPenIcon },
    ],
  },
  {
    label: "Listen",
    radio: true,
    links: [
      { href: "/songs", label: "Shabads", about: "Choose from the song library", icon: MusicIcon },
      { href: "/#reading", label: "A reading for you", about: "A short reflection, chosen at random", icon: BookOpenIcon },
    ],
  },
];

export const DONATE: SiteLink = {
  href: "/donate",
  label: "Donate",
  about: "Support the Sangat",
  icon: HeartIcon,
};

export const ALL_LINKS = [...MENUS.flatMap((menu) => menu.links), DONATE];
