"use client";

import { MenuIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { AccountMenu, UserAvatar } from "@/components/site/account-menu";
import { DONATE, MENUS, RADIO, type SiteLink } from "@/components/site/links";
import { Logo } from "@/components/site/logo";
import { Search } from "@/components/site/search";
import { ThemeToggle } from "@/components/site/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from "@/components/ui/navigation-menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useMe } from "@/lib/api";
import { radio } from "@/lib/radio";

function LinkText({ icon: Icon, label, about }: Omit<SiteLink, "href">) {
  return (
    <>
      <span className="bg-secondary text-primary grid size-10 shrink-0 place-content-center rounded-lg">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <span className="grid text-left leading-snug">
        <span className="font-medium">{label}</span>
        <span className="text-muted-foreground text-sm">{about}</span>
      </span>
    </>
  );
}

function MainMenu() {
  const pathname = usePathname();
  return (
    <NavigationMenu aria-label="Main" className="hidden lg:flex">
      <NavigationMenuList>
        {MENUS.map(({ label, links, radio: hasRadio }) => (
          <NavigationMenuItem key={label}>
            <NavigationMenuTrigger className="bg-transparent">{label}</NavigationMenuTrigger>
            <NavigationMenuContent>
              <ul className="grid w-80 gap-1">
                {links.map(({ href, ...text }) => (
                  <li key={href}>
                    <NavigationMenuLink
                      closeOnClick
                      active={pathname === href}
                      className="gap-3"
                      render={<Link href={href} />}
                    >
                      <LinkText {...text} />
                    </NavigationMenuLink>
                  </li>
                ))}
                {hasRadio && (
                  <li>
                    <NavigationMenuLink
                      closeOnClick
                      className="w-full gap-3"
                      render={<button type="button" onClick={radio.unmute} />}
                    >
                      <LinkText {...RADIO} />
                    </NavigationMenuLink>
                  </li>
                )}
              </ul>
            </NavigationMenuContent>
          </NavigationMenuItem>
        ))}
        <NavigationMenuItem>
          <NavigationMenuLink
            active={pathname === DONATE.href}
            className={navigationMenuTriggerStyle()}
            render={<Link href={DONATE.href} />}
          >
            {DONATE.label}
          </NavigationMenuLink>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  );
}

function PhoneMenu() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const row = "h-auto justify-start gap-3 px-2 py-2 font-normal whitespace-normal";
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={<Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu" />}
      >
        <MenuIcon className="size-5" />
      </SheetTrigger>
      <SheetContent className="overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Menu</SheetTitle>
        </SheetHeader>
        <nav aria-label="Main" className="grid gap-5 px-3 pb-6">
          {[...MENUS, { label: "Give", links: [DONATE], radio: false }].map((menu) => (
            <div key={menu.label} className="grid gap-1">
              <h2 className="text-muted-foreground px-2 text-sm font-medium">{menu.label}</h2>
              {menu.links.map(({ href, ...text }) => (
                <Button
                  key={href}
                  variant="ghost"
                  nativeButton={false}
                  className={row}
                  render={<Link href={href} onClick={close} />}
                >
                  <LinkText {...text} />
                </Button>
              ))}
              {menu.radio && (
                <Button
                  variant="ghost"
                  className={row}
                  onClick={() => {
                    close();
                    radio.unmute();
                  }}
                >
                  <LinkText {...RADIO} />
                </Button>
              )}
            </div>
          ))}
        </nav>
        {/* Small phones have no room for this at the top. */}
        <div className="flex items-center justify-between border-t px-5 py-3 sm:hidden">
          Light or dark
          <ThemeToggle />
        </div>
      </SheetContent>
    </Sheet>
  );
}

export function Header() {
  const { user, isPending } = useMe();
  return (
    <header className="bg-background/75 sticky top-0 z-40 border-b border-border/60 backdrop-blur-md">
      <div className="shell flex h-16 items-center gap-2">
        <Link href="/" className="mr-auto lg:mr-6">
          <Logo />
        </Link>
        <MainMenu />
        <div className="flex items-center gap-1 lg:ml-auto">
          <Search />
          <span className="hidden sm:block">
            <ThemeToggle />
          </span>
          {user ? (
            <AccountMenu
              trigger={
                <Button variant="ghost" size="icon" className="rounded-full" aria-label="My account" />
              }
            >
              <UserAvatar user={user} />
            </AccountMenu>
          ) : (
            <Button
              nativeButton={false}
              render={<Link href="/login" />}
              className={isPending ? "invisible" : "ml-1"}
            >
              Sign in
            </Button>
          )}
          <PhoneMenu />
        </div>
      </div>
    </header>
  );
}
