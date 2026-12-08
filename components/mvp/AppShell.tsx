"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Award,
  CarFront,
  Gauge,
  History,
  LayoutDashboard,
  Link2,
  LogOut,
  Menu,
  Trophy,
  UserRound,
  X,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { createClient } from "@/lib/supabase/client";
import { MvpProvider, useMvp } from "./MvpProvider";
import { LoadingState } from "./UI";

function formatConnectionTime(value?: string | null) {
  if (!value) return "Not reported";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not reported";
  return new Intl.DateTimeFormat(undefined, {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

const nav = [
  { href: "/app/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/app/trip", label: "Record a route", icon: Gauge },
  { href: "/app/trips", label: "Trip history", icon: History },
  { href: "/app/rewards", label: "Rewards", icon: Award },
  { href: "/app/leaderboard", label: "Leaderboard", icon: Trophy },
  { href: "/app/profile", label: "Profile & vehicle", icon: UserRound },
  { href: "/app/link", label: "Account connection", icon: Link2 },
];

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <MvpProvider>
      <Shell>{children}</Shell>
    </MvpProvider>
  );
}

function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { snapshot, message, clearMessage, ready, refresh, refreshing } = useMvp();
  // The protected /app route already verifies the website session in proxy.ts.
  // An Android API outage must not block the authenticated website companion.
  const connected = snapshot.backendMode !== "unconfigured";
  const unified = snapshot.backendMode === "credisafe";
  const backendUnavailable = snapshot.backendMode === "unavailable";
  const driverName = snapshot.profile.fullName.trim() || "Account";

  async function signOut() {
    // Website sign-out ends only the Supabase browser session. Keep the encrypted,
    // HttpOnly Android bridge cookie so the user does not have to reconnect on
    // every visit. The server refreshes the Android device session when required.
    const supabase = createClient();
    if (supabase) await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <div className="mvp-root">
      <aside className={`mvp-sidebar ${open ? "open" : ""}`}>
        <div className="mvp-sidebar-head">
          <Link className="mvp-brand mvp-brand-logo" href="/" aria-label="CrediSafe home">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/credisafe-logo.png" alt="CrediSafe" />
          </Link>
          <button className="mvp-icon-button mobile-only" onClick={() => setOpen(false)} aria-label="Close navigation"><X size={20} /></button>
        </div>

        <nav className="mvp-nav" aria-label="Product navigation">
          {nav.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link key={item.href} className={active ? "active" : ""} href={item.href} onClick={() => setOpen(false)}>
                <Icon size={19} /><span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="mvp-sidebar-foot">
          <div className="mvp-mode-card">
            <span className={`mvp-status-dot ${unified ? "live" : backendUnavailable ? "warning" : "demo"}`} />
            <div>
              <strong>{unified ? "Android account linked" : backendUnavailable && snapshot.accountLinked ? "Android account linked · sync unavailable" : backendUnavailable ? "Account service unavailable" : connected ? "Website account only" : "Account data unavailable"}</strong>
              <small>{unified
                ? snapshot.androidApp
                  ? `Android ${snapshot.androidApp.versionName} · last check-in ${formatConnectionTime(snapshot.androidApp.lastSeenAt)}`
                  : "Backend verified · Android version not reported yet"
                : snapshot.backendMode === "unavailable"
                  ? snapshot.accountLinked
                    ? "Link is saved · retry to load verified data"
                    : "Website sign-in is active · retry account sync"
                  : connected
                    ? "Link Android to view verified progress"
                    : "No local demo fallback"}</small>
            </div>
          </div>
          <button className="mvp-nav-action" onClick={signOut}><LogOut size={18} /> Sign out</button>
        </div>
      </aside>

      {open && <button className="mvp-sidebar-backdrop" aria-label="Close navigation" onClick={() => setOpen(false)} />}

      <div className="mvp-main-column">
        <header className="mvp-topbar">
          <button className="mvp-icon-button mobile-only" onClick={() => setOpen(true)} aria-label="Open navigation"><Menu size={21} /></button>
          <div className="mvp-topbar-context">
            <CarFront size={18} />
            <span>{snapshot.vehicles.find((vehicle) => vehicle.isPrimary)?.registrationNumber ?? "No vehicle added"}</span>
          </div>
          <div className="mvp-driver-pill">
            <span>{driverName.slice(0, 1).toUpperCase()}</span>
            <div><strong>{driverName}</strong><small>{unified ? "Unified CrediSafe account" : connected ? snapshot.profile.city || "Website account" : "Not connected"}</small></div>
          </div>
        </header>

        {message && (
          <div className={`mvp-notice ${backendUnavailable ? "warning" : ""}`} role="status">
            <span>{message}</span>
            {backendUnavailable && <button onClick={() => refresh().catch(() => undefined)} disabled={refreshing}>{refreshing ? "Retrying…" : "Retry"}</button>}
            <button onClick={clearMessage}>Dismiss</button>
          </div>
        )}

        <main className="mvp-content">
          {!ready ? <LoadingState label="Preparing your account…" /> : connected ? children : (
            <section className="mvp-panel">
              <span className="mvp-eyebrow">Account connection required</span>
              <h1>Live account data is unavailable.</h1>
              <p>CrediSafe no longer creates sample profiles, vehicles, journeys, XP balances or reward claims. Configure the website sign-in service to load your account records.</p>
              <Link className="mvp-button primary" href="/login">Return to sign in</Link>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
