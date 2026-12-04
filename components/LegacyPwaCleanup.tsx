"use client";

import { useEffect } from "react";

/**
 * One-time migration for visitors who previously installed the website as a PWA.
 * The current website does not register a service worker or provide offline/PWA
 * behaviour. This only removes the legacy CrediSafe worker and its public caches.
 */
export function LegacyPwaCleanup() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    const cleanup = async () => {
      try {
        const registrations = await navigator.serviceWorker.getRegistrations();
        await Promise.all(
          registrations
            .filter((registration) =>
              [registration.active, registration.waiting, registration.installing]
                .filter(Boolean)
                .some((worker) => {
                  try {
                    const script = new URL(worker!.scriptURL);
                    return script.origin === window.location.origin && script.pathname === "/sw.js";
                  } catch {
                    return false;
                  }
                }),
            )
            .map((registration) => registration.unregister()),
        );

        if ("caches" in window) {
          const names = await caches.keys();
          await Promise.all(
            names
              .filter((name) => name.startsWith("credisafe-pwa-"))
              .map((name) => caches.delete(name)),
          );
        }
      } catch {
        // Cleanup is best-effort and must never block normal website use.
      }
    };

    void cleanup();
  }, []);

  return null;
}
