"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Link2, ShieldCheck, Smartphone } from "lucide-react";
import { useMvp } from "@/components/mvp/MvpProvider";
import { PageHeader } from "@/components/mvp/UI";
import { androidRelease } from "@/lib/androidRelease";

export default function AccountLinkPage() {
  const router = useRouter();
  const { snapshot, refresh } = useMvp();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [busy, setBusy] = useState(false);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const linked = snapshot.accountLinked ?? snapshot.backendMode === "credisafe";
  const backendUnavailable = snapshot.backendMode === "unavailable";
  const lastCheckIn = snapshot.androidApp?.lastSeenAt
    ? new Date(snapshot.androidApp.lastSeenAt).toLocaleString()
    : "Awaiting first app check-in";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);

    try {
      const response = await fetch("/api/account/link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, displayName }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok || !body.linked) {
        throw new Error(body.error ?? "Could not link CrediSafe accounts.");
      }

      // A successful POST confirms the link was saved. A separate data refresh
      // may fail temporarily; that must not be shown as a failed account link.
      setPassword("");
      setConsent(false);
      try {
        await refresh();
      } catch {
        // The dashboard preserves the saved link and offers a retry.
      }
      try {
        window.sessionStorage.setItem("credisafe:link-complete", "1");
      } catch {
        // Navigation still works when browser storage is unavailable.
      }
      router.replace("/app/dashboard");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Account linking failed.");
    } finally {
      setBusy(false);
    }
  }

  async function disconnect() {
    if (!window.confirm("Disconnect this website account from its Android CrediSafe account? Your trip history and XP/reward ledgers will remain on Android.")) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/account/link", { method: "DELETE" });
      const body = await response.json().catch(() => ({}));
      if (!response.ok || body.linked !== false) {
        throw new Error(body.error ?? "Could not disconnect accounts.");
      }
      await refresh().catch(() => undefined);
      setEmail("");
      setPassword("");
      setConsent(false);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not disconnect accounts.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="One CrediSafe account"
        title={linked ? "Your accounts are connected." : "Connect your Android account."}
        description={linked
          ? "Your website identity is linked to the Android account that owns your verified journeys and reward ledger."
          : "Link your website sign-in to the Android account that owns your verified journeys and reward ledger. The connection is explicit and never based on matching email addresses."}
        action={linked ? <Link className="mvp-button primary" href="/app/dashboard">Open dashboard <ArrowRight size={17} /></Link> : undefined}
      />

      {!linked && backendUnavailable ? (
        <section className="mvp-panel">
          <span className="mvp-eyebrow">Account link status unavailable</span>
          <h2>We couldn't verify your saved connection.</h2>
          <p>The Android account may already be linked. A temporary API or network issue is not a reason to enter your Android password again. Retry the status check; reconnect only when CrediSafe confirms that no link exists.</p>
          <div className="mvp-button-row">
            <button className="mvp-button primary" type="button" onClick={() => refresh().catch(() => undefined)}>Retry connection check</button>
            <Link className="mvp-button secondary" href="/app/dashboard">Return to dashboard</Link>
          </div>
        </section>
      ) : linked ? (
        <section className="mvp-link-layout">
          <article className="mvp-panel mvp-link-connected">
            <div className="mvp-link-state">
              <span className="mvp-link-state-icon"><CheckCircle2 size={25} /></span>
              <div>
                <span className="mvp-eyebrow">Secure account link saved</span>
                <h2>{backendUnavailable ? "Connected · sync needs a retry" : "Unified account is active"}</h2>
                <p>{backendUnavailable
                  ? "Your account link is saved. The Android data service did not respond to the latest refresh, but you do not need to enter your credentials again just to retry the sync."
                  : "The website reads verified journeys, XP, reward points, profile and vehicle records from the CrediSafe Android API."}</p>
              </div>
            </div>

            <div className="mvp-link-status-grid">
              <div><span>Account link</span><strong>Saved</strong></div>
              <div><span>Android API</span><strong>{backendUnavailable ? "Unavailable" : "Reachable"}</strong></div>
              <div><span>Android version</span><strong>{snapshot.androidApp?.versionName ?? "Not reported"}</strong></div>
              <div><span>Last app check-in</span><strong>{lastCheckIn}</strong></div>
            </div>

            <div className={"mvp-connection-banner " + (backendUnavailable ? "warning" : "success")}>
              <strong>{backendUnavailable ? "Your link is not the same as live data sync." : "Next: open CrediSafe on your phone."}</strong>
              <span>{backendUnavailable
                ? "The website session remains active. Retry from the dashboard; reconnect only if the saved Android session has expired."
                : "Your website connection is saved. The phone reports its installed version when the Android app next checks in; a missing check-in does not mean the account link failed."}</span>
            </div>

            <div className="mvp-button-row">
              <Link className="mvp-button primary" href="/app/dashboard">Continue to dashboard <ArrowRight size={17} /></Link>
              <Link className="mvp-button secondary" href="/app/trips">View trip history</Link>
              <button className="mvp-button secondary" type="button" onClick={disconnect} disabled={busy}>Disconnect account</button>
            </div>
            {error && <p role="alert" className="mvp-error">{error}</p>}
            <small className="mvp-form-note">The phone collects evidence. The backend validates journeys and owns XP and rewards. This website displays the confirmed result and does not create or re-award progress.</small>
          </article>

          <aside className="mvp-panel mvp-link-aside">
            <span className="mvp-eyebrow">What happens next</span>
            <h3>One connected journey.</h3>
            <div className="mvp-link-steps">
              <div className="complete"><i><CheckCircle2 size={16} /></i><span><strong>Account linked</strong><small>Your website and Android identities are connected.</small></span></div>
              <div className={snapshot.androidApp ? "complete" : ""}><i>{snapshot.androidApp ? <CheckCircle2 size={16} /> : <Smartphone size={16} />}</i><span><strong>Android check-in</strong><small>{snapshot.androidApp ? "Android " + snapshot.androidApp.versionName + " reported at " + lastCheckIn + "." : "Open the installed Android app and sign in to report its version."}</small></span></div>
              <div className={(snapshot.verifiedProgress?.verifiedTripCount ?? 0) > 0 ? "complete" : ""}><i><ShieldCheck size={16} /></i><span><strong>Verified journeys</strong><small>{(snapshot.verifiedProgress?.verifiedTripCount ?? 0) > 0 ? String(snapshot.verifiedProgress?.verifiedTripCount) + " validated journey(s) are available." : "Journeys appear after the Android backend validates them."}</small></span></div>
            </div>
            {!snapshot.androidApp && !backendUnavailable && <Link className="mvp-text-link" href="/download/android">Get Android {androidRelease.displayName} →</Link>}
          </aside>
        </section>
      ) : (
        <section className="mvp-link-layout">
          <form className="mvp-panel mvp-form mvp-link-form" onSubmit={submit}>
            <div className="mvp-panel-title">
              <div><span>Secure account linking</span><h3>Verify your Android sign-in</h3></div>
              <Link2 size={24} />
            </div>
            <p className="mvp-muted">Use the exact email and password you use in the CrediSafe Android app. Your password is sent to the CrediSafe server only for authentication; this website does not save it in browser storage.</p>
            <label><span>Android account email</span><input type="email" autoComplete="username" value={email} onChange={event => setEmail(event.target.value)} required maxLength={254} /></label>
            <label><span>Android account password</span><input type="password" autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} required minLength={8} maxLength={72} /></label>
            <label><span>Display name <small>(only used when creating a new Android account)</small></span><input value={displayName} onChange={event => setDisplayName(event.target.value)} maxLength={80} placeholder={snapshot.profile.fullName || "Your name"} /></label>
            <label className="mvp-consent-label">
              <input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)} required />
              <span>I confirm I control both accounts and authorize CrediSafe to link them and import my website profile and saved vehicle details into the Android account. I understand trips, telemetry, XP and reward ledgers are not copied or re-awarded.</span>
            </label>
            <button type="submit" className="mvp-button primary large" disabled={busy || !consent || !email.trim() || password.length < 8}>
              <Link2 size={17} /> {busy ? "Connecting account…" : "Verify and connect account"}
            </button>
            {error && <p role="alert" className="mvp-error">{error}</p>}
            <small className="mvp-form-note">Older guest-only beta accounts may need to be upgraded on the original Android installation before they can be linked. If account linking fails, your website account remains unchanged.</small>
          </form>

          <aside className="mvp-panel mvp-link-aside">
            <span className="mvp-eyebrow">How your accounts work</span>
            <h3>Your progress stays authoritative.</h3>
            <div className="mvp-link-steps">
              <div className="complete"><i><CheckCircle2 size={16} /></i><span><strong>Explicit authentication</strong><small>You sign in with the Android account you want to connect.</small></span></div>
              <div><i><Smartphone size={16} /></i><span><strong>Phone collects evidence</strong><small>GPS and supported device signals are collected in the Android app.</small></span></div>
              <div><i><ShieldCheck size={16} /></i><span><strong>Backend owns the result</strong><small>Only server-validated journeys update XP and reward ledgers.</small></span></div>
            </div>
            <div className="mvp-connection-banner">
              <strong>What is imported?</strong>
              <span>Your website profile and saved vehicle details may be reconciled. Existing Android trips, telemetry and reward ledgers are never copied or re-awarded.</span>
            </div>
          </aside>
        </section>
      )}
    </>
  );
}
