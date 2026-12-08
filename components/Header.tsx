"use client";

import { useEffect, useState } from "react";
import { androidRelease } from "@/lib/androidRelease";

const ANDROID_DOWNLOAD_URL = "/download/android";

function Brand() {
  return (
    <a href="/" className="brand-logo-link" aria-label="CrediSafe home">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/credisafe-logo.png" alt="CrediSafe" className="brand-logo-image" />
    </a>
  );
}

export { Brand };

export function Header() {
  const [isIOS, setIsIOS] = useState(false);
  useEffect(() => {
    setIsIOS(/iPhone|iPad|iPod/i.test(navigator.userAgent));
  }, []);
  return (
    <header className="site-header">
      <Brand />
      <nav className="hidden items-center gap-7 text-[13px] text-slate-300 lg:flex" aria-label="Primary navigation">
        <a href="#journey">Journey</a>
        <a href="#progression">Progress</a>
        <a href="#rewards">Rewards</a>
        <a href="#leaderboard">Leaderboard</a>
        <a href="#integrations">Intelligence</a>
        <a href="#pilot">Pilot</a>
      </nav>
      <a
        href={isIOS ? "/ios" : ANDROID_DOWNLOAD_URL}
        className="primary-button compact header-app-link"
        aria-label={isIOS ? "Open CrediSafe iPhone web companion" : `View and download CrediSafe Android ${androidRelease.displayName}`}
      >
        <span className="header-desktop-label">{isIOS ? "Use on iPhone" : `Download ${androidRelease.displayName}`}</span>
        <span className="header-mobile-label">{isIOS ? "Web App" : `Get ${androidRelease.displayName}`}</span>
      </a>
    </header>
  );
}
