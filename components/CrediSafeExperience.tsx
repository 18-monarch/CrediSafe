"use client";

import { motion } from "framer-motion";
import { SmoothScrollProvider } from "./SmoothScrollProvider";
import { DemoProvider, useDemo } from "./DemoContext";
import { Header, Brand } from "./Header";
import { Reveal } from "./Reveal";
import {
  ArrowIcon,
  CameraIcon,
  FuelIcon,
  GaugeIcon,
  PinIcon,
  RouteIcon,
  ShieldIcon,
  SparkIcon,
  TrophyIcon,
} from "./Icons";
import { DemoRunner } from "./DemoRunner";
import { VideoExperience } from "./VideoExperience";
import { MobileExperience } from "./MobileExperience";

function Content() {
  const demo = useDemo();

  return (
    <>
      <Header />
      <VideoExperience />
      <div className="noise" />
      <MobileExperience />

      <main className="story-main desktop-story">
        <section id="hero" className="story-section hero-section">
          <div className="section-shell story-grid">
            <div className="story-copy hero-copy">
              <Reveal><div className="eyebrow"><i /> Safe mobility intelligence</div></Reveal>
              <Reveal delay={0.05}><h1>Drive safe.<br /><span>Earn more.</span></h1></Reveal>
              <Reveal delay={0.1}>
                <p>CrediSafe’s Android app records GPS and motion evidence during a journey. The server validates that evidence before confirming a safety result, XP or rewards. This website demonstrates the experience; its simulations and browser GPS are previews only.</p>
              </Reveal>
              <Reveal delay={0.14} className="hero-actions">
                <a href="#demo" className="primary-button">Experience the product <ArrowIcon /></a>
                <a href="#journey" className="secondary-button">Explore the journey</a>
              </Reveal>
              <Reveal delay={0.18} className="hero-stats">
                <div><strong>{demo.score > 0 ? `${demo.score}/100` : "—"}</strong><span>Synthetic demo score</span></div>
                <div><strong>Android</strong><span>Verified journey app</span></div>
                <div><strong>0</strong><span>Web rewards credited</span></div>
              </Reveal>
            </div>
          </div>
          <a className="scroll-cue" href="#journey"><span>Scroll to drive</span><i /></a>
        </section>

        <section id="journey" className="story-section">
          <div className="section-shell story-grid">
            <div className="story-copy">
              <Reveal><div className="section-kicker"><RouteIcon /> Journey intelligence</div></Reveal>
              <Reveal delay={0.05}><h2>Every trip becomes useful signal.</h2></Reveal>
              <Reveal delay={0.1}><p>Distance, duration and speed are transformed into a clear safety result—without turning the experience into surveillance.</p></Reveal>
              <Reveal delay={0.14} className="feature-lines">
                <span><i /> Android GPS + motion-sensor recording</span>
                <span><i /> Server-side evidence validation</span>
                <span><i /> Browser GPS route preview only</span>
              </Reveal>
            </div>
          </div>
        </section>

        <section id="progression" className="story-section">
          <div className="section-shell story-grid">
            <div className="story-copy">
              <Reveal><div className="section-kicker"><SparkIcon /> Positive progression</div></Reveal>
              <Reveal delay={0.05}><h2>Safe driving should feel valuable.</h2></Reveal>
              <Reveal delay={0.1}><p>Android shows a local estimate first. Confirmed XP and numeric levels update only after the server validates the uploaded journey evidence.</p></Reveal>
              <Reveal delay={0.14} className="compact-cards">
                <article><strong>~25 XP</strong><span>Illustrative estimate · not credited</span></article>
                <article><strong>97</strong><span>Synthetic demo score</span></article>
                <article><strong>Level 1</strong><span>Empty example account</span></article>
              </Reveal>
              <Reveal delay={0.18} className="level-line">
                <div><span>Example account · Level 1</span><b>{demo.totalXp.toLocaleString("en-IN")} / 100 XP to Level 2</b></div>
                <div className="progress-track"><motion.div className="progress-fill" animate={{ width: `${Math.min(100, demo.totalXp)}%` }} /></div>
                <small>Website demonstrations never add to this balance.</small>
              </Reveal>
            </div>
          </div>
        </section>

        <section id="rewards" className="story-section">
          <div className="section-shell story-grid">
            <div className="story-copy">
              <Reveal><div className="section-kicker gold"><FuelIcon /> Real-world value</div></Reveal>
              <Reveal delay={0.05}><h2>Progress turns into something useful.</h2></Reveal>
              <Reveal delay={0.1}><p>Confirmed Android journeys may earn reward points under the server-validated ruleset. The web catalogue is illustrative only; web balances and voucher redemption are not connected to the Android reward ledger.</p></Reveal>
              <Reveal delay={0.14} className="reward-card-main">
                <div><small>Partner catalogue preview</small><strong>₹200 Fuel Voucher</strong><span>Android reward ledger not connected to web</span></div>
                <b>Preview</b>
              </Reveal>
              <Reveal delay={0.18} className="reward-pills"><span>Illustrative catalogue</span><span>Redemption disabled</span><span>Verified Android points only</span></Reveal>
            </div>
          </div>
        </section>

        <section id="leaderboard" className="story-section">
          <div className="section-shell story-grid">
            <div className="story-copy">
              <Reveal><div className="section-kicker"><TrophyIcon /> Friendly recognition</div></Reveal>
              <Reveal delay={0.05}><h2>Improvement deserves recognition.</h2></Reveal>
              <Reveal delay={0.1}><p>The leaderboard celebrates consistency and safer habits without turning responsible driving into aggressive competition.</p></Reveal>
              <Reveal delay={0.14} className="leader-list">
                <div className="you"><span>—</span><b>Verified rankings not connected</b><small>Only server-validated Android XP can appear here.</small></div>
              </Reveal>
            </div>
          </div>
        </section>

        <section id="integrations" className="story-section">
          <div className="section-shell story-grid">
            <div className="story-copy wide-copy">
              <Reveal><div className="section-kicker"><ShieldIcon /> Real-world layer</div></Reveal>
              <Reveal delay={0.05}><h2>Connected intelligence for every journey.</h2></Reveal>
              <Reveal delay={0.1}><p>GPS, video intelligence and transparent scoring work together while specialised integrations remain clearly separated.</p></Reveal>
              <div className="integration-cards">
                <Reveal delay={0.12}><article><PinIcon /><span className="status simulated">Preview only</span><h3>Browser GPS routes</h3><p>Route metrics only; no verified driving score or XP.</p></article></Reveal>
                <Reveal delay={0.16}><article><GaugeIcon /><span className="status simulated">Simulated</span><h3>Vehicle & FASTag</h3><p>Prepared for future official APIs and partner access.</p></article></Reveal>
                <Reveal delay={0.2}><article><CameraIcon /><span className="status simulated">Review evidence</span><h3>Video observations</h3><p>Low-confidence findings stay reviewable and never silently change XP or rewards.</p></article></Reveal>
              </div>
            </div>
          </div>
        </section>

        <section id="pilot" className="story-section pilot-section">
          <div className="section-shell story-grid">
            <div className="story-copy wide-copy">
              <Reveal><div className="section-kicker"><ShieldIcon /> Pilot-ready product loop</div></Reveal>
              <Reveal delay={0.05}><h2>Built to test behaviour—not just present an idea.</h2></Reveal>
              <Reveal delay={0.1}><p>CrediSafe has a native Android telemetry app, server-side evidence checks and a website companion for demonstrations and previews. Shared numeric XP rules are being aligned; identity and reward ledgers are still separate.</p></Reveal>
              <div className="pilot-proof-grid">
                <Reveal delay={0.12}><article><span>01</span><h3>Native Android telemetry</h3><p>GPS, motion sensors and mobility context are captured during active journeys.</p></article></Reveal>
                <Reveal delay={0.16}><article><span>02</span><h3>Server-validated rewards</h3><p>Confirmed XP and points require uploaded evidence and an authoritative backend decision.</p></article></Reveal>
                <Reveal delay={0.2}><article><span>03</span><h3>Web demonstrations</h3><p>Simulations and browser GPS previews explain the product but never mint rewards.</p></article></Reveal>
                <Reveal delay={0.24}><article><span>04</span><h3>Separated account systems</h3><p>Website Supabase accounts and Android/Neon accounts are not yet linked.</p></article></Reveal>
              </div>
              <Reveal delay={0.28} className="pilot-trust-line"><i /> Video evidence never silently changes a driver score or reward.</Reveal>
            </div>
          </div>
        </section>

        <section id="demo" className="story-section demo-section">
          <div className="section-shell demo-layout">
            <div className="story-copy">
              <Reveal><div className="section-kicker"><SparkIcon /> Interactive simulation</div></Reveal>
              <Reveal delay={0.05}><h2>Explore one illustrative journey.</h2></Reveal>
              <Reveal delay={0.1}><p>Run a synthetic scenario and inspect the shared Android XP_RULESET_V1 estimate. The animation demonstrates the product flow only; it does not validate a drive or change account progress.</p></Reveal>
            </div>
            <Reveal delay={0.12}><DemoRunner /></Reveal>
          </div>
        </section>

        <section id="final" className="story-section final-section">
          <div className="section-shell final-copy">
            <Reveal><div className="section-kicker">CrediSafe</div></Reveal>
            <Reveal delay={0.05}><h2>Turn every safe journey into progress.</h2></Reveal>
            <Reveal delay={0.1}><p>The cinematic experience connects directly to GPS trips, video intelligence, scoring, XP, rewards and leaderboard progress.</p></Reveal>
            <Reveal delay={0.14} className="hero-actions centered">
              <a href="/app/dashboard" className="primary-button">Open CrediSafe</a>
              <a href="#hero" className="secondary-button">Back to top</a>
            </Reveal>
          </div>
        </section>
      </main>

      <footer className="site-footer desktop-footer">
        <Brand />
        <p>Official integrations require permissions and verified partnerships.</p>
        <span>Drive safe. Earn more.</span>
      </footer>
    </>
  );
}

export function CrediSafeExperience() {
  return (
    <SmoothScrollProvider>
      <DemoProvider><Content /></DemoProvider>
    </SmoothScrollProvider>
  );
}
