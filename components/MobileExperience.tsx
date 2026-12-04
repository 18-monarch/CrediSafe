"use client";

import {
  ArrowRight,
  Camera,
  Check,
  Database,
  Fuel,
  Gauge,
  LockKeyhole,
  MapPin,
  Route,
  ShieldCheck,
  Sparkles,
  Trophy,
} from "lucide-react";
import { motion } from "framer-motion";
import { useDemo } from "./DemoContext";
import { Reveal } from "./Reveal";

const xpRows = [
  ["Completion base", "+8 XP"],
  ["Safety bonus · capped", "Up to +22 XP"],
  ["Exposure factor", "0.75×–1.25×"],
  ["Telemetry quality factor", "0.70×–1.00×"],
  ["Illustrative total", "~25 XP · not credited"],
] as const;

const workingNow = [
  {
    icon: <Route size={20} />,
    title: "Live journey capture",
    body: "The Android app records GPS and phone motion sensors during an active journey. Browser GPS on this site is a route preview only.",
  },
  {
    icon: <Sparkles size={20} />,
    title: "Explainable XP",
    body: "Android estimates XP locally, then the server independently validates telemetry before confirming any account XP or rewards.",
  },
  {
    icon: <Camera size={20} />,
    title: "Reviewable evidence",
    body: "Plate matching and visible road observations stay confidence-led and human-reviewable.",
  },
  {
    icon: <LockKeyhole size={20} />,
    title: "User-owned data",
    body: "The website and Android app currently have separate account and trip databases. Account linking is a future integration.",
  },
] as const;

