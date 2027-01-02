import React, { useCallback, useEffect, useRef, useState } from 'react';

type IntroStage = 'aperture' | 'reveal' | 'showcase' | 'exit';

const DIAL_TICKS = Array.from({ length: 36 }, (_, i) => {
  const angle = i * 10;
  const isMajor = i % 3 === 0;
  return { id: i, angle, isMajor };
});

const STARLIGHT_MOTES = [
  { id: 1, x: '12%', y: '18%', size: 2, delay: '0.1s', dur: '3.2s' },
  { id: 2, x: '24%', y: '12%', size: 1.5, delay: '0.5s', dur: '2.8s' },
  { id: 3, x: '78%', y: '16%', size: 2, delay: '0.2s', dur: '3.4s' },
  { id: 4, x: '86%', y: '28%', size: 1.5, delay: '0.7s', dur: '2.9s' },
  { id: 5, x: '10%', y: '44%', size: 1.5, delay: '0.4s', dur: '3.1s' },
  { id: 6, x: '91%', y: '48%', size: 2, delay: '0.3s', dur: '3.3s' },
  { id: 7, x: '16%', y: '72%', size: 2, delay: '0.6s', dur: '3.0s' },
  { id: 8, x: '83%', y: '74%', size: 1.5, delay: '0.2s', dur: '2.7s' },
  { id: 9, x: '30%', y: '84%', size: 1.5, delay: '0.8s', dur: '3.2s' },
  { id: 10, x: '70%', y: '86%', size: 2, delay: '0.5s', dur: '3.1s' },
  { id: 11, x: '42%', y: '10%', size: 1.5, delay: '0.3s', dur: '2.9s' },
  { id: 12, x: '60%', y: '11%', size: 1.5, delay: '0.6s', dur: '3.4s' },
  { id: 13, x: '20%', y: '30%', size: 1.5, delay: '0.9s', dur: '2.8s' },
  { id: 14, x: '80%', y: '36%', size: 1.5, delay: '0.4s', dur: '3.0s' },
  { id: 15, x: '14%', y: '58%', size: 2, delay: '0.7s', dur: '3.5s' },
  { id: 16, x: '88%', y: '62%', size: 1.5, delay: '0.1s', dur: '2.9s' },
] as const;

const RING_RADIUS = 136;
const RING_CIRC = 2 * Math.PI * RING_RADIUS;

export interface StudioBassIntroProps {
  onDone: () => void;
}

