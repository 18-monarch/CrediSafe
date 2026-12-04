"use client";

import { SmoothScrollProvider } from "./SmoothScrollProvider";
import { Header, Brand } from "./Header";
import { Reveal } from "./Reveal";
import {
  ArrowIcon,
  FuelIcon,
  GaugeIcon,
  PinIcon,
  RouteIcon,
  ShieldIcon,
  SparkIcon,
  TrophyIcon,
} from "./Icons";
import { VideoExperience } from "./VideoExperience";
import { MobileExperience } from "./MobileExperience";

function Content() {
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
              <Reveal delay={0.05}><h1>Drive safe.<br /><span>Earn with evidence.</span></h1></Reveal>
              <Reveal delay={0.1}>
                <p>CrediSafe’s Android app records GPS, motion and mobility evidence during a real journey. Its backend checks persisted telemetry before confirming driving results, XP or rewards. After signing in, you can explicitly connect your website account to an existing Android account from Account connection. The website then reads verified progress from the Android API; browser GPS remains session-only.</p>
              </Reveal>
              <Reveal delay={0.14} className="hero-actions">
                <a href="#journey" className="primary-button">Explore the product <ArrowIcon /></a>
                <a href="#integrations" className="secondary-button">See what is connected</a>
              </Reveal>
              <Reveal delay={0.18} className="hero-stats">
                <div><strong>Android</strong><span>Native journey capture</span></div>
                <div><strong>API</strong><span>Evidence validation</span></div>
                <div><strong>Website</strong><span>Account companion</span></div>
              </Reveal>
            </div>
          </div>
          <a className="scroll-cue" href="#journey"><span>Explore CrediSafe</span><i /></a>
        </section>

        <section id="journey" className="story-section">
          <div className="section-shell story-grid">
            <div className="story-copy">
              <Reveal><div className="section-kicker"><RouteIcon /> Journey intelligence</div></Reveal>
              <Reveal delay={0.05}><h2>Every real journey creates useful evidence.</h2></Reveal>
              <Reveal delay={0.1}><p>The Android app records GPS and phone-motion signals during an active journey. The server evaluates uploaded evidence before accepting a trip result.</p></Reveal>
              <Reveal delay={0.14} className="feature-lines">
                <span><i /> Native Android GPS and motion sensors</span>
                <span><i /> Server-side telemetry validation</span>
                <span><i /> Interrupted or rejected journeys earn nothing</span>
              </Reveal>
            </div>
          </div>
        </section>

        <section id="progression" className="story-section">
          <div className="section-shell story-grid">
            <div className="story-copy">
              <Reveal><div className="section-kicker"><SparkIcon /> Verified progression</div></Reveal>
              <Reveal delay={0.05}><h2>Progress is confirmed—not simulated.</h2></Reveal>
              <Reveal delay={0.1}><p>Android can show a provisional local estimate while a journey is being processed. Only the server’s final validation decision changes confirmed lifetime XP, levels, streaks or reward points.</p></Reveal>
              <Reveal delay={0.14} className="compact-cards">
                <article><strong>Record</strong><span>Capture journey evidence on Android</span></article>
                <article><strong>Validate</strong><span>Server checks persisted telemetry</span></article>
                <article><strong>Confirm</strong><span>Accepted results update the ledger</span></article>
              </Reveal>
              <Reveal delay={0.18} className="level-line">
                <div><span>Source of truth</span><b>Android server ledger</b></div>
                <small>The website does not calculate or display XP estimates or account progression.</small>
              </Reveal>
            </div>
          </div>
        </section>

        <section id="rewards" className="story-section">
          <div className="section-shell story-grid">
            <div className="story-copy">
              <Reveal><div className="section-kicker gold"><FuelIcon /> Verified value</div></Reveal>
              <Reveal delay={0.05}><h2>Rewards begin with a verified journey.</h2></Reveal>
              <Reveal delay={0.1}><p>Only server-confirmed Android journeys can create reward points. Once accounts are connected, the website can display the authoritative Android balance. Partner redemption, fuel cashback and FASTag offers still require real provider integrations and agreements.</p></Reveal>
              <Reveal delay={0.14} className="reward-card-main">
                <div><small>Reward source</small><strong>Android verified ledger</strong><span>Connect your account to view verified progress</span></div>
                <b>Link required</b>
              </Reveal>
              <Reveal delay={0.18} className="reward-pills"><span>Verified points only</span><span>No web vouchers</span><span>Partner link pending</span></Reveal>
            </div>
          </div>
        </section>

        <section id="leaderboard" className="story-section">
          <div className="section-shell story-grid">
            <div className="story-copy">
              <Reveal><div className="section-kicker"><TrophyIcon /> Fair recognition</div></Reveal>
              <Reveal delay={0.05}><h2>Only verified progress belongs on a leaderboard.</h2></Reveal>
              <Reveal delay={0.1}><p>The website is not connected to the Android verified XP feed. It shows no placeholder driver names, XP totals or ranks.</p></Reveal>
              <Reveal delay={0.14} className="leader-list">
                <div className="you"><span>—</span><b>Verified rankings not connected</b><small>No synthetic entries are displayed.</small></div>
              </Reveal>
            </div>
          </div>
        </section>

        <section id="integrations" className="story-section">
          <div className="section-shell story-grid">
            <div className="story-copy wide-copy">
              <Reveal><div className="section-kicker"><ShieldIcon /> Real-world capabilities</div></Reveal>
              <Reveal delay={0.05}><h2>Clear boundaries between live systems and future integrations.</h2></Reveal>
              <Reveal delay={0.1}><p>CrediSafe keeps the current evidence capabilities separate from services that still require official providers or partner access.</p></Reveal>
              <div className="integration-cards">
                <Reveal delay={0.12}><article><PinIcon /><span className="status simulated">Android</span><h3>GPS and motion capture</h3><p>Native journey capture is handled by the Android app.</p></article></Reveal>
                <Reveal delay={0.16}><article><GaugeIcon /><span className="status simulated">Not connected</span><h3>Vehicle and FASTag data</h3><p>No official vehicle registry or FASTag partner API is connected.</p></article></Reveal>
                <Reveal delay={0.2}><article><RouteIcon /><span className="status">Session only</span><h3>Browser GPS preview</h3><p>The website can measure an actual route while the page is active. The summary is not saved, safety-scored or rewarded.</p></article></Reveal>
              </div>
            </div>
          </div>
        </section>

        <section id="pilot" className="story-section pilot-section">
          <div className="section-shell story-grid">
            <div className="story-copy wide-copy">
              <Reveal><div className="section-kicker"><ShieldIcon /> Product boundaries</div></Reveal>
              <Reveal delay={0.05}><h2>Trust comes before automation.</h2></Reveal>
              <Reveal delay={0.1}><p>CrediSafe keeps website account data, session-only browser route measurements and Android-verified driving progress clearly separated.</p></Reveal>
              <div className="pilot-proof-grid">
                <Reveal delay={0.12}><article><span>01</span><h3>Android telematics</h3><p>GPS, motion sensors and interrupted-journey handling.</p></article></Reveal>
                <Reveal delay={0.16}><article><span>02</span><h3>Server decisions</h3><p>Confirmed XP and rewards require validated journey evidence.</p></article></Reveal>
                <Reveal delay={0.2}><article><span>03</span><h3>Account connection</h3><p>Explicitly link the website profile to the Android account that owns verified journeys and progress.</p></article></Reveal>
                <Reveal delay={0.24}><article><span>04</span><h3>Browser GPS preview</h3><p>Foreground route measurements are session-only and do not create verified trip records.</p></article></Reveal>
              </div>
              <Reveal delay={0.28} className="pilot-trust-line"><i /> No synthetic scores, accounts, vouchers or rankings.</Reveal>
            </div>
          </div>
        </section>

        <section id="final" className="story-section final-section">
          <div className="section-shell final-copy">
            <Reveal><div className="section-kicker">CrediSafe</div></Reveal>
            <Reveal delay={0.05}><h2>Real journeys. Evidence-led progress.</h2></Reveal>
            <Reveal delay={0.1}><p>Use Android to record journeys and receive server-confirmed progress. Sign in to the website to manage your profile and vehicles, then connect your Android account to view verified trips and progress. Browser GPS remains a session-only route preview.</p></Reveal>
            <Reveal delay={0.14} className="hero-actions centered">
              <a href="/app/dashboard" className="primary-button">Open CrediSafe</a>
              <a href="#hero" className="secondary-button">Back to top</a>
            </Reveal>
          </div>
        </section>
      </main>

      <footer className="site-footer desktop-footer">
        <Brand />
        <p>Official integrations require verified providers and partner access.</p>
        <span>Drive safe. Earn with evidence.</span>
      </footer>
    </>
  );
}

export function CrediSafeExperience() {
  return (
    <SmoothScrollProvider>
      <Content />
    </SmoothScrollProvider>
  );
}
