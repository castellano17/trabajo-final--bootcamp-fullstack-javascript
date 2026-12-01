"use client";

import { useEffect } from "react";

import { markNotificationsRead } from "@/app/moderacion/actions";
import { notificationsReadEvent } from "@/components/moderation/notifications-read-event";

export function MarkNotificationsRead() {
  useEffect(() => {
    markNotificationsRead()
      .then(() => window.dispatchEvent(new Event(notificationsReadEvent)))
      .catch(() => undefined);
  }, []);

  return null;
}