export const StudioBassIntro: React.FC<StudioBassIntroProps> = ({ onDone }) => {
  const [stage, setStage] = useState<IntroStage>('aperture');
  const tiltRef = useRef<HTMLDivElement | null>(null);
  const doneCalledRef = useRef(false);

  const finish = useCallback(() => {
    if (doneCalledRef.current) return;
    doneCalledRef.current = true;
    onDone();
  }, [onDone]);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      const quick = window.setTimeout(finish, 260);
      return () => window.clearTimeout(quick);
    }

    const t1 = window.setTimeout(() => setStage('reveal'), 340);
    const t2 = window.setTimeout(() => setStage('showcase'), 1120);
    const t3 = window.setTimeout(() => setStage('exit'), 2520);
    const t4 = window.setTimeout(finish, 3060);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
    };
  }, [finish]);

  // Subtle luxury parallax if user moves cursor/finger while watching
  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const el = tiltRef.current;
    if (!el) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    const rx = Math.max(-7, Math.min(7, -ny * 14));
    const ry = Math.max(-8, Math.min(8, nx * 16));
    el.style.transform = `perspective(1000px) rotateX(${rx.toFixed(1)}deg) rotateY(${ry.toFixed(1)}deg)`;
  }, []);

  const handlePointerLeave = useCallback(() => {
    const el = tiltRef.current;
    if (el) {
      el.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg)';
    }
  }, []);

  const isVisible = stage === 'reveal' || stage === 'showcase' || stage === 'exit';
  const isShowcase = stage === 'showcase';
  const isExiting = stage === 'exit';

  return (
    <div
      dir="rtl"
      aria-label="افتتاحية تطبيق FFF"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`sbi-root fixed inset-0 z-[220] flex flex-col items-center justify-center overflow-hidden select-none pointer-events-auto ${
        isExiting ? 'sbi-root-exit' : ''
      }`}
    >
      {/* Rich Obsidian Studio Radial Backdrop (zero heavy blur) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 sbi-backdrop" />

      {/* Subtle Starlight Dust Motes */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {STARLIGHT_MOTES.map((m) => (
          <span
            key={m.id}
            className="sbi-mote"
            style={
              {
                left: m.x,
                top: m.y,
                width: `${m.size}px`,
                height: `${m.size}px`,
                '--mote-delay': m.delay,
                '--mote-dur': m.dur,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      {/* Architectural Corner Hairline Brackets */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-5 sm:inset-7 transition-opacity duration-700 ${
          isVisible && !isExiting ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <span className="sbi-corner sbi-corner-tl" />
        <span className="sbi-corner sbi-corner-tr" />
        <span className="sbi-corner sbi-corner-bl" />
        <span className="sbi-corner sbi-corner-br" />
      </div>

      {/* Opening Symmetric Horizon Hairline */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute left-0 right-0 top-1/2 -translate-y-1/2 h-px ${
          stage === 'aperture' ? 'sbi-horizon-draw' : 'sbi-horizon-clear'
        }`}
      />

      {/* Precision Acoustic Backdrop Rings */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute flex items-center justify-center transition-opacity duration-700 ${
          isVisible ? (isExiting ? 'opacity-0 scale-110' : 'opacity-100 scale-100') : 'opacity-0 scale-90'
        }`}
      >
        <div className="w-[330px] h-[330px] sm:w-[400px] sm:h-[400px] rounded-full border border-white/[0.04]" />
        <div className="absolute w-[440px] h-[440px] sm:w-[540px] sm:h-[540px] rounded-full border border-white/[0.025]" />
      </div>

      {/* Center Luxury Medallion & Typography */}
      <div
        ref={tiltRef}
        className={`relative z-10 flex flex-col items-center justify-center transition-transform duration-300 ease-out will-change-transform ${
          isExiting ? 'sbi-stage-exit' : ''
        }`}
      >
        {/* Medallion Frame Container */}
        <div className="relative w-[264px] h-[264px] sm:w-[306px] sm:h-[306px] flex items-center justify-center">
          {/* Rotating Precision Chronometer Tick Ring + Drawn Bezel */}
          <svg
            viewBox="0 0 300 300"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 w-full h-full"
          >
            <defs>
              <linearGradient id="sbiLuxBezel" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="rgba(255,255,255,0.82)" />
                <stop offset="32%" stopColor="rgba(232,213,168,0.68)" />
                <stop offset="68%" stopColor="rgba(161,161,176,0.34)" />
                <stop offset="100%" stopColor="rgba(255,255,255,0.72)" />
              </linearGradient>
              <linearGradient id="sbiInnerRim" x1="100%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="rgba(232,213,168,0.38)" />
                <stop offset="50%" stopColor="rgba(255,255,255,0.08)" />
                <stop offset="100%" stopColor="rgba(255,255,255,0.32)" />
              </linearGradient>
            </defs>

            {/* Outer delicate precision dial ticks */}
            <g className={`sbi-dial-spin ${isVisible ? 'opacity-100' : 'opacity-0'}`}>
              {DIAL_TICKS.map((t) => (
                <line
                  key={t.id}
                  x1="150"
                  y1={t.isMajor ? 6 : 9}
                  x2="150"
                  y2={t.isMajor ? 15 : 13}
                  stroke={t.isMajor ? 'rgba(232,213,168,0.5)' : 'rgba(255,255,255,0.22)'}
                  strokeWidth={t.isMajor ? '1.3' : '0.8'}
                  strokeLinecap="round"
                  transform={`rotate(${t.angle} 150 150)`}
                />
              ))}
            </g>

            {/* Subtle inner reference ring */}
            <circle
              cx="150"
              cy="150"
              r="125"
              fill="none"
              stroke="url(#sbiInnerRim)"
              strokeWidth="0.9"
              className={`transition-opacity duration-700 ${isVisible ? 'opacity-100' : 'opacity-0'}`}
            />

            {/* Main drawn platinum-champagne bezel ring */}
            <circle
              cx="150"
              cy="150"
              r={RING_RADIUS}
              fill="none"
              stroke="url(#sbiLuxBezel)"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeDasharray={RING_CIRC}
              strokeDashoffset={isVisible ? 0 : RING_CIRC}
              transform="rotate(-90 150 150)"
              className="sbi-bezel-draw"
            />
          </svg>

          {/* Orbiting precision pearl star along bezel */}
          {isVisible && !isExiting && (
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 sbi-orbit">
              <span className="sbi-orbit-star" />
            </div>
          )}

          {/* Twin soft acoustic earcup arcs */}
          {(isVisible) && (
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <span className="sbi-acoustic-arc is-left" />
              <span className="sbi-acoustic-arc is-right" />
            </div>
          )}

          {/* Soft concentric exit wave */}
          {isExiting && (
            <span aria-hidden="true" className="pointer-events-none sbi-exit-halo" />
          )}

          {/* Real App Mascot (pwa-512x512.png) */}
          <div
            className={`relative w-[206px] h-[206px] sm:w-[238px] sm:h-[238px] flex items-center justify-center ${
              !isVisible
                ? 'opacity-0 scale-90 translate-y-5'
                : isShowcase || isExiting
                  ? 'sbi-mascot-lux-settled'
                  : 'sbi-mascot-lux-in'
            }`}
          >
            <img
              src="/pwa-512x512.png"
              alt="FFF"
              draggable={false}
              className="w-full h-full object-contain sbi-mascot-img"
            />

            {/* Diagonal silky specular sheen sweeping across headphones & visor */}
            {isVisible && !isExiting && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-hidden rounded-full"
              >
                <span className="sbi-lux-sheen" />
              </div>
            )}

            {/* Signature 4-point star glint directly on the tilted chrome crown (top-right) */}
            {isVisible && !isExiting && (
              <svg
                viewBox="0 0 36 36"
                aria-hidden="true"
                className="pointer-events-none absolute top-[18%] right-[20%] w-8 h-8 sbi-crown-star"
              >
                <path
                  d="M18 0 L20.4 15.6 L36 18 L20.4 20.4 L18 36 L15.6 20.4 L0 18 L15.6 15.6 Z"
                  fill="#FFF8E7"
                />
              </svg>
            )}
          </div>
        </div>

        {/* Minimal Studio Equalizer + Brushed Metallic Wordmark + Refined Subtitle */}
        <div
          className={`mt-5 flex flex-col items-center ${
            !isVisible ? 'opacity-0 translate-y-4' : 'sbi-lux-copy-in'
          }`}
        >
          {/* 7-Bar Brushed Platinum Equalizer */}
          <div className="flex items-center gap-[5px] h-4 mb-3.5" aria-hidden="true">
            {[0, 1, 2, 3, 4, 5, 6].map((idx) => (
              <span key={idx} className={`sbi-lux-eq sbi-lux-eq-${idx}`} />
            ))}
          </div>

          {/* Wide-tracked Metallic Wordmark with traveling shine */}
          <div className="relative overflow-hidden px-2">
            <h1 className="sbi-lux-wordmark text-[38px] sm:text-[44px] font-black tracking-[0.34em] leading-none ps-[0.34em]">
              FFF
            </h1>
          </div>

          {/* Ornamental Hairline Divider */}
          <div className="mt-3 mb-2.5 flex items-center gap-2.5" aria-hidden="true">
            <span className="sbi-div-line is-start" />
            <span className="w-1.5 h-1.5 rotate-45 bg-[#E8D5A8]/80" />
            <span className="sbi-div-line is-end" />
          </div>

          {/* Subtle Arabic Luxury Tagline */}
          <p className="text-[11.5px] font-bold tracking-[0.12em] text-[#D8D8E2]/70">
            منصة الصوت الفاخرة
          </p>

          {/* Hairline Automatic Entry Progress Track */}
          <div
            aria-hidden="true"
            className="mt-5 w-36 h-[1.5px] rounded-full bg-white/[0.08] overflow-hidden"
          >
            <div className="h-full rounded-full sbi-auto-progress" />
          </div>
        </div>
      </div>
    </div>
  );
};
