"use client";

import {
  CalendarIcon,
  ChevronsUpDownIcon,
  ClipboardCheckIcon,
  GlobeIcon,
  HandHeartIcon,
  HeartIcon,
  HomeIcon,
  MegaphoneIcon,
  MusicIcon,
  NotebookPenIcon,
  ReceiptIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { AccountMenu, UserAvatar } from "@/components/site/account-menu";
import { OmMark } from "@/components/site/logo";
import { Search } from "@/components/site/search";
import { ThemeToggle } from "@/components/site/theme-toggle";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { useApi, useMe } from "@/lib/api";
import type { ReviewItem, User } from "@/lib/types";

interface MenuLink {
  href: string;
  label: string;
  icon: LucideIcon;
  waiting?: number;
}

const MEMBER_LINKS: MenuLink[] = [
  { href: "/members", label: "Home", icon: HomeIcon },
  { href: "/members/events", label: "Satsang & Seva", icon: CalendarIcon },
  { href: "/members/prayers", label: "Prayer requests", icon: HandHeartIcon },
  { href: "/members/songs", label: "Shabads", icon: MusicIcon },
  { href: "/members/reflections", label: "Experiences", icon: NotebookPenIcon },
];

function MenuGroup({ title, links }: { title: string; links: MenuLink[] }) {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();
  return (
    <SidebarGroup>
      <SidebarGroupLabel>{title}</SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu>
          {links.map(({ href, label, icon: Icon, waiting = 0 }) => (
            <SidebarMenuItem key={href}>
              <SidebarMenuButton
                isActive={pathname === href}
                aria-current={pathname === href ? "page" : undefined}
                tooltip={label}
                className="data-active:[&_svg]:text-primary h-9"
                render={<Link href={href} onClick={() => setOpenMobile(false)} />}
              >
                <Icon />
                <span>{label}</span>
              </SidebarMenuButton>
              {waiting > 0 && (
                <SidebarMenuBadge className="bg-primary text-primary-foreground! top-2! rounded-full">
                  {waiting}
                  <span className="sr-only">waiting</span>
                </SidebarMenuBadge>
              )}
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}

function AdminMenu() {
  const reviews = useApi<ReviewItem[]>("/admin/review");
  const members = useApi<User[]>("/admin/members");
  return (
    <MenuGroup
      title="Admin"
      links={[
        {
          href: "/admin",
          label: "To review",
          icon: ClipboardCheckIcon,
          waiting: reviews.data?.length,
        },
        {
          href: "/admin/members",
          label: "Members",
          icon: UsersIcon,
          waiting: members.data?.filter((member) => member.status === "pending").length,
        },
        { href: "/admin/announcements", label: "Announcements", icon: MegaphoneIcon },
        { href: "/admin/donations", label: "Donations", icon: ReceiptIcon },
      ]}
    />
  );
}

function SidebarAccount({ user }: { user: User }) {
  const { setOpenMobile } = useSidebar();
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <AccountMenu
          side="top"
          trigger={<SidebarMenuButton size="lg" />}
          onNavigate={() => setOpenMobile(false)}
        >
          <UserAvatar user={user} />
          <span className="grid min-w-0 flex-1 leading-tight">
            <span className="truncate font-medium">{user.full_name}</span>
            <span className="text-muted-foreground truncate text-xs">{user.email}</span>
          </span>
          <ChevronsUpDownIcon className="ml-auto" />
        </AccountMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}

/** The side menu around the members' and admins' pages. */
export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, isMember, isAdmin } = useMe();
  return (
    <SidebarProvider>
      <Sidebar collapsible="icon">
        <SidebarHeader>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton size="lg" render={<Link href="/" />}>
                <OmMark className="size-8!" />
                <span className="grid leading-tight">
                  <span className="font-semibold">Guruji Sangat</span>
                  <span className="text-muted-foreground text-xs">Portland, Oregon</span>
                </span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>
        <SidebarContent>
          {isMember && <MenuGroup title="My Sangat" links={MEMBER_LINKS} />}
          {isAdmin && <AdminMenu />}
          <MenuGroup
            title="Website"
            links={[
              { href: "/", label: "Public website", icon: GlobeIcon },
              { href: "/donate", label: "Donate", icon: HeartIcon },
            ]}
          />
        </SidebarContent>
        <SidebarFooter>{user && <SidebarAccount user={user} />}</SidebarFooter>
      </Sidebar>
      <SidebarInset id="content" className="min-w-0 bg-transparent">
        <div className="bg-background/75 sticky top-0 z-10 flex h-14 items-center justify-between border-b border-border/60 px-3 backdrop-blur-md">
          <SidebarTrigger />
          <div className="flex items-center gap-1">
            <Search />
            <ThemeToggle />
          </div>
        </div>
        <div className="mx-auto w-full max-w-4xl px-5 pt-8 pb-24 sm:px-8 sm:pt-10">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
