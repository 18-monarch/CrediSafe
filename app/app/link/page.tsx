"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Link2, ShieldCheck, Smartphone, Server } from "lucide-react";
import { useMvp } from "@/components/mvp/MvpProvider";
import { PageHeader } from "@/components/mvp/UI";

export default function AccountLinkPage() {
  const router = useRouter();
  const { snapshot, refresh } = useMvp();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [busy, setBusy] = useState(false);
  const [consent, setConsent] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const linked = snapshot.backendMode === "credisafe";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch("/api/account/link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, displayName }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok || !body.linked) throw new Error(body.error ?? "Could not link CrediSafe accounts.");
      setPassword("");
      setConsent(false);
      setMessage(`Account linked. ${body.importedVehicleCount} vehicle record(s) reconciled. Existing Android trips and ledgers remain unchanged.`);
      await refresh();
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Account linking failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="One CrediSafe account"
        title="Connect your Android account."
        description="Link your website sign-in to the Android account that owns your verified journeys and reward ledger. The connection is explicit and never based on matching email addresses."
      />
      <form className="mvp-panel mvp-form" style={{ maxWidth: 680 }} onSubmit={submit}>
        {linked ? (
          <>
            <div className="mvp-panel-title"><div><span>Connected</span><h3>Unified account is active</h3></div><ShieldCheck size={24} /></div>
            <p>Your website dashboard reads validated journeys, XP, reward points, profile and vehicle records from the Android API. The phone remains the evidence collector; the backend remains the authority.</p>
            <div className="mvp-trip-summary">
              <div><strong>Active</strong><span>Account link</span></div>
              <div><strong>Reachable</strong><span>Backend at last sync</span></div>
              <div><strong>{snapshot.androidApp?.versionName ?? "Not reported"}</strong><span>Android version</span></div>
              <div><strong>{snapshot.androidApp?.lastSeenAt ? new Date(snapshot.androidApp.lastSeenAt).toLocaleString() : "Awaiting check-in"}</strong><span>Last Android check-in</span></div>
            </div>
            <p className="mvp-form-note">The Android version is reported by the installed app during an authenticated account check-in. It is not inferred from the release page, and it does not mean the phone is currently online.</p>
          </>
        ) : (
          <>
            <div className="mvp-panel-title"><div><span>Secure account linking</span><h3>Authenticate your Android account</h3></div><Link2 size={24} /></div>
            <p>Enter the email and password you use in the CrediSafe Android app. Your password is sent securely to the CrediSafe server only to authenticate the account; it is not saved in this website or browser storage.</p>
            <label><span>Android account email</span><input type="email" autoComplete="username" value={email} onChange={event => setEmail(event.target.value)} required maxLength={254} /></label>
            <label><span>Android account password</span><input type="password" autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} required minLength={8} maxLength={72} /></label>
            <label><span>Display name (only used when creating a new Android account)</span><input value={displayName} onChange={event => setDisplayName(event.target.value)} maxLength={80} placeholder={snapshot.profile.fullName || "Your name"} /></label>
            <label style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
              <input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)} required />
              <span>I confirm I control both accounts and authorize CrediSafe to link them and import my website profile and saved vehicle details into the Android account. I understand trips, telemetry, XP and reward ledgers are not copied or re-awarded.</span>
            </label>
            <button type="submit" className="mvp-button primary" disabled={busy || !consent || !email.trim() || password.length < 8}>
              <Link2 size={17} /> {busy ? "Connecting account…" : "Verify and link account"}
            </button>
            <small className="mvp-form-note">If you already have an Android account, use its exact credentials. If you are creating your first Android account, provide a display name. Older guest-only beta accounts may need to be upgraded on the original Android installation before they can be linked.</small>
          </>
        )}
        {message && <p role="status">{message}</p>}
        {error && <p role="alert" className="mvp-error">{error}</p>}
      </form>
    </>
  );
}
