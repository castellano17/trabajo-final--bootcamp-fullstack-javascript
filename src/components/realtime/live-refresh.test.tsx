import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { LiveRefresh } from "@/components/realtime/live-refresh";
import { liveRefreshDelayInMilliseconds } from "@/lib/realtime/config";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

const refresh = vi.fn();

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
vi.mock("@/lib/supabase/client", () => ({
  createSupabaseBrowserClient: vi.fn(),
}));

function fakeRealtimeClient() {
  const changeListeners: (() => void)[] = [];
  const openChannels = new Map<string, ReturnType<typeof fakeChannel>>();

  function fakeChannel(topic: string) {
    let isSubscribed = false;
    const channel = {
      topic,
      on: vi.fn((_type: string, _filter: unknown, listener: () => void) => {
        if (isSubscribed) {
          throw new Error(
            `cannot add callbacks for ${topic} after subscribe()`,
          );
        }
        changeListeners.push(listener);
        return channel;
      }),
      subscribe: vi.fn(() => {
        isSubscribed = true;
        return channel;
      }),
    };
    return channel;
  }

  const client = {
    channel: vi.fn((topic: string) => {
      const channel = openChannels.get(topic) ?? fakeChannel(topic);
      openChannels.set(topic, channel);
      return channel;
    }),
    removeChannel: vi.fn(() => new Promise<"ok">(() => {})),
  };
  return {
    client,
    receiveChange: () => changeListeners.forEach((listener) => listener()),
  };
}

function useFakeRealtimeClient() {
  const realtime = fakeRealtimeClient();
  vi.mocked(createSupabaseBrowserClient).mockReturnValue(
    realtime.client as unknown as ReturnType<
      typeof createSupabaseBrowserClient
    >,
  );
  return realtime;
}

const placeId = "b0000000-0000-0000-0000-000000000001";

function placeLiveRefresh() {
  return (
    <LiveRefresh
      channelName={`place-reviews:${placeId}`}
      events={["INSERT", "UPDATE"]}
      filter={`place_id=eq.${placeId}`}
    />
  );
}

describe("LiveRefresh", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    refresh.mockClear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("leaving the page closes the subscription and drops the pending refresh", () => {
    const realtime = useFakeRealtimeClient();
    const { unmount } = render(placeLiveRefresh());

    realtime.receiveChange();
    unmount();
    vi.advanceTimersByTime(liveRefreshDelayInMilliseconds * 2);

    const [openedChannel] = realtime.client.channel.mock.results;
    expect(realtime.client.removeChannel).toHaveBeenCalledWith(
      openedChannel?.value,
    );
    expect(refresh).not.toHaveBeenCalled();
  });

  it("coming back to the page while the previous subscription is still closing opens a new one", () => {
    const realtime = useFakeRealtimeClient();
    const { unmount } = render(placeLiveRefresh());
    unmount();

    expect(() => render(placeLiveRefresh())).not.toThrow();
    realtime.receiveChange();
    vi.advanceTimersByTime(liveRefreshDelayInMilliseconds);
    expect(refresh).toHaveBeenCalledOnce();
  });
});
