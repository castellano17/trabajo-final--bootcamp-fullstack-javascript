import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createRefreshScheduler } from "@/lib/realtime/refresh-scheduler";

const delayInMilliseconds = 500;

describe("createRefreshScheduler", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("several changes in a row refresh the page only once", () => {
    const refresh = vi.fn();
    const scheduler = createRefreshScheduler(delayInMilliseconds, refresh);

    scheduler.schedule();
    vi.advanceTimersByTime(200);
    scheduler.schedule();
    vi.advanceTimersByTime(200);
    scheduler.schedule();
    expect(refresh).not.toHaveBeenCalled();

    vi.advanceTimersByTime(delayInMilliseconds);
    expect(refresh).toHaveBeenCalledOnce();

    scheduler.schedule();
    vi.advanceTimersByTime(delayInMilliseconds);
    expect(refresh).toHaveBeenCalledTimes(2);
  });

  it("cancel drops the pending refresh", () => {
    const refresh = vi.fn();
    const scheduler = createRefreshScheduler(delayInMilliseconds, refresh);

    scheduler.schedule();
    scheduler.cancel();
    vi.advanceTimersByTime(delayInMilliseconds * 2);

    expect(refresh).not.toHaveBeenCalled();
  });
});
