"use client";

import { useEffect, useState } from "react";

const normalizeTimeout = (value: number) =>
  Number.isFinite(value) && value >= 5 && value <= 240 ? value : 30;

export function SessionTimeout({
  inactivityTimeoutMinutes,
}: {
  inactivityTimeoutMinutes: number;
}) {
  const [timeoutMinutes, setTimeoutMinutes] = useState(() =>
    normalizeTimeout(inactivityTimeoutMinutes),
  );

  useEffect(() => {
    setTimeoutMinutes(normalizeTimeout(inactivityTimeoutMinutes));
  }, [inactivityTimeoutMinutes]);

  useEffect(() => {
    let logoutTimer = 0;
    let lastHeartbeat = 0;
    let lastInteraction = 0;

    const heartbeat = async () => {
      try {
        const response = await fetch("/api/session/activity", { method: "POST" });
        if (response.status === 401) {
          window.location.assign("/logout");
          return;
        }
        if (!response.ok) {
          console.warn(`Session activity check failed (${response.status}).`);
        }
      } catch (error) {
        console.warn("Could not refresh session activity:", error);
      }
    };

    const resetLogoutTimer = () => {
      window.clearTimeout(logoutTimer);
      logoutTimer = window.setTimeout(
        () => window.location.assign("/logout"),
        timeoutMinutes * 60_000,
      );
    };

    const recordActivity = () => {
      if (Date.now() - lastInteraction < 1_000) return;
      lastInteraction = Date.now();
      resetLogoutTimer();
      if (Date.now() - lastHeartbeat < 60_000) return;
      lastHeartbeat = Date.now();
      void heartbeat();
    };

    const activityEvents = ["pointerdown", "pointermove", "keydown", "scroll", "touchstart"];
    activityEvents.forEach((event) =>
      window.addEventListener(event, recordActivity, { passive: true }),
    );
    resetLogoutTimer();
    const updateTimeout = (event: Event) => {
      const detail = (event as CustomEvent<{ inactivityTimeoutMinutes?: number }>).detail;
      if (typeof detail.inactivityTimeoutMinutes === "number") {
        setTimeoutMinutes(normalizeTimeout(detail.inactivityTimeoutMinutes));
      }
    };
    window.addEventListener("security-settings-updated", updateTimeout);

    return () => {
      window.clearTimeout(logoutTimer);
      activityEvents.forEach((event) =>
        window.removeEventListener(event, recordActivity),
      );
      window.removeEventListener("security-settings-updated", updateTimeout);
    };
  }, [timeoutMinutes]);

  return null;
}
