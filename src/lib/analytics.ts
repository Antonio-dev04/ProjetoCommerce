"use client";

const POSTHOG_KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY?.trim() ?? "";
const POSTHOG_HOST = (
  process.env.NEXT_PUBLIC_POSTHOG_HOST?.trim() || "https://us.i.posthog.com"
).replace(/\/+$/, "");

let lastIdentifiedId: string | null = null;

function sendPostHog(payload: Record<string, unknown>) {
  if (!POSTHOG_KEY || typeof window === "undefined") return;
  const body = JSON.stringify({
    api_key: POSTHOG_KEY,
    ...payload,
  });

  try {
    if (navigator.sendBeacon) {
      navigator.sendBeacon(
        `${POSTHOG_HOST}/capture/`,
        new Blob([body], { type: "application/json" }),
      );
      return;
    }
    void fetch(`${POSTHOG_HOST}/capture/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    });
  } catch {
    // Analytics must never break user flows
  }
}

export function trackEvent(
  event: string,
  properties?: Record<string, unknown>,
  distinctId?: string,
) {
  sendPostHog({
    event,
    distinct_id: distinctId ?? lastIdentifiedId ?? "anonymous",
    properties: {
      $current_url:
        typeof window !== "undefined" ? window.location.href : undefined,
      ...properties,
    },
  });
}

export function identifyUser(
  userId: string,
  traits?: Record<string, unknown>,
) {
  if (!userId || lastIdentifiedId === userId) return;
  lastIdentifiedId = userId;
  sendPostHog({
    event: "$identify",
    distinct_id: userId,
    properties: {
      $set: traits ?? {},
    },
  });
}
