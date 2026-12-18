"use client";

import { Menu } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useUnreadNotifications } from "@/components/moderation/use-unread-notifications";
import {
  moderationLinkLabel,
  moderationNavigationItem,
  siteNavigation,
  usersNavigationItem,
} from "@/lib/navigation";

function ModerationMenuItem({
  initialUnreadCount,
}: {
  initialUnreadCount: number;
}) {
  const unreadCount = useUnreadNotifications(initialUnreadCount);

  return (
    <DropdownMenuItem asChild>
      <Link href={moderationNavigationItem.href}>
        {moderationLinkLabel(unreadCount)}
      </Link>
    </DropdownMenuItem>
  );
}

export function SiteMobileMenu({
  initialModerationUnreadCount = null,
  showsUsersLink = false,
}: {
  initialModerationUnreadCount?: number | null;
  showsUsersLink?: boolean;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="icon" className="md:hidden">
          <Menu aria-hidden="true" />
          <span className="sr-only">Abrir menú</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        {siteNavigation.map((item) => (
          <DropdownMenuItem key={item.href} asChild>
            <Link href={item.href}>{item.label}</Link>
          </DropdownMenuItem>
        ))}
        {initialModerationUnreadCount !== null && (
          <ModerationMenuItem
            initialUnreadCount={initialModerationUnreadCount}
          />
        )}
        {showsUsersLink && (
          <DropdownMenuItem asChild>
            <Link href={usersNavigationItem.href}>
              {usersNavigationItem.label}
            </Link>
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
