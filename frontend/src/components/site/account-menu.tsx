"use client";

import {
  ClipboardCheckIcon,
  HandHeartIcon,
  HomeIcon,
  LogOutIcon,
  UserIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { api, useAction, useMe } from "@/lib/api";
import type { User } from "@/lib/types";

export function UserAvatar({ user }: { user: User }) {
  return (
    <Avatar>
      <AvatarFallback className="bg-primary/10 text-primary font-medium">
        {user.full_name.charAt(0).toUpperCase()}
      </AvatarFallback>
    </Avatar>
  );
}

/** What a signed-in person can open, from the top menu or the side menu. */
export function AccountMenu({
  trigger,
  children,
  side,
  onNavigate,
}: {
  trigger: React.ReactElement;
  children: React.ReactNode;
  side?: "top" | "bottom";
  onNavigate?: () => void;
}) {
  const router = useRouter();
  const { isMember, isAdmin } = useMe();
  const logout = useAction(() => api("/auth/logout", "POST"), {
    onSuccess: () => router.push("/"),
  });
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={trigger}>{children}</DropdownMenuTrigger>
      <DropdownMenuContent side={side} align="end" className="min-w-56">
        <DropdownMenuItem render={<Link href="/members" onClick={onNavigate} />}>
          <HomeIcon /> My Sangat
        </DropdownMenuItem>
        {isMember && (
          <>
            <DropdownMenuItem render={<Link href="/members/prayers" onClick={onNavigate} />}>
              <HandHeartIcon /> Prayer requests
            </DropdownMenuItem>
            <DropdownMenuItem render={<Link href="/members/profile" onClick={onNavigate} />}>
              <UserIcon /> My profile
            </DropdownMenuItem>
          </>
        )}
        {isAdmin && (
          <DropdownMenuItem render={<Link href="/admin" onClick={onNavigate} />}>
            <ClipboardCheckIcon /> Admin
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled={logout.isPending} onClick={() => logout.mutate()}>
          <LogOutIcon /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
