"use client";

import type { REALTIME_SUBSCRIBE_STATES } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { liveRefreshDelayInMilliseconds } from "@/lib/realtime/config";
import { createRefreshScheduler } from "@/lib/realtime/refresh-scheduler";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type LiveReviewEvent = "INSERT" | "UPDATE";

type LiveStatus = "connecting" | "subscribed" | "closed";

type LiveRefreshProps = {
  channelName: string;
  events: LiveReviewEvent[];
  filter: string;
};

function liveStatusOf(
  subscribeState: `${REALTIME_SUBSCRIBE_STATES}`,
): LiveStatus {
  return subscribeState === "SUBSCRIBED" ? "subscribed" : "closed";
}

export function LiveRefresh({ channelName, events, filter }: LiveRefreshProps) {
  const router = useRouter();
  const [liveStatus, setLiveStatus] = useState<LiveStatus>("connecting");
  const eventList = events.join(",");

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    const scheduler = createRefreshScheduler(
      liveRefreshDelayInMilliseconds,
      () => router.refresh(),
    );
    let isListening = true;
    const channel = supabase.channel(`${channelName}:${crypto.randomUUID()}`);
    for (const event of eventList.split(",") as LiveReviewEvent[]) {
      channel.on(
        "postgres_changes",
        { event, schema: "public", table: "reviews", filter },
        () => {
          if (isListening) {
            scheduler.schedule();
          }
        },
      );
    }
    channel.subscribe((subscribeState) =>
      setLiveStatus(liveStatusOf(subscribeState)),
    );

    return () => {
      isListening = false;
      scheduler.cancel();
      void supabase.removeChannel(channel);
    };
  }, [channelName, eventList, filter, router]);

  return <span hidden data-live-status={liveStatus} />;
}
