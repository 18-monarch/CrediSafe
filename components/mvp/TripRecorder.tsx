"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Gauge, LocateFixed, MapPin, Play, Radio, Route, Square, Zap } from "lucide-react";
import { formatDuration } from "./Formatters";
import { useMvp } from "./MvpProvider";
import { ScoreRing } from "./UI";
import { XpBreakdownCard } from "./XpBreakdown";
import { haversineKm } from "@/lib/mvp/scoring";
import type { GpsPoint, Trip } from "@/lib/mvp/types";

const demoSteps = [
  "Demo vehicle ready",
  "Simulation started",
  "Illustrative route generated",
  "Synthetic safety score shown",
  "XP estimate explained",
  "No reward points issued",
  "Preview saved · no account progress",
];

export function TripRecorder() {
  const { snapshot, busy, simulateTrip, completeGpsTrip } = useMvp();
  const [mode, setMode] = useState<"simulation" | "gps">("simulation");
  const [recording, setRecording] = useState(false);
  const [interrupted, setInterrupted] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [distanceKm, setDistanceKm] = useState(0);
  const [speedKmh, setSpeedKmh] = useState(0);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [pointCount, setPointCount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Trip | null>(null);
  const [demoStep, setDemoStep] = useState(-1);
  const watchIdRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const startedAtRef = useRef<string | null>(null);
  const pointsRef = useRef<GpsPoint[]>([]);
  const demoTimersRef = useRef<number[]>([]);

  const primaryVehicle = snapshot.vehicles.find((vehicle) => vehicle.isPrimary) ?? snapshot.vehicles[0];
  const gpsSupported = typeof navigator === "undefined" ? true : "geolocation" in navigator;

  useEffect(() => () => cleanupGps(), []);
  // Safari suspends browser geolocation when backgrounded or locked.
  // Invalidate the partial journey instead of silently counting idle time.
  useEffect(() => {
    const stopOnBackground = () => {
      if (document.visibilityState !== "visible" && watchIdRef.current !== null) {
        cleanupGps();
        pointsRef.current = [];
        startedAtRef.current = null;
        setInterrupted(true);
        setRecording(false);
        setError("Web GPS was interrupted when this page became hidden. For reliable records, keep Safari visible and start a new journey.");
      }
    };
    document.addEventListener("visibilitychange", stopOnBackground);
    window.addEventListener("pagehide", stopOnBackground);
    return () => {
      document.removeEventListener("visibilitychange", stopOnBackground);
      window.removeEventListener("pagehide", stopOnBackground);
    };
  }, []);
  useEffect(() => () => demoTimersRef.current.forEach(window.clearTimeout), []);

  const qualityLabel = useMemo(() => {
    if (accuracy === null) return "Waiting for GPS";
    if (accuracy <= 15) return "Excellent signal";
    if (accuracy <= 35) return "Good signal";
    if (accuracy <= 75) return "Usable signal";
    return "Weak signal";
  }, [accuracy]);

  async function runSimulation(preset: "safe_city" | "mixed_city") {
    setError(null);
    setResult(null);
    setDemoStep(0);
    demoTimersRef.current.forEach(window.clearTimeout);
    demoTimersRef.current = demoSteps.slice(1).map((_, index) => window.setTimeout(() => setDemoStep(index + 1), 430 * (index + 1)));
    try {
      const trip = await simulateTrip(preset);
      setDemoStep(demoSteps.length);
      setResult(trip);
    } catch (simulationError) {
      setDemoStep(-1);
      setError(simulationError instanceof Error ? simulationError.message : "Simulation could not complete");
    }
  }

  function startGps() {
    setError(null);
    setResult(null);
    setInterrupted(false);
    if (document.visibilityState !== "visible") {
      setError("Bring CrediSafe to the foreground before starting a browser journey.");
      return;
    }
    if (!gpsSupported) {
      setError("This browser does not provide the Geolocation API.");
      return;
    }
    if (!window.isSecureContext && window.location.hostname !== "localhost") {
      setError("Live GPS requires HTTPS or localhost.");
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
          const calculatedSpeed = seconds > 0 ? (distance / (seconds / 3600)) : 0;
          if (distance <= 2 && calculatedSpeed <= 180) {
            setDistanceKm((value) => value + distance);
            setSpeedKmh(point.speed !== null ? Math.max(0, point.speed * 3.6) : calculatedSpeed);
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
      setError("Not enough GPS samples were captured. Keep the trip active a little longer and move before stopping.");
      return;
    }
    try {
      const trip = await completeGpsTrip({
        startedAt: startedAtRef.current,
        endedAt: new Date().toISOString(),
        points,
        vehicleId: primaryVehicle?.id ?? null,
      });
      setResult(trip);
    } catch (gpsError) {
      setError(gpsError instanceof Error ? gpsError.message : "GPS trip could not be saved");
    }
  }

  function cleanupGps() {
    if (watchIdRef.current !== null && typeof navigator !== "undefined") navigator.geolocation.clearWatch(watchIdRef.current);
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    watchIdRef.current = null;
    timerRef.current = null;
  }

  return (
    <div className="mvp-trip-workspace">
      <section className="mvp-trip-control-panel">
        <div className="mvp-mode-switch" role="tablist" aria-label="Trip mode">
          <button className={mode === "simulation" ? "active" : ""} onClick={() => !recording && setMode("simulation")}><Play size={17} /> Presentation simulation</button>
          <button className={mode === "gps" ? "active" : ""} onClick={() => setMode("gps")}><LocateFixed size={17} /> Browser GPS preview</button>
        </div>

        {mode === "simulation" ? (
          <div className="mvp-simulation-panel">
            <span className="mvp-panel-kicker"><Zap size={16} /> Presentation-only simulation</span>
            <h2>Explore the shared XP rules in seconds.</h2>
            <p>This is a presentation-only scenario using the Android XP_RULESET_V1 preview formula. It does not update account XP, streaks, rankings or redeemable rewards.</p>
            <div className="mvp-simulation-presets">
              <button disabled={busy || demoStep >= 0} onClick={() => runSimulation("safe_city")}>
                <ShieldPreset icon={<CheckCircle2 />} title="Safe-city scenario" detail="8.4 km · synthetic 97/100 · XP estimate" />
              </button>
              <button disabled={busy || demoStep >= 0} onClick={() => runSimulation("mixed_city")}>
                <ShieldPreset icon={<AlertTriangle />} title="Mixed-city scenario" detail="10.7 km · synthetic 88/100 · XP estimate" />
              </button>
            </div>
            {demoStep >= 0 && (
              <div className="mvp-demo-sequence">
                {demoSteps.map((step, index) => (
                  <div className={index < demoStep ? "done" : index === demoStep ? "active" : ""} key={step}>
                    <i>{index < demoStep ? <CheckCircle2 size={15} /> : index + 1}</i><span>{step}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="mvp-gps-panel">
            <span className="mvp-panel-kicker"><Radio size={16} /> Browser GPS route preview</span>
            <h2>{recording ? "Browser route preview is active." : "Preview route tracking in your browser."}</h2>
            <p>{recording ? "Keep Safari visible and the screen unlocked. Browser GPS can pause when backgrounded; Android is required for full telematics." : "Browser GPS is foreground-only and does not use Android Rules Engine v2. Your web journey is a limited preview."}</p>
            {interrupted && <div className="mvp-inline-error" role="status"><AlertTriangle size={18}/><span>The interrupted partial recording was discarded. Start a new trip.</span></div>}

            <div className="mvp-live-metrics">
              <div><Gauge /><strong>{Math.round(speedKmh)}</strong><span>km/h</span></div>
              <div><Route /><strong>{distanceKm.toFixed(2)}</strong><span>kilometres</span></div>
              <div><Radio /><strong>{formatDuration(elapsed)}</strong><span>elapsed</span></div>
              <div><MapPin /><strong>{accuracy === null ? "—" : Math.round(accuracy)}</strong><span>metres accuracy</span></div>
            </div>

            <div className="mvp-gps-status">
              <span><i className={recording ? "live" : ""} /> {recording ? "Recording" : "Ready"}</span>
              <span>{qualityLabel}</span>
              <span>{pointCount} samples</span>
            </div>

            {!recording ? (
              <button className="mvp-button primary large" disabled={busy || !gpsSupported} onClick={startGps}><Play size={18} /> Start browser preview</button>
            ) : (
              <button className="mvp-button danger large" disabled={busy} onClick={stopGps}><Square size={18} /> Stop and save preview</button>
            )}
          </div>
        )}

        {error && <div className="mvp-inline-error"><AlertTriangle size={18} /><span>{error}</span></div>}
      </section>

      <aside className="mvp-trip-sidebar">
        <div className="mvp-panel">
          <span className="mvp-panel-kicker">Trip identity</span>
          <h3>{primaryVehicle?.makeModel ?? "No vehicle added"}</h3>
          <div className="mvp-vehicle-number">{primaryVehicle?.registrationNumber ?? "ADD VEHICLE"}</div>
          <p className="mvp-muted">Vehicle verification is simulated until an official data partnership is available.</p>
        </div>

        <div className="mvp-panel mvp-scoring-explainer">
          <span className="mvp-panel-kicker">Browser GPS · Limited pilot</span>
          <h3>What your web journey can record</h3>
          <div><span>Distance and journey duration</span><strong>Recorded</strong></div>
          <div><span>GPS speed and accuracy</span><strong>Recorded</strong></div>
          <div><span>Harsh-motion evidence</span><strong>Android only</strong></div>
          <div><span>Posted road speed limits</span><strong>Not verified in web</strong></div>
          <div><span>Web-GPS XP and reward points</span><strong>Not issued</strong></div>
          <small>This browser experience is a GPS route preview only. The linked Android Beta 4.2 build records motion evidence and receives server-validated journey decisions.</small>
        </div>
      </aside>

      <AnimatePresence>
        {result && (
          <motion.div className="mvp-result-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div className="mvp-result-dialog" initial={{ opacity: 0, scale: .94, y: 24 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: .96 }}>
              <button className="mvp-result-close" onClick={() => { setResult(null); setDemoStep(-1); }}>×</button>
              <span className="mvp-panel-kicker"><CheckCircle2 size={16} /> {result.mode === "gps" ? "Browser journey saved" : "Simulation preview complete"}</span>
              {result.xpBreakdown.version.startsWith("WEB_GPS_PREVIEW_")
                ? <div className="mvp-inline-error"><AlertTriangle size={18} /><span>GPS-only preview · no verified safety score or XP</span></div>
                : <><ScoreRing score={result.safetyScore} size={142} /><p className="mvp-muted">Illustrative simulation score only · not a verified driving assessment</p></>}
              <h2>{result.mode === "gps" ? "Browser journey saved." : "Simulation preview completed."}</h2>
              <p>{result.mode === "gps" ? "Distance and route quality were recorded. Browser GPS cannot verify phone sensors, road context or driving behaviour, so no XP, streak or reward points are credited." : "This demonstration explains the Android XP calculation. It does not change your account progression, leaderboard or reward balance."}</p>
              <div className="mvp-result-stats">
                <div><strong>{result.xpEarned}</strong><span>{result.mode === "simulation" ? "Estimated XP · not credited" : "Verified XP · not issued"}</span></div>
                <div><strong>0</strong><span>Confirmed reward points</span></div>
                <div><strong>{result.distanceKm.toFixed(1)} km</strong><span>Recorded distance</span></div>
              </div>
              <XpBreakdownCard trip={result} />
              <button className="mvp-button primary large" onClick={() => { setResult(null); setDemoStep(-1); }}>Continue to dashboard</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ShieldPreset({ icon, title, detail }: { icon: React.ReactNode; title: string; detail: string }) {
  return <><i>{icon}</i><span><strong>{title}</strong><small>{detail}</small></span></>;
}
