import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';

export function BootLoader() {
  const prefersReducedMotion = useReducedMotion();
  const [progress, setProgress] = useState(prefersReducedMotion ? 100 : 12);

  useEffect(() => {
    if (prefersReducedMotion) {
      setProgress(100);
      return;
    }

    const start = performance.now();
    const duration = 1050;
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / duration);
      // Fast ease-out curve for crisp hydraulic settle
      const eased = 1 - Math.pow(1 - t, 3);
      setProgress(Math.round(12 + eased * 88));
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [prefersReducedMotion]);

  const statusLabel =
    progress < 45
      ? 'Preparing site telemetry'
      : progress < 85
        ? 'Syncing heavy fleet'
        : 'Opening workspace';

  return (
    <motion.div
      key="dmc-boot-loader"
      role="status"
      aria-live="polite"
      aria-label="Loading DM Consunji, Inc."
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.24, ease: [0.16, 1, 0.3, 1] } }}
      className="fixed inset-0 z-50 bg-[#0b111b] bg-blueprint-grid text-white flex flex-col items-center justify-center px-6 overflow-hidden select-none"
    >
      {/* Subtle radial depth vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(217,119,6,0.12),transparent_58%)]"
      />

      {/* Sweeping surveyor scan beam (compositor-only translateY) */}
      {!prefersReducedMotion && (
        <motion.div
          aria-hidden="true"
          initial={{ y: '-40vh', opacity: 0 }}
          animate={{ y: '45vh', opacity: [0, 0.55, 0] }}
          transition={{ duration: 1.35, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-gradient-to-r from-transparent via-[#f59e0b]/45 to-transparent"
        />
      )}

      <div className="relative z-10 w-full max-w-xs flex flex-col items-center">
        {/* Precision Calibrated Reticle + Tower Truss Crest */}
        <div className="relative w-32 h-32 flex items-center justify-center">
          {/* Outer segmented surveyor ring */}
          <motion.svg
            viewBox="0 0 128 128"
            className="absolute inset-0 w-full h-full"
            aria-hidden="true"
            animate={prefersReducedMotion ? undefined : { rotate: 360 }}
            transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
          >
            <circle
              cx="64"
              cy="64"
              r="58"
              fill="none"
              stroke="rgba(255,255,255,0.12)"
              strokeWidth="1"
              strokeDasharray="3 6"
            />
            <circle
              cx="64"
              cy="64"
              r="58"
              fill="none"
              stroke="#f59e0b"
              strokeWidth="2"
              strokeLinecap="round"
              strokeDasharray="68 296"
            />
          </motion.svg>

          {/* Counter-rotating inner drafting caliper ring */}
          <motion.svg
            viewBox="0 0 128 128"
            className="absolute inset-0 w-full h-full"
            aria-hidden="true"
            animate={prefersReducedMotion ? undefined : { rotate: -360 }}
            transition={{ duration: 5.5, repeat: Infinity, ease: 'linear' }}
          >
            <circle
              cx="64"
              cy="64"
              r="46"
              fill="none"
              stroke="rgba(245,158,11,0.28)"
              strokeWidth="1.25"
              strokeDasharray="18 14 4 14"
            />
          </motion.svg>

          {/* Blueprint Tower Crane + Structural Steel Truss Draw-In */}
          <svg
            viewBox="0 0 80 80"
            className="w-20 h-20 relative z-10"
            aria-hidden="true"
          >
            {/* Mast & jib wireframe */}
            <motion.path
              d="M24 62V20M24 20H62M24 20L15 26M24 28L34 20M24 62H44"
              fill="none"
              stroke="rgba(255,255,255,0.85)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={prefersReducedMotion ? false : { pathLength: 0, opacity: 0.3 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            />
            {/* Hoist cable & swinging payload hook */}
            <motion.g
              initial={prefersReducedMotion ? false : { y: -6, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.55, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
            >
              <line
                x1="50"
                y1="20"
                x2="50"
                y2="40"
                stroke="#f59e0b"
                strokeWidth="1.75"
                strokeLinecap="round"
              />
              <rect
                x="44"
                y="40"
                width="12"
                height="10"
                rx="2"
                fill="#d97706"
              />
            </motion.g>
            {/* DM badge plate at mast base */}
            <motion.g
              initial={prefersReducedMotion ? false : { scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.35, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            >
              <rect x="14" y="50" width="22" height="14" rx="3" fill="#d97706" />
              <text
                x="25"
                y="60"
                textAnchor="middle"
                fill="#0b111b"
                fontSize="8.5"
                fontWeight="800"
                fontFamily="Plus Jakarta Sans, sans-serif"
              >
                DM
              </text>
            </motion.g>
          </svg>
        </div>

        {/* Brand Wordmark */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          className="mt-6 text-center"
        >
          <p className="font-display text-lg font-extrabold tracking-tight text-white">
            DM Consunji, Inc.
          </p>
          <p className="mt-1 text-xs text-white/60">
            Heavy Civil &amp; Fleet Leasing
          </p>
        </motion.div>

        {/* Calibrated Progress Rail (compositor scaleX) */}
        <div className="mt-7 w-full">
          <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
            <motion.div
              className="h-full w-full origin-left rounded-full bg-gradient-to-r from-[#d97706] to-[#fbbf24]"
              style={{ transform: `scaleX(${progress / 100})` }}
            />
          </div>

          <div className="mt-2.5 flex items-center justify-between text-[11px] text-white/60">
            <span>{statusLabel}</span>
            <span className="font-mono-num tabular-nums text-[#f59e0b] font-semibold">
              {progress}%
            </span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
