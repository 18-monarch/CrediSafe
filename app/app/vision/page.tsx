"use client";

import { VideoVerification } from "@/components/mvp/VideoVerification";
import { useMvp } from "@/components/mvp/MvpProvider";
import { LoadingState, PageHeader } from "@/components/mvp/UI";

export default function VisionPage() {
  const { ready } = useMvp();
  if (!ready) return <LoadingState />;
  return (
    <>
      <PageHeader
        eyebrow="Combined intelligence layer"
        title="Review video evidence against your saved vehicle details."
        description="The website can compare a video plate read with a registration string you saved on your profile. Browser GPS is route measurement only; Android owns motion-sensor validation and authoritative driving results."
      />
      <VideoVerification />
    </>
  );
}
