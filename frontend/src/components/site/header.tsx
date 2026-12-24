"use client";

import { MenuIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useMe } from "@/lib/api";

const LINKS = [
  { href: "/#about", label: "About Guruji" },
  { href: "/#bani", label: "Teachings" },
  { href: "/events", label: "Satsang & Seva" },
  { href: "/songs", label: "Shabads" },
  { href: "/reflections", label: "Experiences" },
  { href: "/donate", label: "Donate" },
];

export function Header() {
  const { user, isAdmin, isPending } = useMe();
  const [open, setOpen] = useState(false);
  const links = isAdmin ? [...LINKS, { href: "/admin", label: "Admin" }] : LINKS;
  const account = user
    ? { href: "/members", label: "My Sangat" }
    : { href: "/login", label: "Sign in" };

  return (
    <>
      <p lang="hi" className="bg-deep px-4 py-1.5 text-center text-sm tracking-wide text-white">
        ॐ नमः शिवाय &nbsp;·&nbsp; जय गुरुजी &nbsp;·&nbsp; शुक्राना गुरुजी
      </p>
      <header className="bg-card/95 sticky top-0 z-40 border-b backdrop-blur">
        <div className="shell flex min-h-18 items-center justify-between gap-6">
          <Link href="/" className="flex items-center gap-3">
            <Image
              src="/images/om.png"
              alt=""
              width={46}
              height={46}
              className="rounded-full"
              preload
            />
            <span className="leading-none">
              <span className="font-heading text-deep block text-2xl font-semibold whitespace-nowrap">
                Guruji Sangat
              </span>
              <span className="text-muted-foreground text-[0.7rem] tracking-[0.25em]">
                PORTLAND
              </span>
            </span>
          </Link>

          <nav aria-label="Main" className="hidden items-center gap-6 lg:flex">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="hover:text-gold-ink text-[0.95rem] font-medium whitespace-nowrap"
              >
                {link.label}
              </Link>
            ))}
            <Button
              nativeButton={false}
              render={<Link href={account.href} />}
              className={isPending ? "invisible" : undefined}
            >
              {account.label}
            </Button>
          </nav>

          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger
              render={<Button variant="outline" className="lg:hidden" aria-label="Open menu" />}
            >
              <MenuIcon /> Menu
            </SheetTrigger>
            <SheetContent>
              <SheetHeader>
                <SheetTitle className="text-2xl">Guruji Sangat</SheetTitle>
              </SheetHeader>
              <nav aria-label="Main" className="flex flex-col px-4 pb-6">
                {[...links, account].map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setOpen(false)}
                    className="border-b py-3.5 text-lg font-medium last:border-0"
                  >
                    {link.label}
                  </Link>
                ))}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </header>
    </>
  );
}
