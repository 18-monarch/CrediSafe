"use client";

import Link from "next/link";
import { Award, CarFront, History, Link2, Route, ShieldCheck, Trophy, Smartphone, RefreshCw } from "lucide-react";
import { formatDate, formatDuration } from "@/components/mvp/Formatters";
import { useMvp } from "@/components/mvp/MvpProvider";
import { LoadingState, MetricCard, PageHeader } from "@/components/mvp/UI";

export default function DashboardPage() {
  const { snapshot, ready, refresh, busy } = useMvp();
  if (!ready) return <LoadingState />;

  const unified = snapshot.backendMode === "credisafe";
  const progress = snapshot.verifiedProgress;
  const latest = snapshot.trips[0];
  const primaryVehicle = snapshot.vehicles.find((vehicle) => vehicle.isPrimary);

  return (
    <>
      <PageHeader
        eyebrow={unified ? "Unified driver dashboard" : "Website account dashboard"}
        title={`Welcome back, ${snapshot.profile.fullName.split(" ")[0] || "driver"}.`}
        description={unified
          ? "Your verified driving history and progress are synced from the authoritative CrediSafe Android API."
          : "Your website profile and vehicle details are available. Connect your Android account to see verified journeys, XP and reward points here."}
        action={<Link className="mvp-button primary" href={unified ? "/app/profile" : "/app/link"}>{unified ? <CarFront size={18} /> : <Link2 size={18} />}{unified ? "Manage account" : "Connect Android"}</Link>}
      />

      <section className="mvp-metrics-grid">
        <MetricCard label={unified ? "Verified journeys" : "Saved vehicles"} value={unified ? String(progress?.verifiedTripCount ?? 0) : String(snapshot.vehicles.length)} detail={unified ? "Server-validated Android trips" : "Website profile records"} icon={<Route size={22} />} tone="blue" />
        <MetricCard label={unified ? "Confirmed lifetime XP" : "Android progress"} value={unified ? (progress?.totalXp ?? 0).toLocaleString() : "Not linked"} detail={unified ? `Level ${progress?.currentLevel ?? 1} · authoritative ledger` : "Link your Android account"} icon={<Trophy size={22} />} />
        <MetricCard label={unified ? "Reward points" : "Verified driving"} value={unified ? (progress?.rewardPoints ?? 0).toLocaleString() : "Unavailable"} detail={unified ? "Server-confirmed balance" : "No unlinked balance is displayed"} icon={<Award size={22} />} />
      </section>

      <section className="mvp-panel" aria-labelledby="connection-status-heading">
        <div className="mvp-panel-title">
          <div>
            <span>Android and backend connection</span>
            <h3 id="connection-status-heading">Unified account status</h3>
          </div>
          <Smartphone size={22} />
        </div>
        <div className="mvp-trip-summary">
          <div>
            <strong>{unified ? "Linked" : snapshot.backendMode === "unavailable" ? "Unknown" : "Not linked"}</strong>
            <span>Android account</span>
          </div>
          <div>
            <strong>{unified ? "Reachable" : snapshot.backendMode === "unavailable" ? "Unavailable" : "Not checked"}</strong>
            <span>CrediSafe backend</span>
          </div>
          <div>
            <strong>{snapshot.androidApp?.versionName ?? "Not reported"}</strong>
            <span>Last reported Android version</span>
          </div>
          <div>
            <strong>{snapshot.androidApp?.lastSeenAt ? new Date(snapshot.androidApp.lastSeenAt).toLocaleString() : "Waiting for app check-in"}</strong>
            <span>Last Android check-in</span>
          </div>
        </div>
        <div className="mvp-button-row">
          <span className="mvp-muted">Website last synced: {snapshot.syncedAt ? new Date(snapshot.syncedAt).toLocaleString() : "Not available"}</span>
          <button className="mvp-button secondary" onClick={() => refresh().catch(() => undefined)} disabled={busy}>
            <RefreshCw size={16} /> {busy ? "Checking…" : "Refresh status"}
          </button>
        </div>
        {!snapshot.androidApp && unified && (
          <p className="mvp-form-note">The Android app version appears after a supported app opens and checks in. Older app versions may not report this information yet.</p>
        )}
      </section>

      <section className="mvp-dashboard-grid">
        <article className="mvp-panel mvp-hero-panel">
          <div className="mvp-panel-copy">
            <span className="mvp-panel-kicker"><ShieldCheck size={16} /> {unified ? "One verified CrediSafe account" : "Connect your two CrediSafe accounts"}</span>
            <h2>{unified ? "Your Android journeys, available on the web." : "Bring your verified driving progress here."}</h2>
            <p>{unified
              ? "Android records GPS and phone-motion evidence. The backend validates each journey and owns the XP and reward ledgers. This website reads the confirmed result; it cannot create or modify driving awards."
              : "Your website profile and saved vehicles remain intact. Connect the Android account that owns your real journeys to import your profile and vehicle details and view the genuine server-validated progress."}</p>
            <div className="mvp-button-row">
              <Link className="mvp-button primary" href={unified ? "/app/trips" : "/app/link"}>{unified ? "View verified trips" : "Link Android account"}</Link>
              <Link className="mvp-button secondary" href="/app/profile"><CarFront size={17} /> Profile and vehicles</Link>
            </div>
          </div>
          <div className="mvp-score-hero">
            {unified ? (
              <>
                <div className="mvp-muted">Verified driving distance</div>
                <strong>{(progress?.verifiedDistanceKm ?? 0).toFixed(1)} km</strong>
                <span>Only trips with a server status of VALIDATED are included.</span>
              </>
            ) : (
              <>
                <div className="mvp-muted">Website account</div>
                <strong>Not linked yet</strong>
                <span>Website GPS previews remain temporary and never earn XP or rewards.</span>
              </>
            )}
          </div>
        </article>

        <article className="mvp-panel mvp-latest-panel">
          <div className="mvp-panel-title">
            <div><span>{unified ? "Latest verified Android journey" : "Latest saved browser route"}</span><h3>{latest ? formatDate(latest.endedAt) : "No journey available"}</h3></div>
            <Route size={22} />
          </div>
          {latest ? (
            <div className="mvp-trip-summary">
              <div><strong>{latest.distanceKm.toFixed(2)} km</strong><span>Distance</span></div>
              <div><strong>{formatDuration(latest.durationSeconds)}</strong><span>Duration</span></div>
              <div><strong>{unified ? `${latest.safetyScore ?? 0}/100` : `${latest.maximumSpeedKmh.toFixed(1)} km/h`}</strong><span>{unified ? "Verified safety score" : "Maximum speed"}</span></div>
              <div><strong>{unified ? `+${latest.xpEarned ?? 0} XP` : `${Math.round(latest.gpsQuality * 100)}%`}</strong><span>{unified ? "Confirmed XP" : "GPS quality"}</span></div>
            </div>
          ) : <p className="mvp-muted">{unified ? "No server-validated Android journeys are available yet." : "Link your Android account to show verified journey history."}</p>}
          <Link className="mvp-text-link" href={unified ? "/app/trips" : "/app/link"}>{unified ? "Open verified trip history →" : "Connect Android →"}</Link>
        </article>

        <article className="mvp-panel mvp-vehicle-panel">
          <div className="mvp-panel-title">
            <div><span>Primary vehicle</span><h3>{primaryVehicle?.makeModel ?? "No primary vehicle"}</h3></div>
            <CarFront size={22} />
          </div>
          <div className="mvp-vehicle-number">{primaryVehicle?.registrationNumber ?? "NOT SET"}</div>
          <div className="mvp-status-list">
            <span><i className={primaryVehicle ? "on" : "sim"} /> {primaryVehicle ? "Vehicle details saved" : "Add a vehicle to your profile"}</span>
            <span><i className="sim" /> {primaryVehicle?.verificationStatus === "verified" ? "Officially verified" : "Not officially verified"}</span>
          </div>
          <Link className="mvp-text-link" href="/app/profile">Manage profile and vehicle →</Link>
        </article>
      </section>
    </>
  );
}
