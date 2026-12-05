import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Download CrediSafe Android Beta 4.6",
  description: "Download the official signed CrediSafe v2.7.0-beta.4.6 Android APK directly.",
};

const APK_URL =
  "https://github.com/18-monarch/CrediSafeAndroid/releases/download/v2.7.0-beta.4.6/CrediSafe-2.7.0-beta.4.5.apk";
const RELEASE_URL =
  "https://github.com/18-monarch/CrediSafeAndroid/releases/tag/v2.7.0-beta.4.5";
const VERIFIED_RUN =
  "https://github.com/18-monarch/CrediSafeAndroid/actions";

export default function AndroidDownloadPage() {
  return (
    <main className="min-h-screen bg-[#080d15] px-5 py-12 text-white sm:px-8 lg:py-20">
      <div className="mx-auto max-w-3xl">
        <a href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-300 hover:text-white">
          <span aria-hidden="true">←</span> Back to CrediSafe
        </a>

        <div className="mt-16 inline-flex rounded-full border border-emerald-400/30 bg-emerald-400/10 px-4 py-2 text-xs font-semibold tracking-wide text-emerald-200">
          CrediSafe Android · Account bridge pilot · Testing beta
        </div>
        <h1 className="mt-6 text-4xl font-bold tracking-tight sm:text-6xl">
          Connect your progress with <span className="text-emerald-300">Beta 4.6.</span>
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-slate-300">
          CrediSafe v2.7.0-beta.4.5 adds clear Android account identity and website-connection status to the Profile, while preserving server-derived GPS distance and evidence-covered duration. The backend now calculates reward-bearing trip metrics from persisted GPS fixes instead of trusting the phone's distance and duration summary. The Android API and Neon remain authoritative for validation, XP and reward points. Beta 4.6 also reports the installed app version, version code and authenticated check-in time so the connected website can display the actual Android build last seen by the backend.
        </p>

        <section className="mt-10 rounded-3xl border border-white/10 bg-white/[0.05] p-6 sm:p-8" aria-labelledby="download-heading">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="download-heading" className="text-xl font-semibold">Android app · v2.7.0-beta.4.6</h2>
            <span className="rounded-full border border-emerald-400/30 px-3 py-1 text-xs text-emerald-200">
              Signed APK · versionCode 34
            </span>
          </div>
          <p className="mt-3 text-sm leading-6 text-slate-300">
            Download the official signed Android APK directly. No ZIP, GitHub Actions login or extraction is required. Install over your existing Beta 4.5 app; do not uninstall or clear app storage. Beta 4.5 already includes the GPS-evidence scoring contract, and Beta 4.6 preserves its locally saved journeys and pending uploads. Beta 4.3 journeys lack the GPS-fix timestamp and cannot be retroactively verified for XP.
          </p>
          <a
            href={APK_URL}
            className="mt-7 inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-emerald-400 px-6 py-3 text-center text-sm font-bold text-slate-950 transition hover:bg-emerald-300 sm:w-auto"
            aria-label="Download CrediSafe v2.7.0-beta.4.6 signed APK"
          >
            Download Beta 4.6 APK
          </a>
          <p className="mt-5 text-xs text-slate-400">
            Hosted on the official CrediSafe GitHub Releases page ·
            <a className="ml-1 underline underline-offset-4 hover:text-white" href={RELEASE_URL} target="_blank" rel="noopener noreferrer">
              Release details and checksums
            </a>
          </p>
          <p className="mt-4 text-xs text-slate-400">
            Need the previous version?{" "}
            <a className="underline underline-offset-4 hover:text-white"
               href="https://github.com/18-monarch/CrediSafeAndroid/releases/tag/v2.7.0-beta.4.5"
               target="_blank" rel="noopener noreferrer">
              View Beta 4.5 release
            </a>
            . Android generally blocks downgrading an installed app without data loss.
          </p>
        </section>

        <section className="mt-10 grid gap-5 sm:grid-cols-2">
          <div className="rounded-2xl border border-white/10 p-6">
            <h2 className="text-lg font-semibold">Updating from Beta 4.5?</h2>
            <p className="mt-3 text-sm leading-6 text-slate-300">
              Install Beta 4.6 over your existing Beta 4.5 app. Do not uninstall
              the previous version or clear its storage; that could remove local journeys. Beta 4.5 journeys already carry GPS-fix timestamps and keep their existing server-validation flow. Older Beta 4.3 journeys still need a new recording to qualify under the GPS-evidence contract.
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 p-6">
            <h2 className="text-lg font-semibold">Verify the update</h2>
            <p className="mt-3 text-sm leading-6 text-slate-300">
              Open the Android app and sign in so it can securely report its installed version and check-in time. Then refresh the website dashboard or Account Connection page to see the latest reported build and backend sync status.
            </p>
          </div>
        </section>

        <p className="mt-10 text-sm text-slate-400">
          Verified signed build:{" "}
          <a href={VERIFIED_RUN} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-white">
            GitHub Actions build history
          </a>
          . Beta 4.6 is an early account-bridge pilot. Successful account linking does not certify driving-risk accuracy or enable partner reward redemption.
          If the new version fails to open or sync, please contact the project team;
          do not uninstall or downgrade over the existing app without preserving data.
        </p>
      </div>
    </main>
  );
}
