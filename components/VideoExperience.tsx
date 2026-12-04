"use client";

import { motion } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef, useState } from "react";

const chapters = [
  { id: "hero", label: "Vision" },
  { id: "journey", label: "Journey" },
  { id: "progression", label: "Verification" },
  { id: "rewards", label: "Rewards" },
  { id: "leaderboard", label: "Recognition" },
  { id: "integrations", label: "Integrations" },
  { id: "pilot", label: "Pilot" },
  { id: "final", label: "Impact" },
] as const;

export function VideoExperience() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const progressRef = useRef<HTMLSpanElement>(null);
  const durationRef = useRef(10);
  const scrollTargetRef = useRef(0.04);
  const rafRef = useRef<number | null>(null);
  const activeChapterRef = useRef(0);
  const [ready, setReady] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [activeChapter, setActiveChapter] = useState(0);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const video = videoRef.current;
    if (!video) return;

    const desktopLayout = window.matchMedia("(min-width: 901px)").matches;
    if (!desktopLayout) {
      setReady(true);
      return;
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let chapterProgressFrame = 0;

    const setInitialFrame = () => {
      durationRef.current = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 10;
      video.currentTime = reducedMotion
        ? Math.max(0.03, durationRef.current * 0.46)
        : Math.max(0.03, durationRef.current * 0.01);
      setReady(true);
      setVideoFailed(false);
      requestAnimationFrame(() => ScrollTrigger.refresh());
    };

    if (video.readyState >= 1) setInitialFrame();
    else video.addEventListener("loadedmetadata", setInitialFrame, { once: true });

    const activateChapter = (index: number) => {
      activeChapterRef.current = index;
      setActiveChapter(index);
    };

    const triggers = chapters.map((chapter, index) =>
      ScrollTrigger.create({
        trigger: `#${chapter.id}`,
        start: "top 62%",
        end: "bottom 38%",
        onEnter: () => activateChapter(index),
        onEnterBack: () => activateChapter(index),
      }),
    );

    const scrubTrigger = ScrollTrigger.create({
      trigger: document.documentElement,
      start: "top top",
      end: "max",
      onUpdate: (self) => {
        const safeDuration = Math.max(0.2, durationRef.current - 0.06);
        scrollTargetRef.current = 0.04 + self.progress * (safeDuration - 0.04);
        if (progressRef.current) progressRef.current.style.transform = `scaleX(${self.progress})`;
      },
    });

    let lastSeek = 0;
    const tick = (now: number) => {
      const current = video.currentTime;
      const difference = scrollTargetRef.current - current;
      const smoothing = Math.abs(difference) > 0.9 ? 0.28 : 0.16;
      const next = current + difference * smoothing;

      if (
        !reducedMotion &&
        video.readyState >= 2 &&
        !video.seeking &&
        Math.abs(next - current) > 0.01 &&
        now - lastSeek > 24
      ) {
        video.currentTime = Math.max(0.01, Math.min(durationRef.current - 0.03, next));
        lastSeek = now;
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    if (!reducedMotion) rafRef.current = requestAnimationFrame(tick);

    return () => {
      video.removeEventListener("loadedmetadata", setInitialFrame);
      triggers.forEach((trigger) => trigger.kill());
      scrubTrigger.kill();
      window.cancelAnimationFrame(chapterProgressFrame);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <div className={`cinematic-stage desktop-cinematic chapter-${activeChapter}`} aria-hidden="true">
      <video
        ref={videoRef}
        className="cinematic-video"
        muted
        playsInline
        preload="auto"
        poster="/video/credisafe-poster.webp"
        disablePictureInPicture
        tabIndex={-1}
        onLoadedData={() => setReady(true)}
        onError={() => {
          setReady(true);
          setVideoFailed(true);
        }}
      >
        <source media="(max-width: 760px)" src="/video/credisafe-drive-mobile.mp4" type="video/mp4" />
        <source src="/video/credisafe-drive.mp4" type="video/mp4" />
        <source src="/video/credisafe-drive.webm" type="video/webm" />
      </video>

      <div className="video-grade" />
      <div className="video-accent" />
      <div className="video-vignette" />
      <div className="cinematic-bars top" />
      <div className="cinematic-bars bottom" />
      <div className="cinematic-progress"><span ref={progressRef} /></div>

      {!ready && (
        <motion.div className="video-loader" initial={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <span />
          <small>Loading cinematic journey</small>
        </motion.div>
      )}
      {videoFailed && (
        <motion.div className="video-loader video-fallback" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <small>Cinematic video unavailable — product experience remains active</small>
        </motion.div>
      )}

      <div className="chapter-rail">
        {chapters.map((chapter, index) => (
          <a
            href={`#${chapter.id}`}
            key={chapter.id}
            className={index === activeChapter ? "active" : ""}
            aria-label={`Go to ${chapter.label}`}
          >
            <i />
            <span>{String(index + 1).padStart(2, "0")}</span>
          </a>
        ))}
      </div>

      <div className="chapter-status">
        <span>{String(activeChapter + 1).padStart(2, "0")}</span>
        <strong>{chapters[activeChapter].label}</strong>
      </div>
    </div>
  );
}
