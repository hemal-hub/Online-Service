import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { HemalHexLogo } from './HemalHexLogo';

interface SplashIntroProps {
  onComplete: () => void;
}

const SPLASH_PORTRAIT_URL = '/assets/aistudio/hemal-homepage-1920x1080_1fa88425.png';

const BOOT_PHASES = [
  'LOADING HEMAL ONLINE SERVICE',
  'প্রিন্ট ও ডকুমেন্ট স্টুডিও লোড হচ্ছে',
  'সকল ডিজিটাল টুল প্রস্তুত হচ্ছে',
  'স্বাগতম — প্রবেশ করা হচ্ছে',
];

/**
 * Digital obsidian welcome & loading screen featuring the user's fixed portrait
 * with exact theme matching (Sora + Hind Siliguri + JetBrains Mono).
 */
export const SplashIntro: React.FC<SplashIntroProps> = ({ onComplete }) => {
  const [progress, setProgress] = useState(0);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const totalMs = prefersReduced ? 1100 : 2750;
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = Math.max(0, now - start);
      const ratio = Math.max(0, Math.min(1, elapsed / totalMs));
      const eased = 1 - Math.pow(1 - ratio, 2.2);
      setProgress(Math.max(0, Math.min(100, Math.round(eased * 100))));
      if (ratio < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);

    const timer = window.setTimeout(onComplete, totalMs + 280);
    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(timer);
    };
  }, [onComplete]);

  const phaseIndex =
    progress >= 96 ? 3 : progress >= 65 ? 2 : progress >= 32 ? 1 : 0;

  return (
    <motion.div
      data-testid="splash-intro"
      initial={{ opacity: 1 }}
      exit={{
        opacity: 0,
        scale: 1.015,
        transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] },
      }}
      className="no-print fixed inset-0 z-50 bg-[#02060a] text-[#f2fbff] flex items-center select-none overflow-hidden"
    >
      {/* Fixed User Portrait Background matching HomePage exactly */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#02060a]"
      >
        {!imgFailed && (
          <img
            src={SPLASH_PORTRAIT_URL}
            alt=""
            onError={() => setImgFailed(true)}
            draggable={false}
            className="absolute inset-0 w-full h-full object-cover object-[center_center] max-md:object-[68%_24%]"
          />
        )}

        {/* Feathered left desktop scrim keeps face completely crisp while hiding baked-in chrome */}
        <div
          className="absolute inset-0 hidden md:block"
          style={{
            background:
              'linear-gradient(90deg, #02060a 0%, #02060a 40.5%, rgba(2,6,10,0.98) 45%, rgba(2,6,10,0.82) 48%, rgba(2,6,10,0.22) 51%, rgba(2,6,10,0) 53.5%)',
          }}
        />
        {/* Mobile portrait gradient scrim */}
        <div
          className="absolute inset-0 md:hidden"
          style={{
            background:
              'linear-gradient(180deg, rgba(2,6,10,0.72) 0%, rgba(2,6,10,0.34) 16%, rgba(2,6,10,0.68) 38%, rgba(2,6,10,0.92) 56%, #02060a 82%)',
          }}
        />

        {/* Top & bottom scrims hide baked-in chrome cleanly */}
        <div
          className="absolute inset-x-0 top-0 h-[22vh]"
          style={{
            background:
              'linear-gradient(180deg, #02060a 0%, #02060a 48%, rgba(2,6,10,0.8) 68%, rgba(2,6,10,0) 100%)',
          }}
        />
        <div
          className="absolute inset-x-0 bottom-0 h-[34vh]"
          style={{
            background:
              'linear-gradient(0deg, #02060a 0%, #02060a 36%, rgba(2,6,10,0.82) 56%, rgba(2,6,10,0.3) 78%, rgba(2,6,10,0) 100%)',
          }}
        />
        <div
          className="absolute inset-y-0 right-0 w-[10vw]"
          style={{
            background:
              'linear-gradient(270deg, #02060a 0%, rgba(2,6,10,0.88) 42%, rgba(2,6,10,0) 100%)',
          }}
        />
        {/* Ambient emerald/cyan glow */}
        <div
          className="absolute inset-0 mix-blend-screen"
          style={{
            background:
              'radial-gradient(50vw 52vh at 8% 82%, rgba(20,255,158,0.12), transparent 70%), radial-gradient(42vw 46vh at 88% 20%, rgba(22,150,255,0.1), transparent 72%)',
          }}
        />
      </div>

      {/* Subtle scanlines & moving digital scan bar */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] cyber-scanlines opacity-20"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-[2] h-24 cyber-scan-bar"
        style={{
          background:
            'linear-gradient(180deg, rgba(43,242,182,0) 0%, rgba(43,242,182,0.12) 55%, rgba(141,255,94,0.2) 100%)',
        }}
      />

      {/* Welcome & Digital Loader Content (Left-aligned on desktop so portrait shines on right) */}
      <div className="relative z-10 w-full max-w-[1680px] mx-auto px-5 sm:px-8 lg:px-16">
        <div className="max-w-[560px] flex flex-col items-center md:items-start text-center md:text-left mx-auto md:mx-0">
          {/* Rotating Cyber Ring + Hex Emblem */}
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-20 h-20 sm:w-24 sm:h-24 flex items-center justify-center mb-6"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 120 120"
              className="absolute inset-0 w-full h-full cyber-spin-slow opacity-80"
            >
              <circle
                cx="60"
                cy="60"
                r="55"
                fill="none"
                stroke="rgba(43,242,182,0.3)"
                strokeWidth="1.2"
                strokeDasharray="10 8"
              />
              <circle
                cx="60"
                cy="60"
                r="46"
                fill="none"
                stroke="rgba(141,255,94,0.5)"
                strokeWidth="1.5"
                strokeDasharray="40 24 8 24"
              />
            </svg>
            <div className="relative drop-shadow-[0_0_24px_rgba(43,242,182,0.55)]">
              <HemalHexLogo className="w-12 h-12 sm:w-14 sm:h-14" idSuffix="splash" />
            </div>
          </motion.div>

          {/* Kicker Pill */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
            className="inline-flex items-center gap-2.5 h-8 px-4 rounded-full border border-[#7affd2]/25 bg-[#0a1e1e]/80 backdrop-blur-md mb-5"
          >
            <span className="cyber-dot-ping" aria-hidden="true">
              <i />
            </span>
            <span className="font-mono text-[10px] sm:text-[11px] font-medium tracking-[0.16em] text-[#d9f6ee] uppercase">
              HEMAL ONLINE SERVICE
            </span>
          </motion.div>

          {/* Welcome Display Heading (Exact Sora font + gradient) */}
          <h1 className="flex flex-col items-center md:items-start uppercase">
            <motion.span
              initial={{ opacity: 0, y: 16, letterSpacing: '0.12em' }}
              animate={{ opacity: 1, y: 0, letterSpacing: '-0.025em' }}
              transition={{ duration: 0.6, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="text-2xl sm:text-4xl lg:text-[42px] font-semibold text-[#f4fcff] leading-tight"
              style={{ textShadow: '0 4px 30px rgba(0, 10, 18, 0.7)' }}
            >
              WELCOME TO
            </motion.span>
            <motion.span
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.68, delay: 0.34, ease: [0.16, 1, 0.3, 1] }}
              className="mt-1 text-3xl sm:text-5xl lg:text-[54px] font-extrabold tracking-[-0.04em] leading-[1.06] cyber-grad-text drop-shadow-[0_0_26px_rgba(45,238,205,0.28)]"
            >
              HEMAL SERVICE
            </motion.span>
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.52, ease: [0.16, 1, 0.3, 1] }}
            className="mt-3.5 text-xs sm:text-sm text-[#d4e8ed]/85 leading-relaxed"
          >
            প্রিমিয়াম ভাউচার ও প্রফেশনাল সিভি স্টুডিওতে আপনাকে <span className="text-[#b6ffdc] font-semibold">স্বাগতম</span>
          </motion.p>

          {/* Digital Loading Console */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.44, ease: [0.16, 1, 0.3, 1] }}
            className="mt-7 w-full max-w-md cyber-glass cyber-hairline-top rounded-2xl px-5 py-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-3 font-mono text-[10px] sm:text-[11px] tracking-[0.1em]">
              <span className="text-[#8ff7c8] truncate">{BOOT_PHASES[phaseIndex]}</span>
              <span className="text-[#c4ff64] font-bold tabular-nums shrink-0">
                {String(progress).padStart(3, '0')}%
              </span>
            </div>

            <div className="h-2 w-full rounded-full bg-[#02090d] border border-[#8cffd4]/20 overflow-hidden p-[1px]">
              <div
                className="h-full rounded-full transition-[width] duration-100 ease-out"
                style={{
                  width: `${progress}%`,
                  background: 'linear-gradient(90deg, #34e7ff 0%, #2bf2b6 55%, #c4ff64 100%)',
                  boxShadow: '0 0 14px rgba(43,242,182,0.75)',
                }}
              />
            </div>

            {/* 16 digital tick indicators */}
            <div className="grid grid-cols-16 gap-1" aria-hidden="true">
              {Array.from({ length: 16 }).map((_, idx) => {
                const threshold = ((idx + 1) / 16) * 100;
                const lit = progress >= threshold;
                return (
                  <span
                    key={idx}
                    className={`h-1 rounded-[2px] transition-colors duration-150 ${
                      lit
                        ? idx > 11
                          ? 'bg-[#c4ff64] shadow-[0_0_6px_rgba(196,255,100,0.7)]'
                          : idx > 5
                            ? 'bg-[#2bf2b6] shadow-[0_0_6px_rgba(43,242,182,0.65)]'
                            : 'bg-[#34e7ff] shadow-[0_0_6px_rgba(52,231,255,0.65)]'
                        : 'bg-white/10'
                    }`}
                  />
                );
              })}
            </div>
          </motion.div>
        </div>
      </div>

      {/* Zero-latency skip control */}
      <button
        type="button"
        onClick={onComplete}
        className="cyber-ghost absolute bottom-6 right-6 z-20 px-4 py-2 rounded-xl font-mono text-[11px] font-semibold tracking-[0.1em] text-[#d9f6ee] hover:text-white cursor-pointer"
      >
        প্রবেশ করুন →
      </button>
    </motion.div>
  );
};
