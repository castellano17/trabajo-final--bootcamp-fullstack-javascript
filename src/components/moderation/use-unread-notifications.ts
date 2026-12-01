"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { countUnreadNotifications } from "@/app/moderacion/actions";
import { notificationsReadEvent } from "@/components/moderation/notifications-read-event";

export function useUnreadNotifications(initialUnreadCount: number): number {
  const pathname = usePathname();
  const [serverUnreadCount, setServerUnreadCount] =
    useState(initialUnreadCount);
  const [unreadCount, setUnreadCount] = useState(initialUnreadCount);
  const countedPathname = useRef(pathname);

  if (initialUnreadCount !== serverUnreadCount) {
    setServerUnreadCount(initialUnreadCount);
    setUnreadCount(initialUnreadCount);
  }

  useEffect(() => {
    if (countedPathname.current === pathname) {
      return;
    }
    countedPathname.current = pathname;
    let isCurrentRoute = true;
    countUnreadNotifications()
      .then((count) => {
        if (isCurrentRoute) {
          setUnreadCount(count);
        }
      })
      .catch(() => undefined);
    return () => {
      isCurrentRoute = false;
    };
  }, [pathname]);

  useEffect(() => {
    function clearUnreadCount() {
      setUnreadCount(0);
    }
    window.addEventListener(notificationsReadEvent, clearUnreadCount);
    return () =>
      window.removeEventListener(notificationsReadEvent, clearUnreadCount);
  }, []);

  return unreadCount;
}
