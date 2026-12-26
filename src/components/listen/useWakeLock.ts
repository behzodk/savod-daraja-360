import { useEffect } from "react";

/** Keeps the screen on, where the browser can. */
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | undefined;
    let done = false;
    const request = () => {
      if (document.hidden) return;
      navigator.wakeLock.request("screen").then(
        (next) => (done ? void next.release() : (lock = next)),
        () => undefined,
      );
    };
    request();
    // The browser drops the lock when the page is hidden.
    document.addEventListener("visibilitychange", request);
    return () => {
      done = true;
      document.removeEventListener("visibilitychange", request);
      void lock?.release().catch(() => undefined);
    };
  }, [active]);
}
