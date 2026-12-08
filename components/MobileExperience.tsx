"use client";

import {
  ArrowRight,
  Check,
  Database,
  Download,
  Fuel,
  Gauge,
  LockKeyhole,
  MapPin,
  Route,
  ShieldCheck,
  Trophy,
} from "lucide-react";
import { Reveal } from "./Reveal";
import { androidRelease } from "@/lib/androidRelease";

const workingNow = [
  {
    icon: <Route size={20} />,
    title: "Native journey capture",
    body: "The Android app records GPS and phone motion sensors during an active journey.",
  },
  {
    icon: <ShieldCheck size={20} />,
    title: "Server-side validation",
    body: "The backend evaluates uploaded journey evidence before confirming driving progress.",
  },
  {
    icon: <MapPin size={20} />,
    title: "Browser GPS route preview",
    body: "The website measures a route only while the page is active; its summary stays in the current session and is not verified or saved.",
  },
  {
    icon: <LockKeyhole size={20} />,
    title: "Explicit account connection",
    body: "After signing in, connect the website account to the Android account that owns your verified journeys. Email matching alone never links accounts.",
  },
] as const;

export function MobileExperience() {
  return (
    <main className="mobile-experience">
      <section className="mobile-hero" aria-labelledby="mobile-hero-title">
        <div className="mobile-hero-media" aria-hidden="true">
          <video autoPlay muted loop playsInline preload="metadata" poster="/video/credisafe-poster-mobile.webp">
            <source src="/video/credisafe-drive-portrait.mp4" type="video/mp4" />
            <source src="/video/credisafe-drive-mobile.mp4" type="video/mp4" />
          </video>
          <div className="mobile-hero-grade" />
          <div className="mobile-hero-glow" />
        </div>

        <div className="mobile-hero-content">
          <Reveal><div className="mobile-kicker"><i /> Safe mobility intelligence</div></Reveal>
          <Reveal delay={0.04}><h1 id="mobile-hero-title">Drive safe.<br /><span>Earn with evidence.</span></h1></Reveal>
          <Reveal delay={0.08}>
            <p>The Android app records real journeys with GPS and motion evidence. The server validates that evidence before confirming driving results or progress.</p>
          </Reveal>
          <Reveal delay={0.12} className="mobile-hero-actions">
            <a href="/app/dashboard" className="mobile-primary-action">Open CrediSafe <ArrowRight size={17} /></a>
          <a href="/download/android" className="mobile-download-link" aria-label={`Download CrediSafe Android ${androidRelease.displayName}`}><Download size={16} /> Download Android {androidRelease.displayName} <ArrowRight size={15} /></a>
            <a href="#mobile-proof" className="mobile-text-link">See how it works <ArrowRight size={15} /></a>
          </Reveal>
          <Reveal delay={0.16} className="mobile-proof-strip">
            <div><strong>Android</strong><span>Native telematics</span></div>
            <div><strong>Server</strong><span>Evidence validation</span></div>
            <div><strong>Website</strong><span>Account companion</span></div>
          </Reveal>
        </div>
      </section>

      <section id="mobile-proof" className="mobile-section mobile-result-section">
        <Reveal>
          <div className="mobile-section-kicker"><Gauge size={16} /> Verified progress</div>
          <h2>Progress is based on evidence, not examples.</h2>
          <p>Only the Android server can confirm safety results, XP and reward points after validating a real journey. This website does not generate sample scores or XP estimates.</p>
        </Reveal>
        <Reveal delay={0.1} className="mobile-loop-card">
          <span>Authoritative Android journey flow</span>
          <div className="mobile-loop-flow">
            {[
              ["01", "Record"],
              ["02", "Upload"],
              ["03", "Validate"],
              ["04", "Confirm"],
              ["05", "Sync"],
            ].map(([number, label], index) => (
              <div key={label}><i>{number}</i><strong>{label}</strong>{index < 4 && <em>→</em>}</div>
            ))}
          </div>
        </Reveal>
      </section>

      <section className="mobile-section mobile-journey-section">
        <Reveal>
          <div className="mobile-section-kicker"><Route size={16} /> Journey intelligence</div>
          <h2>Real driving. Useful evidence.</h2>
          <p>CrediSafe uses data captured during an active Android journey to build an explainable, reviewable driving record.</p>
        </Reveal>
        <div className="mobile-feature-stack">
          <Reveal delay={0.04}><article><span><MapPin size={19} /></span><div><h3>Trip-aware location</h3><p>Location is recorded while the driver actively records a journey.</p></div><Check size={17} /></article></Reveal>
          <Reveal delay={0.08}><article><span><Gauge size={19} /></span><div><h3>Motion and GPS evidence</h3><p>Android captures GPS and phone sensors for server-side review.</p></div><Check size={17} /></article></Reveal>
          <Reveal delay={0.12}><article><span><ShieldCheck size={19} /></span><div><h3>Explainable decisions</h3><p>Confirmed results follow server validation, not browser-generated estimates.</p></div><Check size={17} /></article></Reveal>
        </div>
      </section>

      <section className="mobile-section mobile-reward-section">
        <Reveal>
          <div className="mobile-section-kicker gold"><Fuel size={16} /> Useful value</div>
          <h2>Rewards must be earned and verifiable.</h2>
          <p>Confirmed Android journeys may earn points in the server ledger. After connecting accounts, the website can display the verified balance. Fuel cashback, FASTag and partner redemption still require contracted provider integrations.</p>
        </Reveal>
        <Reveal delay={0.08} className="mobile-reward-card">
          <div className="mobile-reward-head">
            <span><Fuel size={20} /></span>
            <div><small>Reward availability</small><strong>Android verified ledger</strong></div>
            <b>Link required</b>
          </div>
          <div className="mobile-reward-meta"><span>No sample voucher catalogue</span><strong>No web redemption</strong></div>
        </Reveal>
      </section>

      <section className="mobile-section mobile-pilot-section">
        <Reveal>
          <div className="mobile-section-kicker"><Database size={16} /> Product capabilities</div>
          <h2>Built around real records.</h2>
          <p>The website retains its own Supabase sign-in and profile. Users can explicitly connect an existing Android account from Account connection; Android remains the source of truth for validated journeys, XP and rewards. Browser GPS is session-only.</p>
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
          <div><strong>Credibility before automation</strong><p>Browser GPS measurements do not change driving scores or rewards. Confirmed driving progress requires the Android app’s persisted GPS and motion evidence to pass server validation.</p></div>
        </Reveal>
      </section>

      <section className="mobile-section mobile-rank-section">
        <Reveal>
          <div className="mobile-section-kicker"><Trophy size={16} /> Positive recognition</div>
          <h2>Only real verified rankings.</h2>
          <p>The website is not connected to the Android verified XP ledger. No sample driver names, balances or rankings are displayed.</p>
        </Reveal>
        <Reveal delay={0.08} className="mobile-rank-card">
          <div className="you"><span>—</span><b>Verified ranking feed not connected</b><small>No placeholder rankings are shown.</small></div>
        </Reveal>
      </section>

      <section className="mobile-section mobile-final-section">
        <Reveal>
          <span className="mobile-final-mark"><ShieldCheck size={26} /></span>
          <h2>Verified journeys. Clear decisions.</h2>
          <p>Record a real journey in Android. The server validates the evidence before confirming driving progress.</p>
          <a href="/app/dashboard" className="mobile-primary-action">Open CrediSafe <ArrowRight size={17} /></a>
          <a href="/download/android" className="mobile-download-link" aria-label={`Download CrediSafe Android ${androidRelease.displayName}`}><Download size={16} /> Download Android {androidRelease.displayName} <ArrowRight size={15} /></a>
        </Reveal>
      </section>

      <footer className="mobile-footer">
        <strong>CrediSafe</strong>
        <span>Drive safe. Earn with evidence.</span>
      </footer>
    </main>
  );
}
