"use client";

import Link from "next/link";

import { useUnreadNotifications } from "@/components/moderation/use-unread-notifications";
import { Button } from "@/components/ui/button";
import {
  moderationLinkLabel,
  moderationNavigationItem,
} from "@/lib/navigation";

export function ModerationLink({
  initialUnreadCount,
}: {
  initialUnreadCount: number;
}) {
  const unreadCount = useUnreadNotifications(initialUnreadCount);

  return (
    <Button asChild variant="ghost" size="sm" className="max-md:hidden">
      <Link href={moderationNavigationItem.href}>
        {moderationLinkLabel(unreadCount)}
      </Link>
    </Button>
  );
}
