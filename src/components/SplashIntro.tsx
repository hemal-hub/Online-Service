import React, { useEffect } from 'react';
import { motion } from 'motion/react';

interface SplashIntroProps {
  onComplete: () => void;
}

const TITLE_WORDS = ['Hemal', 'Online', 'Service'];

/**
 * Opening brand reveal animation for "Hemal Online Service".
 * Uses compositor-only transforms/opacity and auto-completes smoothly.
 */
export const SplashIntro: React.FC<SplashIntroProps> = ({ onComplete }) => {
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const timer = window.setTimeout(onComplete, prefersReduced ? 1400 : 2450);
    return () => window.clearTimeout(timer);
  }, [onComplete]);

  return (
    <motion.div
      data-testid="splash-intro"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] } }}
      className="no-print fixed inset-0 z-50 bg-[#0B162C] text-white flex flex-col items-center justify-center px-6 select-none overflow-hidden"
    >
      {/* Subtle architectural radial field */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(30, 58, 138, 0.55) 0%, rgba(11, 22, 44, 0) 62%)',
        }}
      />

      <div className="relative z-10 flex flex-col items-center text-center max-w-2xl">
        {/* Monogram mark */}
        <motion.div
          initial={{ opacity: 0, scale: 0.86, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="w-14 h-14 rounded-xl border border-[#C89B3C]/60 bg-[#102040] flex items-center justify-center mb-6 shadow-[0_12px_36px_rgba(0,0,0,0.35)]"
        >
          <span className="font-cv-serif text-2xl font-bold tracking-tight text-[#E8C87A]">
            H
          </span>
        </motion.div>

        {/* Staggered Display Brand Reveal: Hemal Online Service */}
        <h1 className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-3xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-white">
          {TITLE_WORDS.map((word, idx) => (
            <motion.span
              key={word}
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.6,
                delay: 0.18 + idx * 0.14,
                ease: [0.16, 1, 0.3, 1],
              }}
              className={idx === 0 ? 'text-[#E8C87A]' : 'text-white'}
            >
              {word}
            </motion.span>
          ))}
        </h1>

        {/* Expanding burnished-gold architectural hairline */}
        <motion.div
          initial={{ scaleX: 0, opacity: 0 }}
          animate={{ scaleX: 1, opacity: 1 }}
          transition={{ duration: 0.7, delay: 0.62, ease: [0.16, 1, 0.3, 1] }}
          className="origin-center w-48 sm:w-64 h-[2px] bg-gradient-to-r from-transparent via-[#C89B3C] to-transparent my-5"
        />

        {/* Subtitle */}
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.78, ease: [0.16, 1, 0.3, 1] }}
          className="text-xs sm:text-sm text-slate-300 tracking-wide font-medium"
        >
          প্রিমিয়াম ভাউচার ও প্রফেশনাল সিভি স্টুডিও প্ল্যাটফর্ম
        </motion.p>

        {/* Quiet progress bar */}
        <div className="mt-8 w-36 h-[2px] bg-white/15 rounded-full overflow-hidden">
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 1.85, delay: 0.15, ease: 'linear' }}
            className="origin-left h-full bg-[#C89B3C]"
          />
        </div>
      </div>

      {/* Zero-latency skip control */}
      <button
        type="button"
        onClick={onComplete}
        className="absolute bottom-7 right-7 text-xs font-medium text-slate-400 hover:text-white transition-colors px-3 py-1.5 rounded-lg border border-white/15 hover:border-white/30"
      >
        প্রবেশ করুন
      </button>
    </motion.div>
  );
};
