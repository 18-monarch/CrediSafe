"use client";

import { Award, ShieldCheck } from "lucide-react";
import { useMvp } from "@/components/mvp/MvpProvider";
import { LoadingState, PageHeader } from "@/components/mvp/UI";

export default function RewardsPage() {
  const { ready } = useMvp();
  if (!ready) return <LoadingState />;

  return (
    <>
      <PageHeader
        eyebrow="Verified rewards"
        title="Rewards follow verified journeys."
        description="CrediSafe confirms reward points only through the Android server-authoritative ledger. Website accounts are not linked to that ledger, so this page does not show sample balances, placeholder vouchers or demo claims."
      />
      <section className="mvp-panel">
        <div className="mvp-panel-title">
          <div><span>Account separation</span><h3>Android reward ledger not connected to the website</h3></div>
          <Award size={24} />
        </div>
        <p className="mvp-muted">
          Use the Android app to see server-confirmed reward points. Partner voucher redemption is not offered through this website. We will show real offers here only after a verified partner catalogue and account link exist.
        </p>
        <div className="mvp-warning-note">
          <ShieldCheck size={18} />
          <span>No fictional partner names, voucher values, balances or claim codes are displayed.</span>
        </div>
      </section>
    </>
  );
}
