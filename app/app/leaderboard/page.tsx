"use client";

import { Trophy } from "lucide-react";
import { useMvp } from "@/components/mvp/MvpProvider";
import { LoadingState, PageHeader } from "@/components/mvp/UI";

export default function LeaderboardPage() {
  const { ready } = useMvp();
  if (!ready) return <LoadingState />;

  return (
    <>
      <PageHeader
        eyebrow="Community recognition"
        title="Verified rankings only."
        description="A public ranking must come from authenticated, server-validated Android progress. The website account is not connected to that feed, so no placeholder names, XP totals or ranks are shown."
      />
      <section className="mvp-panel">
        <div className="mvp-panel-title">
          <div><span>Android verified leaderboard</span><h3>Not connected to this website</h3></div>
          <Trophy size={24} />
        </div>
        <p className="mvp-muted">
          Rankings will appear here only after a secure read-only connection to the authoritative Android ledger is implemented. Website GPS route records do not contribute to ranking.
        </p>
      </section>
    </>
  );
}
