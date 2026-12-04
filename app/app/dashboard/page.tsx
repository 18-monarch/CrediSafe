"use client";

import Link from "next/link";
import { Camera, CarFront, History, Route, ShieldCheck } from "lucide-react";
import { formatDate, formatDuration } from "@/components/mvp/Formatters";
import { useMvp } from "@/components/mvp/MvpProvider";
import { LoadingState, MetricCard, PageHeader } from "@/components/mvp/UI";

export default function DashboardPage() {
  const { snapshot, ready } = useMvp();
  if (!ready) return <LoadingState />;

  const latest = snapshot.trips[0];
  const latestAnalysis = snapshot.videoAnalyses[0];
  const primaryVehicle = snapshot.vehicles.find((vehicle) => vehicle.isPrimary);

  return (
    <>
      <PageHeader
        eyebrow="Driver dashboard"
        title={`Welcome back, ${snapshot.profile.fullName.split(" ")[0] || "driver"}.`}
        description="Your real web account details, saved vehicles, browser GPS route records and video evidence. Confirmed driving progress remains in the Android server ledger and is not mirrored to this web account."
        action={<Link className="mvp-button primary" href="/app/profile"><CarFront size={18} /> Manage vehicle</Link>}
      />

      <section className="mvp-metrics-grid">
        <MetricCard label="Registered vehicles" value={String(snapshot.vehicles.length)} detail="Saved to your account" icon={<CarFront size={22} />} tone="blue" />
        <MetricCard label="GPS route records" value={String(snapshot.trips.length)} detail="Actual browser captures only" icon={<Route size={22} />} />
        <MetricCard label="Video analyses" value={String(snapshot.videoAnalyses.length)} detail="Uploaded and processed evidence" icon={<Camera size={22} />} tone="green" />
        <MetricCard label="Verified driving progress" value="Android" detail="XP and reward ledger is not linked to this web account" icon={<ShieldCheck size={22} />} />
      </section>

      <section className="mvp-dashboard-grid">
        <article className="mvp-panel mvp-hero-panel">
          <div className="mvp-panel-copy">
            <span className="mvp-panel-kicker"><ShieldCheck size={16} /> Verified driving, not estimates</span>
            <h2>Real journeys belong in the Android app.</h2>
            <p>The Android app captures GPS and motion evidence. Its server validates uploaded telemetry before confirming a driving result or progress. This website does not invent a score, XP balance or reward claim.</p>
            <div className="mvp-button-row">
              <Link className="mvp-button primary" href="/app/trip">Record browser GPS route</Link>
              <Link className="mvp-button secondary" href="/app/trips"><History size={17} /> Route history</Link>
              <Link className="mvp-button secondary" href="/app/vision"><Camera size={17} /> Video evidence</Link>
            </div>
          </div>
          <div className="mvp-score-hero">
            <div className="mvp-muted">Verified driving results<br />are held by Android</div>
            <strong>No web-generated XP</strong>
            <span>Only server-validated Android journeys change confirmed progress.</span>
          </div>
        </article>

        <article className="mvp-panel mvp-latest-panel">
          <div className="mvp-panel-title">
            <div><span>Latest browser route</span><h3>{latest ? formatDate(latest.endedAt) : "No route recorded"}</h3></div>
            <Route size={22} />
          </div>
          {latest ? (
            <div className="mvp-trip-summary">
              <div><strong>{latest.distanceKm.toFixed(2)} km</strong><span>Distance</span></div>
              <div><strong>{formatDuration(latest.durationSeconds)}</strong><span>Duration</span></div>
              <div><strong>{latest.maximumSpeedKmh.toFixed(1)} km/h</strong><span>Maximum speed</span></div>
              <div><strong>{Math.round(latest.gpsQuality * 100)}%</strong><span>GPS quality</span></div>
            </div>
          ) : <p className="mvp-muted">No browser GPS route records are saved to this account yet.</p>}
          <Link className="mvp-text-link" href="/app/trips">Open route history →</Link>
        </article>

        <article className="mvp-panel mvp-vehicle-panel">
          <div className="mvp-panel-title">
            <div><span>Primary vehicle</span><h3>{primaryVehicle?.makeModel ?? "No primary vehicle"}</h3></div>
            <CarFront size={22} />
          </div>
          <div className="mvp-vehicle-number">{primaryVehicle?.registrationNumber ?? "NOT SET"}</div>
          <div className="mvp-status-list">
            <span><i className={primaryVehicle ? "on" : "sim"} /> {primaryVehicle ? "Vehicle details saved" : "Add a vehicle to your profile"}</span>
            <span><i className={latestAnalysis ? "on" : "sim"} /> {latestAnalysis ? "Video evidence processed" : "No video analysis recorded"}</span>
            <span><i className="sim" /> Official vehicle-data verification is not connected</span>
          </div>
          <Link className="mvp-text-link" href="/app/profile">Manage profile and vehicle →</Link>
        </article>
      </section>
    </>
  );
}
