"use client";

import Link from "next/link";
import { Award, Camera, CarFront, Gauge, Route, ShieldCheck, Sparkles, Trophy, Zap } from "lucide-react";
import { formatDate, formatDuration } from "@/components/mvp/Formatters";
import { useMvp } from "@/components/mvp/MvpProvider";
import { LoadingState, MetricCard, PageHeader, ScoreRing } from "@/components/mvp/UI";
import { XpBreakdownCard } from "@/components/mvp/XpBreakdown";
import { levelProgress } from "@/lib/mvp/scoring";

export default function DashboardPage() {
  const { snapshot, ready } = useMvp();
  if (!ready) return <LoadingState />;

  const latest = snapshot.trips[0];
  const webGpsPreview = latest?.mode === "gps";
  const simulationPreview = latest?.mode === "simulation";
  const latestAnalysis = snapshot.videoAnalyses[0];
  const levelState = levelProgress(snapshot.profile.totalXp);
  const rank = snapshot.leaderboard.find((entry) => entry.isCurrentUser)?.rank ?? null;

  return (
    <>
      <PageHeader
        eyebrow="Driver dashboard"
        title={`Welcome back, ${snapshot.profile.fullName.split(" ")[0]}.`}
        description="Review website demonstrations and route previews. Verified driving XP and rewards are issued by the Android server ledger; the web account is not yet linked to that account."
        action={<Link className="mvp-button primary" href="/app/trip"><Gauge size={18} /> Open route preview</Link>}
      />

      <section className="mvp-metrics-grid">
        <MetricCard label="Safety score" value={webGpsPreview ? "Unverified" : simulationPreview ? "Demo only" : "—"} detail={webGpsPreview ? "Browser GPS cannot verify phone-sensor or road evidence" : simulationPreview ? "Synthetic scenario, not a real driver assessment" : "No verified Android score is connected"} icon={<ShieldCheck size={22} />} tone="green" />
        <MetricCard label="Web account XP" value={snapshot.profile.totalXp.toLocaleString("en-IN")} detail="Legacy web balance · not Android-verified XP" icon={<Zap size={22} />} tone="blue" />
        <MetricCard label="Web reward balance" value={snapshot.profile.rewardPoints.toLocaleString("en-IN")} detail="Legacy web balance · redemption paused" icon={<Award size={22} />} tone="gold" />
        <MetricCard label="Android city rank" value={rank ? `#${rank}` : "Not connected"} detail="Verified Android leaderboard feed is not linked to this web account" icon={<Trophy size={22} />} />
      </section>

      <section className="mvp-dashboard-grid">
        <article className="mvp-panel mvp-hero-panel">
          <div className="mvp-panel-copy">
            <span className="mvp-panel-kicker"><Sparkles size={16} /> Complete product loop</span>
            <h2>Understand the journey before earning rewards.</h2>
            <p>Explore deterministic demonstrations, inspect browser GPS route previews and review vehicle video evidence. Confirmed driving scores, XP and rewards require a server-validated journey recorded by the Android app.</p>
            <div className="mvp-button-row">
              <Link className="mvp-button primary" href="/app/trip">Start journey</Link>
              <Link className="mvp-button secondary" href="/app/trips">View history</Link>
              <Link className="mvp-button secondary" href="/app/vision"><Camera size={17} /> Verify video</Link>
            </div>
          </div>
          <div className="mvp-score-hero">
            {webGpsPreview ? <div className="mvp-muted">Browser route preview<br/>No verified safety score</div> : simulationPreview ? <ScoreRing score={latest?.safetyScore ?? 0} size={148} /> : <div className="mvp-muted">No Android-verified result<br/>available to this web account</div>}
            <strong>{webGpsPreview ? "0 verified XP" : simulationPreview ? `Estimate ${latest?.xpEarned ?? 0} XP · not credited` : "Ready to preview"}</strong>
            <span>{latest ? simulationPreview ? "Synthetic demo result" : "Unverified browser GPS result" : "Run a demonstration"}</span>
          </div>
        </article>

        <article className="mvp-panel mvp-level-panel">
          <div className="mvp-panel-title"><div><span>Web account progression</span><h3>{snapshot.profile.level}</h3></div><Zap size={22} /></div>
          <p className="mvp-muted">This web profile is separate from your Android verified XP and streak history. New website previews do not advance this balance.</p>
          <div className="mvp-progress-meta"><span>{snapshot.profile.totalXp.toLocaleString("en-IN")} XP</span><span>{levelState.target.toLocaleString("en-IN")} XP target</span></div>
          <div className="mvp-progress"><i style={{ width: `${levelState.progress}%` }} /></div>
          <p>{levelState.remaining.toLocaleString("en-IN")} XP until the next level.</p>
        </article>


        {latest && (
          <article className="mvp-panel mvp-xp-dashboard-panel">
            <XpBreakdownCard trip={latest} compact />
          </article>
        )}

        <article className="mvp-panel mvp-latest-panel">
          <div className="mvp-panel-title"><div><span>Latest journey</span><h3>{latest ? formatDate(latest.endedAt) : "No trip recorded"}</h3></div><Route size={22} /></div>
          {latest ? (
            <div className="mvp-trip-summary">
              <div><strong>{latest.distanceKm.toFixed(1)} km</strong><span>Distance</span></div>
              <div><strong>{formatDuration(latest.durationSeconds)}</strong><span>Duration</span></div>
              <div><strong>{latest.maximumSpeedKmh.toFixed(0)} km/h</strong><span>Maximum</span></div>
              <div><strong>{latest.mode === "gps" ? "Live GPS" : "Simulation"}</strong><span>Trip mode</span></div>
            </div>
          ) : <p className="mvp-muted">Your latest trip metrics will appear here.</p>}
        </article>

        <article className="mvp-panel mvp-vehicle-panel">
          <div className="mvp-panel-title"><div><span>Primary vehicle</span><h3>{snapshot.vehicles.find((vehicle) => vehicle.isPrimary)?.makeModel ?? "Add a vehicle"}</h3></div><CarFront size={22} /></div>
          <div className="mvp-vehicle-number">{snapshot.vehicles.find((vehicle) => vehicle.isPrimary)?.registrationNumber ?? "NOT SET"}</div>
          <div className="mvp-status-list">
            <span><i className="on" /> Driver profile ready</span>
            <span><i className="on" /> GPS trip engine ready</span>
            <span><i className={latestAnalysis?.matchedRegisteredPlate ? "on" : "sim"} /> {latestAnalysis?.matchedRegisteredPlate ? "Vehicle plate matched by video" : "Python video verification ready"}</span>
            <span><i className="sim" /> FASTag integration simulated</span>
          </div>
          <Link className="mvp-text-link" href="/app/profile">Manage profile and vehicle →</Link>
        </article>
      </section>
    </>
  );
}
