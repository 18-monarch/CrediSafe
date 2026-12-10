"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Award, ArrowRight, CarFront, History, Link2, Route, ShieldCheck, Trophy, Smartphone, RefreshCw, CheckCircle2, Clock3 } from "lucide-react";
import { formatDate, formatDuration } from "@/components/mvp/Formatters";
import { useMvp } from "@/components/mvp/MvpProvider";
import { LoadingState, MetricCard, PageHeader } from "@/components/mvp/UI";
import { androidRelease } from "@/lib/androidRelease";

function StepCard({ complete, title, detail }: { complete: boolean; title: string; detail: string }) {
  return (
    <article className={"mvp-onboarding-step " + (complete ? "complete" : "")}>
      <span>{complete ? <CheckCircle2 size={18} /> : <Clock3 size={18} />}</span>
      <div><strong>{title}</strong><small>{detail}</small></div>
    </article>
  );
}

export default function DashboardPage() {
  const { snapshot, ready, refresh, refreshing } = useMvp();
  const [justLinked, setJustLinked] = useState(false);

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem("credisafe:link-complete") === "1") {
        window.sessionStorage.removeItem("credisafe:link-complete");
        setJustLinked(true);
      }
    } catch {
      // The dashboard remains usable without session storage.
    }
  }, []);

  if (!ready) return <LoadingState />;

  const unified = snapshot.backendMode === "credisafe";
  const accountLinked = snapshot.accountLinked ?? unified;
  const backendUnavailable = snapshot.backendMode === "unavailable";
  const progress = snapshot.verifiedProgress;
  const latest = snapshot.trips[0];
  const primaryVehicle = snapshot.vehicles.find((vehicle) => vehicle.isPrimary);
  const verifiedTripCount = progress?.verifiedTripCount ?? 0;

  return (
    <>
      <PageHeader
        eyebrow={backendUnavailable ? "Connection recovery" : unified ? "Unified driver dashboard" : "Website account dashboard"}
        title={"Welcome back, " + (snapshot.profile.fullName.split(" ")[0] || "driver") + "."}
        description={backendUnavailable
          ? "Your website sign-in is active, but the latest Android data sync could not be confirmed. Retry the connection without re-entering your credentials unless the saved session has expired."
          : unified
            ? "Your verified driving history and progress are synced from the authoritative CrediSafe Android API."
            : "Your website profile and vehicle details are available. Connect your Android account to see verified journeys, XP and reward points here."}
        action={backendUnavailable && accountLinked
          ? <button className="mvp-button primary" onClick={() => refresh().catch(() => undefined)} disabled={refreshing}><RefreshCw size={17} /> {refreshing ? "Retrying…" : "Retry sync"}</button>
          : <Link className="mvp-button primary" href={accountLinked ? "/app/profile" : "/app/link"}>{accountLinked ? <CarFront size={18} /> : <Link2 size={18} />}{accountLinked ? "Manage account" : "Connect Android"}</Link>}
      />

      {justLinked && (
        <div className={"mvp-connection-banner mvp-link-complete " + (backendUnavailable ? "warning" : "success")} role="status">
          <CheckCircle2 size={20} />
          <span>
            <strong>{backendUnavailable ? "Your account link was saved." : "Your Android account is connected."}</strong>
            {backendUnavailable
              ? " The first data refresh is unavailable right now. Your website session is still active; use Retry sync below."
              : " You are now in your unified dashboard. The next step is to check in from your Android app."}
          </span>
          <Link className="mvp-text-link" href="/app/link">Connection details <ArrowRight size={14} /></Link>
        </div>
      )}

      <section className="mvp-metrics-grid mvp-dashboard-metrics">
        <MetricCard
          label={unified ? "Verified journeys" : accountLinked ? "Android account" : "Saved vehicles"}
          value={unified ? String(verifiedTripCount) : accountLinked ? (backendUnavailable ? "Linked" : "Connected") : String(snapshot.vehicles.length)}
          detail={unified ? "Server-validated Android trips" : accountLinked ? (backendUnavailable ? "Waiting for API sync" : "Secure account link") : "Website profile records"}
          icon={<Route size={22} />}
          tone="blue"
        />
        <MetricCard
          label={unified ? "Confirmed lifetime XP" : accountLinked ? "API sync" : "Android progress"}
          value={unified ? (progress?.totalXp ?? 0).toLocaleString() : accountLinked ? (backendUnavailable ? "Retry" : "Ready") : "Not linked"}
          detail={unified ? "Level " + (progress?.currentLevel ?? 1) + " · authoritative ledger" : accountLinked ? "Live backend connection state" : "Link your Android account"}
          icon={<Trophy size={22} />}
        />
        <MetricCard
          label={unified ? "Reward points" : accountLinked ? "Android app" : "Verified driving"}
          value={unified ? (progress?.rewardPoints ?? 0).toLocaleString() : accountLinked ? (backendUnavailable ? "Unknown" : snapshot.androidApp?.versionName ?? "Check-in pending") : "Unavailable"}
          detail={unified ? "Server-confirmed balance" : accountLinked ? "Reported by the installed app" : "No unlinked balance is displayed"}
          icon={<Award size={22} />}
          tone="gold"
        />
      </section>

      <section className="mvp-panel mvp-connection-panel" aria-labelledby="connection-status-heading">
        <div className="mvp-panel-title">
          <div>
            <span>Android and backend connection</span>
            <h3 id="connection-status-heading">Unified account status</h3>
          </div>
          <Smartphone size={22} />
        </div>
        <div className="mvp-trip-summary">
          <div><strong>{accountLinked ? "Linked" : backendUnavailable ? "Unknown" : "Not linked"}</strong><span>Android account</span></div>
          <div><strong>{unified ? "Reachable" : backendUnavailable ? "Unavailable" : "Not connected"}</strong><span>CrediSafe backend</span></div>
          <div><strong>{snapshot.androidApp?.versionName ?? "Not reported"}</strong><span>Last reported Android version</span></div>
          <div><strong>{snapshot.androidApp?.lastSeenAt ? new Date(snapshot.androidApp.lastSeenAt).toLocaleString() : backendUnavailable ? "Sync unavailable" : "Waiting for app check-in"}</strong><span>Last Android check-in</span></div>
        </div>
        <div className="mvp-button-row mvp-sync-row">
          <span className="mvp-muted">Website last synced: {snapshot.syncedAt ? new Date(snapshot.syncedAt).toLocaleString() : backendUnavailable ? "Sync unavailable" : "Not available"}</span>
          <button className="mvp-button secondary" onClick={() => refresh().catch(() => undefined)} disabled={refreshing}>
            <RefreshCw size={16} /> {refreshing ? "Checking…" : "Refresh status"}
          </button>
        </div>
        {backendUnavailable && (
          <div className="mvp-connection-banner warning">
            <strong>{accountLinked ? "The account link is saved; data sync is temporarily unavailable." : "The account service is temporarily unavailable."}</strong>
            <span>{accountLinked
              ? "Your website sign-in remains active. Retry the sync; reconnect only if the Android session has expired."
              : "Your website account remains available. Retry the status check before changing account settings."}</span>
          </div>
        )}
        {!snapshot.androidApp && unified && (
          <p className="mvp-form-note">The installed Android app reports its version after an authenticated check-in. This timestamp is the last report, not a live-online indicator.</p>
        )}
      </section>

      {accountLinked && (
        <section className="mvp-panel mvp-onboarding-panel">
          <div className="mvp-panel-title">
            <div><span>Your next steps</span><h3>{verifiedTripCount > 0 ? "Your CrediSafe account is ready." : "Complete your first Android check-in."}</h3></div>
            <ShieldCheck size={23} />
          </div>
          <div className="mvp-onboarding-grid">
            <StepCard complete title="Website and Android linked" detail="The signed account connection is saved." />
            <StepCard
              complete={Boolean(snapshot.androidApp)}
              title="Android app check-in"
              detail={snapshot.androidApp
                ? "Android " + snapshot.androidApp.versionName + " · version code " + snapshot.androidApp.versionCode
                : backendUnavailable
                  ? "Waiting until the backend can be reached."
                  : "Update to " + androidRelease.displayName + ", open the app and sign in."}
            />
            <StepCard
              complete={verifiedTripCount > 0}
              title="First verified journey"
              detail={verifiedTripCount > 0
                ? String(verifiedTripCount) + " server-validated journey(s) are available."
                : "A trip appears here only after Android submits evidence and the backend validates it."}
            />
          </div>
          <div className="mvp-button-row mvp-onboarding-actions">
            {backendUnavailable ? (
              <button className="mvp-button primary" onClick={() => refresh().catch(() => undefined)} disabled={refreshing}><RefreshCw size={16} /> {refreshing ? "Retrying…" : "Retry sync"}</button>
            ) : !snapshot.androidApp ? (
              <Link className="mvp-button primary" href="/download/android"><Smartphone size={16} /> Get Android {androidRelease.displayName}</Link>
            ) : (
              <Link className="mvp-button primary" href="/app/trips"><History size={16} /> View verified journeys</Link>
            )}
            <Link className="mvp-button secondary" href="/app/profile"><CarFront size={16} /> Check profile and vehicle</Link>
          </div>
          <p className="mvp-form-note">The website does not create driving records or award XP for browser GPS previews. Only server-validated Android journeys update verified progress.</p>
        </section>
      )}

      <section className="mvp-dashboard-grid">
        <article className="mvp-panel mvp-hero-panel">
          <div className="mvp-panel-copy">
            <span className="mvp-panel-kicker"><ShieldCheck size={16} /> {unified ? "One verified CrediSafe account" : accountLinked ? "Account link saved" : "Connect your two CrediSafe accounts"}</span>
            <h2>{unified
              ? "Your Android journeys, available on the web."
              : accountLinked
                ? "Your link is safe. We are restoring the data sync."
                : "Bring your verified driving progress here."}</h2>
            <p>{unified
              ? "Android records GPS and phone-motion evidence. The backend validates each journey and owns the XP and reward ledgers. This website reads the confirmed result; it cannot create or modify driving awards."
              : accountLinked
                ? "Your website and Android identities are linked. Once the API responds, your confirmed journeys, XP and rewards will appear here automatically."
                : "Your website profile and saved vehicles remain intact. Connect the Android account that owns your real journeys to view genuine server-validated progress."}</p>
            <div className="mvp-button-row">
              {accountLinked
                ? <Link className="mvp-button primary" href="/app/trips">View trip history</Link>
                : <Link className="mvp-button primary" href="/app/link">Link Android account</Link>}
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
                <div className="mvp-muted">{accountLinked ? "Account link" : "Website account"}</div>
                <strong>{accountLinked ? (backendUnavailable ? "Saved" : "Connected") : "Not linked"}</strong>
                <span>{accountLinked ? "Waiting for the authoritative Android sync when unavailable." : "Website GPS previews remain temporary and never earn XP or rewards."}</span>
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
              <div><strong>{unified ? String(latest.safetyScore ?? 0) + "/100" : latest.maximumSpeedKmh.toFixed(1) + " km/h"}</strong><span>{unified ? "Verified safety score" : "Maximum speed"}</span></div>
              <div><strong>{unified ? "+" + (latest.xpEarned ?? 0) + " XP" : Math.round(latest.gpsQuality * 100) + "%"}</strong><span>{unified ? "Confirmed XP" : "GPS quality"}</span></div>
            </div>
          ) : <p className="mvp-muted">{unified ? "No server-validated Android journeys are available yet." : accountLinked ? "The first verified journey will appear after Android submits evidence and the backend validates it." : "Link your Android account to show verified journey history."}</p>}
          <Link className="mvp-text-link" href={accountLinked ? "/app/trips" : "/app/link"}>{accountLinked ? "Open trip history →" : "Connect Android →"}</Link>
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
