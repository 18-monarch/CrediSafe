"use client";

import { TripRecorder } from "@/components/mvp/TripRecorder";
import { useMvp } from "@/components/mvp/MvpProvider";
import { LoadingState, PageHeader } from "@/components/mvp/UI";

export default function TripPage() {
  const { ready } = useMvp();
  if (!ready) return <LoadingState />;
  return (
    <>
      <PageHeader eyebrow="Journey preview" title="Explore a journey. Understand what Android verifies." description="Run a guided simulation or a foreground-only browser GPS route preview. Neither can confirm a real driving score, account XP or rewards." />
      <TripRecorder />
    </>
  );
}
