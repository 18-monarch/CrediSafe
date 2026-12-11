import type { Metadata } from "next";
import { androidRelease } from "@/lib/androidRelease";

export const metadata: Metadata = {
  title: `Download CrediSafe Android ${androidRelease.displayName}`,
  description: `Download the official signed CrediSafe ${androidRelease.versionName} Android APK.`,
};

export default function AndroidDownloadPage() {
  return (
    <main className="min-h-screen bg-[#080d15] px-5 py-12 text-white sm:px-8 lg:py-20">
      <div className="mx-auto max-w-3xl">
        <a href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-300 hover:text-white">
          <span aria-hidden="true">←</span> Back to CrediSafe
        </a>

        <div className="mt-16 inline-flex rounded-full border border-emerald-400/30 bg-emerald-400/10 px-4 py-2 text-xs font-semibold tracking-wide text-emerald-200">
          CrediSafe Android · Signed testing release
        </div>
        <h1 className="mt-6 text-4xl font-bold tracking-tight sm:text-6xl">
          Your CrediSafe history, restored with <span className="text-emerald-300">{androidRelease.displayName}.</span>
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-slate-300">
          {androidRelease.displayName} strengthens background synchronization for completed journeys. If your connection drops, recorded evidence stays on your device and eligible journeys can be retried when connectivity returns. A periodic, account-scoped recovery check helps restart work after transient failures. Trip verification, XP and reward points still come only from the server.
        </p>

        <section className="mt-10 rounded-3xl border border-white/10 bg-white/[0.05] p-6 sm:p-8" aria-labelledby="download-heading">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="download-heading" className="text-xl font-semibold">
              Android app · {androidRelease.versionName}
            </h2>
            <span className="rounded-full border border-emerald-400/30 px-3 py-1 text-xs text-emerald-200">
              Signed APK · versionCode {androidRelease.versionCode}
            </span>
          </div>
          <p className="mt-3 text-sm leading-6 text-slate-300">
            Official signed Android installer. This is a testing beta distributed through GitHub Releases, not a Play Store build. Package: <code className="text-slate-100">{androidRelease.applicationId}</code>.
          </p>
          <a
            href={androidRelease.apkUrl}
            className="mt-7 inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-emerald-400 px-6 py-3 text-center text-sm font-bold text-slate-950 transition hover:bg-emerald-300 sm:w-auto"
            aria-label={`Download CrediSafe ${androidRelease.versionName} signed APK`}
          >
            Download {androidRelease.displayName} APK
          </a>
          <p className="mt-5 text-xs text-slate-400">
            Published from the verified Android release pipeline ·{" "}
            <a className="underline underline-offset-4 hover:text-white" href={androidRelease.releaseUrl} target="_blank" rel="noopener noreferrer">
              Release notes and AAB
            </a>
            {" · "}
            <a className="underline underline-offset-4 hover:text-white" href={androidRelease.checksumsUrl} target="_blank" rel="noopener noreferrer">
              SHA-256 checksums
            </a>
          </p>
        </section>

        <section className="mt-10 grid gap-5 sm:grid-cols-2">
          <div className="rounded-2xl border border-white/10 p-6">
            <h2 className="text-lg font-semibold">What changed</h2>
            <ul className="mt-3 space-y-2 text-sm leading-6 text-slate-300">
              <li>• Restores your complete account-owned trip history after login, app relaunch or reinstall, using the original trip IDs.</li>
              <li>• Downloads trip history in bounded pages so accounts with more than 100 journeys are not truncated.</li>
              <li>• Finalizes already-uploaded cloud journeys from their original server telemetry asset; no second upload is attempted.</li>
              <li>• Keeps cloud verification retries separate from local evidence uploads and preserves local sensor/event records during reconciliation.</li>
              <li>• Uploads new long GPS and sensor journeys in resumable, checksummed chunks instead of one oversized request.</li>
              <li>• Shows safe server error references for failed verification, without exposing raw SQL.</li>
              <li>• Persists and displays the last synchronization error.</li>
              <li>• Queues a follow-up sync when a new eligible journey completes, even if another sync is already running.</li>
              <li>• Adds a periodic, account-scoped recovery backstop for completed journeys awaiting upload or server verification.</li>
              <li>• Ensures recovery never cancels an active synchronization or uploads evidence independently.</li>
              <li>• Distinguishes local upload, server verification pending, server retry and blocked-evidence states.</li>
              <li>• Refreshes trip history and verified reward progress after reconciliation.</li>
              <li>• Reuses the same trip ID and chunk indexes on retries; it does not create client-side XP or rewards.</li>
              <li>• Preserves the server as the sole authority for trip verification, XP and reward points across all retry paths.</li>
              <li>• Synchronizes vehicles with the linked website account through shared Neon records.</li>
              <li>• Fixes the PostgreSQL reward-ledger conflict that caused journey completion to fail with HTTP 500.</li>
              <li>• Calculates GPS coverage from GPS-bearing fixes rather than the higher-rate mixed GPS/IMU sample stream.</li>
              <li>• Excludes GPS-gap segments from rewarded distance/time; short gaps are diagnostic only when aggregate coverage is sound, while gaps over 60 seconds remain blocking.</li>
              <li>• Persists the server's final eligibility classification, telemetry quality and GPS integrity reasons for accurate history.</li>
              <li>• Shows the recheck action only for older GPS-ruleset rejections; current-ruleset rejections remain final.</li>
              <li>• Keeps telemetry-chunk and driving-event retries idempotent; confirmed awards cannot be duplicated.</li>
              <li>• Improves MapLibre lifecycle handling and adds a visible map retry state.</li>
            </ul>
          </div>
          <div className="rounded-2xl border border-white/10 p-6">
            <h2 className="text-lg font-semibold">Install safely</h2>
            <p className="mt-3 text-sm leading-6 text-slate-300">
              Install over Beta 4.10. Do not uninstall the previous app or clear its storage; locally buffered recordings that have not uploaded yet remain on the device. The release keeps the same Android application ID and signing certificate for an in-place update.
            </p>
            <p className="mt-3 text-sm leading-6 text-slate-300">
              After installation, sign in to the same CrediSafe account. Cloud-owned trip history is restored automatically; journeys with evidence still stored only on the old device remain available only if that device's app data was preserved.
            </p>
            <p className="mt-3 text-sm leading-6 text-slate-300">
              Background recovery is best-effort: Android may defer it because of Doze, battery restrictions or system scheduling, so the six-hour interval is not an exact service guarantee. This version recovers completed journeys; it does not resume a recording interrupted before completion.
            </p>
          </div>
        </section>

        <section className="mt-8 rounded-2xl border border-amber-300/20 bg-amber-200/[0.04] p-6">
          <h2 className="text-lg font-semibold text-amber-100">Important about older journeys</h2>
          <p className="mt-3 text-sm leading-6 text-slate-300">
            A journey recorded without the GPS-fix timestamps required by the server cannot be repaired by repeated uploads. If an older journey is shown as Blocked with <code className="text-slate-100">gps_fix_timestamp_required</code>, keep the original record for reference and record a new journey on {androidRelease.displayName}. The server still decides whether each journey qualifies; an upload or a successful sync does not guarantee XP or reward points.
          </p>
        </section>

        <p className="mt-10 text-sm text-slate-400">
          CrediSafe's Android API and Neon database remain authoritative for trip validation, XP and reward points. The website displays verified results; it cannot create rewards or redeem partner benefits.{" "}
          <a href={androidRelease.actionsUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-white">
            View Android build history
          </a>
          {" · "}
          <a href={androidRelease.previousReleaseUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-white">
            Previous Beta 4.10 release
          </a>
        </p>
      </div>
    </main>
  );
}
