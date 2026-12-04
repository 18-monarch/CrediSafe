"use client";

import { Award, CheckCircle2, Fuel, LockKeyhole, TicketCheck, Zap } from "lucide-react";
import { formatDate } from "@/components/mvp/Formatters";
import { useMvp } from "@/components/mvp/MvpProvider";
import { LoadingState, PageHeader } from "@/components/mvp/UI";

export default function RewardsPage() {
  const { snapshot, ready } = useMvp();
  if (!ready) return <LoadingState />;

  return (
    <>
      <PageHeader eyebrow="Rewards" title="Rewards, with verification first." description="This web catalogue is a presentation preview. Redemption is paused until the website is connected to the Android server-authoritative reward ledger." />

      <section className="mvp-reward-balance">
        <div><span>Legacy web points (not redeemable)</span><strong>{snapshot.profile.rewardPoints.toLocaleString("en-IN")}</strong><small>Web and Android reward accounts are not yet unified. This balance is not proof of Android-verified rewards.</small></div>
        <Award size={46} />
      </section>

      <section className="mvp-reward-grid">
        {snapshot.rewards.map((reward) => {
          const progress = Math.min(100, Math.round((snapshot.profile.rewardPoints / reward.pointsCost) * 100));
          return (
            <article className="mvp-reward-card" key={reward.id}>
              <div className="mvp-reward-icon">{reward.rewardType === "fuel" ? <Fuel /> : reward.rewardType === "fastag" ? <TicketCheck /> : <Zap />}</div>
              <span className="mvp-simulated-label">Simulated reward</span>
              <h3>{reward.title}</h3>
              <p>{reward.description}</p>
              <div className="mvp-reward-cost"><strong>{reward.pointsCost.toLocaleString("en-IN")}</strong><span>points</span></div>
              <div className="mvp-progress"><i style={{ width: `${progress}%` }} /></div>
              <small>Catalogue preview only · redemption is not connected to verified Android points</small>
              <button className="mvp-button secondary" disabled>
                <LockKeyhole size={17} /> Redemption unavailable
              </button>
            </article>
          );
        })}
      </section>

      <section className="mvp-panel mvp-claims-panel">
        <div className="mvp-section-heading"><div><span>Legacy web history</span><h2>Demo claims · not redeemable</h2></div></div>
        {snapshot.claims.length === 0 ? <p className="mvp-muted">No rewards claimed yet.</p> : (
          <div className="mvp-claim-list">
            {snapshot.claims.map((claim) => (
              <div key={claim.id}><CheckCircle2 size={19} /><div><strong>{claim.rewardTitle}</strong><span>{formatDate(claim.createdAt)} · {claim.pointsSpent.toLocaleString("en-IN")} legacy web points</span></div><code>Sample · {claim.voucherCode}</code></div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
