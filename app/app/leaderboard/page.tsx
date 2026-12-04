"use client";

import Link from "next/link";
import { Trophy } from "lucide-react";
import { useMvp } from "@/components/mvp/MvpProvider";
import { LoadingState, PageHeader } from "@/components/mvp/UI";

export default function LeaderboardPage() {
  const { ready, snapshot } = useMvp();
  if (!ready) return <LoadingState />;
  const unified = snapshot.backendMode === "credisafe";

  return (
    <>
      <PageHeader
        eyebrow="Community recognition"
        title="Verified rankings only."
        description={unified
          ? "Your own XP and verified progress are synced from Android. A public ranking feed is not yet enabled for the website, so no other drivers' identities or totals are exposed."
          : "A public ranking must come from authenticated, server-validated Android progress. Connect your Android account to see your own verified progress; public rankings are not yet enabled on the website."}
        action={!unified ? <Link className="mvp-button primary" href="/app/link">Connect Android</Link> : undefined}
      />
      <section className="mvp-panel">
        <div className="mvp-panel-title">
          <div><span>Android verified leaderboard</span><h3>{unified ? "Public rankings are not enabled yet" : "Connect your Android account"}</h3></div>
          <Trophy size={24} />
        </div>
        <p className="mvp-muted">
          {unified
            ? "Your verified XP and reward balance are available on the dashboard. We will publish community rankings only after an explicit privacy and visibility policy is implemented. No placeholder names, ranks or XP totals are displayed."
            : "Link your Android account to view your own verified progress on the dashboard. Website GPS route records never contribute to rankings."}
        </p>
      </section>
    </>
  );
}
