/** Fire-and-forget client error reporting to the site's own error log. */
export function reportClientError(error: unknown, path?: string) {
  try {
    const message =
      error instanceof Error ? error.message : typeof error === "string" ? error : String(error);
    const stack = error instanceof Error ? (error.stack ?? null) : null;
    const body = JSON.stringify({
      message: message.slice(0, 2000),
      stack: stack?.slice(0, 8000) ?? null,
      path: (path ?? (typeof window === "undefined" ? "" : window.location.pathname)).slice(0, 300),
    });
    if (typeof navigator !== "undefined" && "sendBeacon" in navigator) {
      navigator.sendBeacon("/api/client-error", new Blob([body], { type: "application/json" }));
      return;
    }
    void fetch("/api/client-error", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Never let reporting break the page.
  }
}
