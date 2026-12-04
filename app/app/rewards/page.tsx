"use client";

import Link from "next/link";
import { Award, ShieldCheck } from "lucide-react";
import { useMvp } from "@/components/mvp/MvpProvider";
import { LoadingState, MetricCard, PageHeader } from "@/components/mvp/UI";

export default function RewardsPage() {
  const { snapshot, ready } = useMvp();
  if (!ready) return <LoadingState />;
  const unified = snapshot.backendMode === "credisafe";
  const points = snapshot.verifiedProgress?.rewardPoints ?? 0;

  return (
    <>
      <PageHeader
        eyebrow="Verified rewards"
        title="Rewards follow verified journeys."
        description={unified
          ? "Your reward-point balance is read from the Android server-authoritative ledger. This website cannot create points or issue redemptions."
          : "CrediSafe confirms reward points only through the Android server ledger. Link your Android account to see the genuine balance here."}
        action={!unified ? <Link className="mvp-button primary" href="/app/link">Connect Android</Link> : undefined}
      />
      {unified && (
        <section className="mvp-metrics-grid">
          <MetricCard label="Confirmed reward points" value={points.toLocaleString()} detail="Authoritative Android reward ledger" icon={<Award size={22} />} tone="blue" />
          <MetricCard label="Verified lifetime XP" value={(snapshot.verifiedProgress?.totalXp ?? 0).toLocaleString()} detail="Separate from spendable reward points" icon={<ShieldCheck size={22} />} />
        </section>
      )}
      <section className="mvp-panel">
        <div className="mvp-panel-title">
          <div><span>{unified ? "Partner redemption" : "Account connection"}</span><h3>{unified ? "No partner offers are active yet" : "Connect Android to sync verified rewards"}</h3></div>
          <Award size={24} />
        </div>
        <p className="mvp-muted">
          {unified
            ? "Your confirmed points are real account data. Fuel, toll/FASTag, insurance and other offers will appear only after CrediSafe has an active partner agreement and a verified redemption integration. No placeholder vouchers or fictional redemption values are shown."
            : "Use the Android app to see server-confirmed reward points until your account is linked. This website does not show sample balances, placeholder vouchers or demo claims."}
        </p>
        <div className="mvp-warning-note">
          <ShieldCheck size={18} />
          <span>Website browser GPS does not award XP or points. Only server-validated Android journeys update this balance.</span>
        </div>
      </section>
    </>
  );
}
