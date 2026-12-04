"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Gauge,
  LocateFixed,
  MapPin,
  Play,
  Radio,
  Route,
  Square,
} from "lucide-react";
import { formatDuration } from "./Formatters";
import { useMvp } from "./MvpProvider";
import { haversineKm } from "@/lib/mvp/scoring";
import type { GpsPoint, Trip } from "@/lib/mvp/types";

export function TripRecorder() {
  const { snapshot, busy, completeGpsTrip } = useMvp();
  const [recording, setRecording] = useState(false);
  const [interrupted, setInterrupted] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [distanceKm, setDistanceKm] = useState(0);
  const [speedKmh, setSpeedKmh] = useState(0);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [pointCount, setPointCount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [capturedRoute, setCapturedRoute] = useState<Trip | null>(null);
  const watchIdRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const startedAtRef = useRef<string | null>(null);
  const pointsRef = useRef<GpsPoint[]>([]);

  const primaryVehicle =
    snapshot.vehicles.find((vehicle) => vehicle.isPrimary) ?? snapshot.vehicles[0];
  const gpsSupported =
    typeof navigator === "undefined" ? true : "geolocation" in navigator;

  useEffect(() => () => cleanupGps(), []);

  useEffect(() => {
    const stopOnBackground = () => {
      if (document.visibilityState !== "visible" && watchIdRef.current !== null) {
        cleanupGps();
        pointsRef.current = [];
        startedAtRef.current = null;
        setInterrupted(true);
        setRecording(false);
        setError("The browser stopped receiving location updates when the page went into the background. This partial route was not saved.");
      }
    };
    document.addEventListener("visibilitychange", stopOnBackground);
    window.addEventListener("pagehide", stopOnBackground);
    return () => {
      document.removeEventListener("visibilitychange", stopOnBackground);
      window.removeEventListener("pagehide", stopOnBackground);
    };
  }, []);

  const qualityLabel = useMemo(() => {
    if (accuracy === null) return "Waiting for GPS";
    if (accuracy <= 15) return "Excellent signal";
    if (accuracy <= 35) return "Good signal";
    if (accuracy <= 75) return "Usable signal";
    return "Weak signal";
  }, [accuracy]);

  function startGps() {
    setError(null);
    setCapturedRoute(null);
    setInterrupted(false);

    if (document.visibilityState !== "visible") {
      setError("Bring CrediSafe to the foreground before recording a route.");
      return;
    }
    if (!gpsSupported) {
      setError("This browser does not provide the Geolocation API.");
      return;
    }
    if (!window.isSecureContext && window.location.hostname !== "localhost") {
      setError("Location recording requires HTTPS or localhost.");
      return;
    }

    pointsRef.current = [];
    startedAtRef.current = new Date().toISOString();
    setElapsed(0);
    setDistanceKm(0);
    setSpeedKmh(0);
    setAccuracy(null);
    setPointCount(0);
    setRecording(true);

    timerRef.current = window.setInterval(() => setElapsed((value) => value + 1), 1000);
    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        const point: GpsPoint = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          timestamp: position.timestamp || Date.now(),
          accuracy: position.coords.accuracy,
          speed: position.coords.speed,
          heading: position.coords.heading,
        };
        const previous = pointsRef.current.at(-1);
        if (previous) {
          const distance = haversineKm(previous, point);
          const seconds = (point.timestamp - previous.timestamp) / 1000;
          const calculatedSpeed = seconds > 0 ? distance / (seconds / 3600) : 0;
          if (distance <= 2 && calculatedSpeed <= 180) {
            setDistanceKm((value) => value + distance);
            setSpeedKmh(
              point.speed !== null ? Math.max(0, point.speed * 3.6) : calculatedSpeed,
            );
          }
        }
        pointsRef.current.push(point);
        setAccuracy(point.accuracy);
        setPointCount(pointsRef.current.length);
      },
      (geoError) => {
        const messages: Record<number, string> = {
          1: "Location permission was denied. Enable it in browser settings and try again.",
          2: "Your location is currently unavailable.",
          3: "The GPS request timed out. Move near an open area and retry.",
        };
        setError(messages[geoError.code] ?? geoError.message);
        cleanupGps();
        setRecording(false);
      },
      { enableHighAccuracy: true, maximumAge: 1000, timeout: 15000 },
    );
  }

  async function stopGps() {
    cleanupGps();
    setRecording(false);
    const points = pointsRef.current;
    if (!startedAtRef.current || points.length < 2) {
      setError("Not enough GPS samples were captured. Keep the route active a little longer before finishing.");
      return;
    }

    try {
      const route = await completeGpsTrip({
        startedAt: startedAtRef.current,
        endedAt: new Date().toISOString(),
        points,
        vehicleId: primaryVehicle?.id ?? null,
      });
      setCapturedRoute(route);
      pointsRef.current = [];
      startedAtRef.current = null;
    } catch (captureError) {
      setError(captureError instanceof Error ? captureError.message : "The GPS route could not be calculated.");
    }
  }

  function cleanupGps() {
    if (watchIdRef.current !== null && typeof navigator !== "undefined" && "geolocation" in navigator) {
      navigator.geolocation.clearWatch(watchIdRef.current);
    }
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    watchIdRef.current = null;
    timerRef.current = null;
  }

  return (
    <div className="mvp-trip-workspace">
      <section className="mvp-trip-control-panel">
        <div className="mvp-gps-panel">
          <span className="mvp-panel-kicker"><LocateFixed size={16} /> Browser GPS route capture</span>
          <h2>{recording ? "Recording your route." : "Record an actual GPS route."}</h2>
          <p>
            This records location samples from the browser only. It does not capture Android motion sensors,
            verify road conditions or calculate a driving-safety score. It never awards XP or reward points.
            Use the Android app for verified driving journeys.
          </p>

          {interrupted && (
            <div className="mvp-inline-error" role="status">
              <AlertTriangle size={18} /><span>The interrupted partial route was discarded. Start a new recording.</span>
            </div>
          )}

          <div className="mvp-live-metrics">
            <div><Gauge /><strong>{recording ? Math.round(speedKmh) : "—"}</strong><span>km/h</span></div>
            <div><Route /><strong>{recording ? distanceKm.toFixed(2) : "—"}</strong><span>kilometres</span></div>
            <div><Radio /><strong>{recording ? formatDuration(elapsed) : "—"}</strong><span>elapsed</span></div>
            <div><MapPin /><strong>{accuracy === null ? "—" : Math.round(accuracy)}</strong><span>metres accuracy</span></div>
          </div>

          <div className="mvp-gps-status">
            <span><i className={recording ? "live" : ""} /> {recording ? "Recording" : "Ready"}</span>
            <span>{qualityLabel}</span>
            <span>{pointCount} location samples</span>
          </div>

          {!recording ? (
            <button className="mvp-button primary large" disabled={busy || !gpsSupported} onClick={startGps}>
              <Play size={18} /> Start GPS recording
            </button>
          ) : (
            <button className="mvp-button danger large" disabled={busy} onClick={stopGps}>
              <Square size={18} /> Stop recording
            </button>
          )}
        </div>

        {error && <div className="mvp-inline-error"><AlertTriangle size={18} /><span>{error}</span></div>}

        {capturedRoute && (
          <div className="mvp-panel mvp-saved-route" role="status">
            <span className="mvp-panel-kicker"><CheckCircle2 size={16} /> Route captured</span>
            <h3>{capturedRoute.distanceKm.toFixed(2)} km captured</h3>
            <p>
              {formatDuration(capturedRoute.durationSeconds)} · average {capturedRoute.averageSpeedKmh.toFixed(1)} km/h ·
              maximum {capturedRoute.maximumSpeedKmh.toFixed(1)} km/h
            </p>
            <small>This route summary remains in the current page session only. It was not sent to Supabase and does not update trip history, safety scores, XP or rewards.</small>
          </div>
        )}
      </section>

      <aside className="mvp-trip-sidebar">
        <div className="mvp-panel">
          <span className="mvp-panel-kicker">Route vehicle</span>
          <h3>{primaryVehicle?.makeModel ?? "No vehicle selected"}</h3>
          <div className="mvp-vehicle-number">{primaryVehicle?.registrationNumber ?? "ADD VEHICLE"}</div>
          <p className="mvp-muted">
            Saved vehicle details are user-entered. Official registration and ownership verification is not connected.
          </p>
        </div>

        <div className="mvp-panel mvp-scoring-explainer">
          <span className="mvp-panel-kicker">Capture scope</span>
          <h3>What this browser can record</h3>
          <div><span>GPS coordinates and timestamps</span><strong>Recorded</strong></div>
          <div><span>Distance and duration</span><strong>Calculated</strong></div>
          <div><span>Phone motion evidence</span><strong>Android only</strong></div>
          <div><span>Server-verified safety result</span><strong>Android only</strong></div>
          <div><span>XP and reward points</span><strong>Not issued here</strong></div>
          <small>Only Android journeys validated by the CrediSafe server can update confirmed driving progress.</small>
        </div>
      </aside>
    </div>
  );
}
