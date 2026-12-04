"use client";

import Link from "next/link";
import { Award, Gauge, MapPin, Route, ShieldCheck } from "lucide-react";
import { formatDate, formatDuration } from "@/components/mvp/Formatters";
import { useMvp } from "@/components/mvp/MvpProvider";
import { EmptyState, LoadingState, PageHeader } from "@/components/mvp/UI";

export default function TripsPage() {
  const { snapshot, ready } = useMvp();
  if (!ready) return <LoadingState />;
  const unified = snapshot.backendMode === "credisafe";

  return (
    <>
      <PageHeader
        eyebrow={unified ? "Verified Android history" : "Browser route history"}
        title={unified ? "Your server-validated journeys." : "Connect Android for verified journeys."}
        description={unified
          ? "Every journey below has status VALIDATED on the CrediSafe backend. Scores, XP and reward points are read-only server decisions."
          : "This account is not yet linked to Android. Existing browser GPS route records are route measurements only; they are not verified drives and do not earn progress."}
        action={<Link href={unified ? "/app/trip" : "/app/link"} className="mvp-button primary">{unified ? <Gauge size={18} /> : <ShieldCheck size={18} />}{unified ? "Preview a browser route" : "Connect Android"}</Link>}
      />

      {snapshot.trips.length === 0 ? (
        <EmptyState
          icon={<Route size={28} />}
          title={unified ? "No verified journeys yet" : "Android account not linked"}
          description={unified
            ? "A journey appears here only after the Android backend validates its uploaded GPS and motion evidence. Interrupted, rejected or unfinalized journeys are not shown as verified."
            : "Connect the Android account that owns your trips to read genuine server-validated history, scores, XP and reward points."}
          action={<Link href={unified ? "/app/profile" : "/app/link"} className="mvp-button primary">{unified ? "Manage account" : "Link Android account"}</Link>}
        />
      ) : (
        <div className="mvp-trip-list">
          {snapshot.trips.map((trip) => (
            <article className="mvp-trip-card" key={trip.id}>
              <div className="mvp-muted"><MapPin size={25} /><br />{unified ? "Verified" : "GPS route"}<br />{unified ? "Android" : "Unverified"}</div>
              <div className="mvp-trip-card-main">
                <div className="mvp-trip-card-head">
                  <div>
                    <span className={`mvp-mode-badge ${unified ? "verified" : "gps"}`}>{unified ? "Server-validated Android journey" : "Historical browser GPS record"}</span>
                    <h3>{trip.distanceKm.toFixed(2)} km journey</h3>
                    <p>{formatDate(trip.endedAt)}</p>
                  </div>
                  <strong className="mvp-xp-badge">{unified ? `+${trip.xpEarned ?? 0} XP` : "Route only"}</strong>
                </div>
                <div className="mvp-trip-stats">
                  <span><Route size={16} /> {trip.distanceKm.toFixed(2)} km</span>
                  <span><Gauge size={16} /> {trip.averageSpeedKmh.toFixed(1)} km/h avg</span>
                  <span><MapPin size={16} /> GPS {Math.round(trip.gpsQuality * 100)}%</span>
                  <span>{formatDuration(trip.durationSeconds)}</span>
                  {unified && <span><ShieldCheck size={16} /> Score {trip.safetyScore ?? 0}/100</span>}
                  {unified && <span><Award size={16} /> +{trip.rewardPointsEarned ?? 0} reward points</span>}
                </div>
                {unified && <p className="mvp-muted">Decision ruleset: {trip.rulesetVersion ?? "Not available"}. This is an authoritative server result; raw telemetry is not exposed by the website.</p>}
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
