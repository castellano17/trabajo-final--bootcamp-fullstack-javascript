export type RefreshScheduler = {
  schedule: () => void;
  cancel: () => void;
};

export function createRefreshScheduler(
  delayInMilliseconds: number,
  refresh: () => void,
): RefreshScheduler {
  let pendingRefresh: ReturnType<typeof setTimeout> | undefined;

  function cancel() {
    clearTimeout(pendingRefresh);
    pendingRefresh = undefined;
  }

  function schedule() {
    cancel();
    pendingRefresh = setTimeout(() => {
      pendingRefresh = undefined;
      refresh();
    }, delayInMilliseconds);
  }

  return { schedule, cancel };
}
