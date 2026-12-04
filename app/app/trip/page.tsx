"use client";

import { TripRecorder } from "@/components/mvp/TripRecorder";
import { useMvp } from "@/components/mvp/MvpProvider";
import { LoadingState, PageHeader } from "@/components/mvp/UI";

export default function TripPage() {
  const { ready } = useMvp();
  if (!ready) return <LoadingState />;
  return (
    <>
      <PageHeader
        eyebrow="Actual route capture"
        title="Record a browser GPS route."
        description="Capture real location samples from this browser and save route metrics. Browser GPS alone cannot validate driving behaviour, issue a safety score or award XP and rewards."
      />
      <TripRecorder />
    </>
  );
}
