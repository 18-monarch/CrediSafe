"use client";

import { Trophy } from "lucide-react";
import { useMvp } from "@/components/mvp/MvpProvider";
import { LoadingState, PageHeader } from "@/components/mvp/UI";

export default function LeaderboardPage() {
  const { snapshot, ready } = useMvp();
  if (!ready) return <LoadingState />;
  const current = snapshot.leaderboard.find((entry) => entry.isCurrentUser);

  return (
    <>
      <PageHeader eyebrow="Friendly recognition" title="A leaderboard built around consistency." description="CrediSafe celebrates safer habits and steady improvement—not aggressive driving or speed." />

      <div className="mvp-rank-summary">
        <div><span>Android verified ranking</span><strong>{current ? `#${current.rank}` : "Not connected"}</strong><small>{snapshot.profile.city} driver community</small></div>
        <Trophy size={48} />
      </div>

      <section className="mvp-panel mvp-leaderboard-panel">
        <div className="mvp-section-heading"><div><span>Verified community rankings</span><h2>Android rewards feed</h2></div></div>
        {snapshot.leaderboard.length === 0 ? (
          <p className="mvp-muted">The web account is not linked to the Android verified XP ledger yet. We will show rankings here only when the server can supply authenticated, validated driver totals. Website simulations and browser GPS previews never create leaderboard points.</p>
        ) : (
          <div className="mvp-leaderboard-list">
            {snapshot.leaderboard.map((entry) => (
              <div className={entry.isCurrentUser ? "current" : ""} key={entry.id}>
                <span className="mvp-rank-number">#{entry.rank}</span>
                <span className="mvp-driver-cell"><i>{entry.name.slice(0, 1)}</i><b>{entry.isCurrentUser ? "You" : entry.name}</b><small>{entry.city}</small></span>
                <span className="mvp-level-badge">{entry.level}</span>
                <strong>{entry.totalXp.toLocaleString("en-IN")} XP</strong>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