export function MobileExperience() {
  const demo = useDemo();

  return (
    <main className="mobile-experience">
      <section className="mobile-hero" aria-labelledby="mobile-hero-title">
        <div className="mobile-hero-media" aria-hidden="true">
          <video
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            poster="/video/credisafe-poster-mobile.webp"
          >
            <source src="/video/credisafe-drive-portrait.mp4" type="video/mp4" />
            <source src="/video/credisafe-drive-mobile.mp4" type="video/mp4" />
          </video>
          <div className="mobile-hero-grade" />
          <div className="mobile-hero-glow" />
        </div>

        <div className="mobile-hero-content">
          <Reveal>
            <div className="mobile-kicker"><i /> Safe mobility intelligence</div>
          </Reveal>
          <Reveal delay={0.04}>
            <h1 id="mobile-hero-title">Drive safe.<br /><span>Earn more.</span></h1>
          </Reveal>
          <Reveal delay={0.08}>
            <p>The Android app records GPS and motion evidence. Its server validates each journey before confirming safety results, XP or rewards. This website shows demonstrations and route previews only.</p>
          </Reveal>
          <Reveal delay={0.12} className="mobile-hero-actions">
            <a href="/app/trip" className="mobile-primary-action">Preview a browser route <ArrowRight size={17} /></a>
            <a href="#mobile-proof" className="mobile-text-link">See how it works <ArrowRight size={15} /></a>
          </Reveal>

          <Reveal delay={0.16} className="mobile-proof-strip">
            <div><strong>{demo.score > 0 ? demo.score : "—"}</strong><span>Synthetic demo score</span></div>
            <div><strong>~25</strong><span>XP estimate · not credited</span></div>
            <div><strong>0</strong><span>Web reward points</span></div>
          </Reveal>
        </div>
      </section>

      <section id="mobile-proof" className="mobile-section mobile-result-section">
        <Reveal>
          <div className="mobile-section-kicker"><Gauge size={16} /> One transparent result</div>
          <h2>Drivers should always know why they earned it.</h2>
          <p>The Android server makes the final decision from uploaded GPS, motion and journey evidence. This card is a synthetic example, not a verified driver result.</p>
        </Reveal>

        <Reveal delay={0.08} className="mobile-result-card">
          <div className="mobile-result-top">
            <div className="mobile-score-ring"><span><strong>97</strong><small>Safety</small></span></div>
            <div>
              <span className="mobile-live-label"><i /> Synthetic demo scenario</span>
              <h3>~25 XP estimate</h3>
              <p>Illustrative only · no account XP or rewards credited.</p>
            </div>
          </div>
          <div className="mobile-xp-lines">
            {xpRows.map(([label, value]) => (
              <div key={label}><span>{label}</span><strong>{value}</strong></div>
            ))}
          </div>
          <div className="mobile-result-summary">
            <span>Confirmed XP <b>0</b></span>
            <span>Verified reward points <b>0</b></span>
          </div>
        </Reveal>

        <Reveal delay={0.14} className="mobile-loop-card">
          <span>Android verified journey flow</span>
          <div className="mobile-loop-flow">
            {[
              ["01", "Record"],
              ["02", "Upload"],
              ["03", "Verify"],
              ["04", "Confirm"],
              ["05", "Progress"],
            ].map(([number, label], index) => (
              <div key={label}>
                <i>{number}</i><strong>{label}</strong>{index < 4 && <em>→</em>}
              </div>
            ))}
          </div>
        </Reveal>
      </section>

      <section className="mobile-section mobile-journey-section">
        <Reveal>
          <div className="mobile-section-kicker"><Route size={16} /> Journey intelligence</div>
          <h2>Every trip becomes useful signal.</h2>
          <p>CrediSafe collects only the data needed to understand an active journey and explain its outcome.</p>
        </Reveal>

        <div className="mobile-feature-stack">
          <Reveal delay={0.04}>
            <article><span><MapPin size={19} /></span><div><h3>Trip-aware location</h3><p>Location is used only while the driver actively records a journey.</p></div><Check size={17} /></article>
          </Reveal>
          <Reveal delay={0.08}>
            <article><span><Gauge size={19} /></span><div><h3>Quality-controlled GPS</h3><p>Inaccurate points and impossible movement are removed before scoring.</p></div><Check size={17} /></article>
          </Reveal>
          <Reveal delay={0.12}>
            <article><span><ShieldCheck size={19} /></span><div><h3>Visible reasoning</h3><p>Safety events, confidence and XP effects stay understandable.</p></div><Check size={17} /></article>
          </Reveal>
        </div>
      </section>

      <section className="mobile-section mobile-reward-section">
        <Reveal>
          <div className="mobile-section-kicker gold"><Fuel size={16} /> Useful value</div>
          <h2>Progress should lead somewhere meaningful.</h2>
          <p>Only server-validated Android journeys can earn confirmed XP and reward points. The website catalogue is illustrative, web redemption is disabled, and web/Android accounts are not linked yet.</p>
        </Reveal>

        <Reveal delay={0.08} className="mobile-reward-card">
          <div className="mobile-reward-head">
            <span><Fuel size={20} /></span>
            <div><small>Partner catalogue preview</small><strong>₹200 Fuel Voucher</strong></div>
            <b>Demo</b>
          </div>
          <div className="mobile-reward-track"><motion.span initial={{ width: 0 }} whileInView={{ width: `${demo.rewardProgress}%` }} viewport={{ once: true }} transition={{ duration: 1.1 }} /></div>
          <div className="mobile-reward-meta"><span>Verified Android points only</span><strong>Web redemption unavailable</strong></div>
        </Reveal>

        <Reveal delay={0.12} className="mobile-reward-types">
          <span>FASTag cashback</span><span>Insurance benefits</span><span>EV charging</span>
        </Reveal>
      </section>

      <section className="mobile-section mobile-pilot-section">
        <Reveal>
          <div className="mobile-section-kicker"><Database size={16} /> Built for a measurable pilot</div>
          <h2>A real product loop—not just a concept screen.</h2>
          <p>The current architecture is designed to test whether drivers understand, trust and return to a safety-reward experience.</p>
        </Reveal>

        <div className="mobile-working-grid">
          {workingNow.map((item, index) => (
            <Reveal delay={0.04 + index * 0.04} key={item.title}>
              <article><span>{item.icon}</span><h3>{item.title}</h3><p>{item.body}</p></article>
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.2} className="mobile-trust-note">
          <ShieldCheck size={20} />
          <div><strong>Credibility before automation</strong><p>Video observations never silently change scores or rewards. Low-confidence evidence stays reviewable.</p></div>
        </Reveal>
      </section>

      <section className="mobile-section mobile-rank-section">
        <Reveal>
          <div className="mobile-section-kicker"><Trophy size={16} /> Positive recognition</div>
          <h2>Verified recognition, not invented rankings.</h2>
          <p>Leaderboard positions will appear only when the website is connected to the Android verified XP ledger. Synthetic journeys never create a rank.</p>
        </Reveal>
        <Reveal delay={0.08} className="mobile-rank-card">
          <div className="you"><span>—</span><b>Android leaderboard not connected</b><small>Verified rankings only</small></div>
        </Reveal>
      </section>

      <section className="mobile-section mobile-final-section">
        <Reveal>
          <span className="mobile-final-mark"><ShieldCheck size={26} /></span>
          <h2>Verified journeys. Clear decisions.</h2>
          <p>Use Android to record a real journey. The server validates the evidence before confirming a score, XP or reward.</p>
          <a href="/app/dashboard" className="mobile-primary-action">Open CrediSafe <ArrowRight size={17} /></a>
        </Reveal>
      </section>

      <footer className="mobile-footer">
        <strong>CrediSafe</strong>
        <span>Drive safe. Earn more.</span>
      </footer>
    </main>
  );
}
