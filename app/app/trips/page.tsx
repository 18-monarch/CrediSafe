"use client";

import Link from "next/link";
import { Camera, Gauge, MapPin, Route } from "lucide-react";
import { formatDate, formatDuration } from "@/components/mvp/Formatters";
import { useMvp } from "@/components/mvp/MvpProvider";
import { EmptyState, LoadingState, PageHeader } from "@/components/mvp/UI";

export default function TripsPage() {
  const { snapshot, ready } = useMvp();
  if (!ready) return <LoadingState />;

  return (
    <>
      <PageHeader
        eyebrow="Route history"
        title="Actual GPS route records."
        description="This history shows previously stored browser GPS route records. New browser captures remain in the current page session until a safe dedicated storage contract is available. These are route metrics only—not verified driving assessments."
        action={<Link href="/app/trip" className="mvp-button primary"><Gauge size={18} /> Record a route</Link>}
      />

      {snapshot.trips.length === 0 ? (
        <EmptyState
          icon={<Route size={28} />}
          title="No saved browser route records"
          description="No previously saved browser GPS route is available for this account. A new browser capture is shown only in the current page session. Use Android for verified journeys and progress."
          action={<Link href="/app/trip" className="mvp-button primary">Start GPS recording</Link>}
        />
      ) : (
        <div className="mvp-trip-list">
          {snapshot.trips.map((trip) => {
            const analysis = snapshot.videoAnalyses.find((item) => item.tripId === trip.id);
            return (
              <article className="mvp-trip-card" key={trip.id}>
                <div className="mvp-muted"><MapPin size={25} /><br />GPS route<br />Unverified</div>
                <div className="mvp-trip-card-main">
                  <div className="mvp-trip-card-head">
                    <div>
                      <span className="mvp-mode-badge gps">Browser GPS capture</span>
                      <h3>{trip.distanceKm.toFixed(2)} km route</h3>
                      <p>{formatDate(trip.endedAt)}</p>
                    </div>
                    <strong className="mvp-xp-badge">Route record</strong>
                  </div>
                  <div className="mvp-trip-stats">
                    <span><Route size={16} /> {trip.distanceKm.toFixed(2)} km</span>
                    <span><Gauge size={16} /> {trip.averageSpeedKmh.toFixed(1)} km/h avg</span>
                    <span><MapPin size={16} /> GPS {Math.round(trip.gpsQuality * 100)}%</span>
                    <span>{formatDuration(trip.durationSeconds)}</span>
                    <span>Max {trip.maximumSpeedKmh.toFixed(1)} km/h</span>
                  </div>
                  <div className="mvp-trip-evidence-row">
                    {analysis ? (
                      <span className={analysis.matchedRegisteredPlate ? "matched" : "review"}>
                        <Camera size={14} />
                        {analysis.matchedRegisteredPlate ? "Plate read matched the selected vehicle" : "Video analysed · review evidence"}
                      </span>
                    ) : (
                      <Link href="/app/vision"><Camera size={14} /> Add video evidence</Link>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
