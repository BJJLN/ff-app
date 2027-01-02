import React, { useCallback, useEffect, useRef, useState } from 'react';

type IntroStage = 'iris' | 'sculpt' | 'lockup' | 'exit';

const CARDINAL_TICKS = [0, 90, 180, 270] as const;
const RING_R = 142;
const RING_C = 2 * Math.PI * RING_R;
const INNER_R = 131;
const INNER_C = 2 * Math.PI * INNER_R;

export interface StudioBassIntroProps {
  onDone: () => void;
}

export const StudioBassIntro: React.FC<StudioBassIntroProps> = ({ onDone }) => {
  const [stage, setStage] = useState<IntroStage>('iris');
  const sculptureRef = useRef<HTMLDivElement | null>(null);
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
      const quick = window.setTimeout(finish, 240);
      return () => window.clearTimeout(quick);
    }

    // Crisp 4-beat flagship launch sequence (~2.96s total, zero tap required)
    const t1 = window.setTimeout(() => setStage('sculpt'), 320);
    const t2 = window.setTimeout(() => setStage('lockup'), 1040);
    const t3 = window.setTimeout(() => setStage('exit'), 2420);
    const t4 = window.setTimeout(finish, 2960);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
    };
  }, [finish]);

  // Ultra-subtle passive optical parallax on desktop/drag
  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const el = sculptureRef.current;
    if (!el) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    const rx = Math.max(-5, Math.min(5, -ny * 10));
    const ry = Math.max(-6, Math.min(6, nx * 12));
    el.style.transform = `perspective(1200px) rotateX(${rx.toFixed(1)}deg) rotateY(${ry.toFixed(1)}deg)`;
  }, []);

  const handlePointerLeave = useCallback(() => {
    const el = sculptureRef.current;
    if (el) {
      el.style.transform = 'perspective(1200px) rotateX(0deg) rotateY(0deg)';
    }
  }, []);

  const isSculpted = stage === 'sculpt' || stage === 'lockup' || stage === 'exit';
  const isLocked = stage === 'lockup' || stage === 'exit';
  const isExiting = stage === 'exit';

  return (
    <div
      dir="ltr"
      aria-label="FFF"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`sbi-root fixed inset-0 z-[220] flex flex-col items-center justify-center overflow-hidden select-none pointer-events-auto ${
        isExiting ? 'sbi-root-exit' : ''
      }`}
    >
      {/* Pure Matte Obsidian Canvas + Overhead Studio Soft-Box Rim */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 sbi-canvas" />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 sbi-softbox ${isSculpted ? 'is-on' : ''}`}
      />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 sbi-grain" />

      {/* Cinema Matte Aperture Curtains */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 h-1/2 sbi-curtain sbi-curtain-top ${
          isSculpted ? 'is-open' : ''
        }`}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 bottom-0 h-1/2 sbi-curtain sbi-curtain-bottom ${
          isSculpted ? 'is-open' : ''
        }`}
      />

      {/* Opening Precision Titanium Light Blade */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-px ${
          stage === 'iris' ? 'sbi-blade-in' : 'sbi-blade-out'
        }`}
      />

      {/* Center Monolithic Sculpture Stage */}
      <div
        ref={sculptureRef}
        className={`relative z-10 flex flex-col items-center justify-center transition-transform duration-300 ease-out will-change-transform ${
          isExiting ? 'sbi-exit-motion' : ''
        }`}
      >
        {/* Mascot + Machined Titanium Lens Barrel Ring */}
        <div className="relative w-[292px] h-[292px] sm:w-[348px] sm:h-[348px] flex items-center justify-center">
          {/* Machined Optical Ring SVG */}
          <svg
            viewBox="0 0 320 320"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
          >
            <defs>
              <linearGradient id="sbiChromeBezel" x1="12%" y1="0%" x2="88%" y2="100%">
                <stop offset="0%" stopColor="rgba(255,255,255,0.88)" />
                <stop offset="35%" stopColor="rgba(196,200,210,0.48)" />
                <stop offset="68%" stopColor="rgba(110,114,126,0.18)" />
                <stop offset="100%" stopColor="rgba(244,246,250,0.72)" />
              </linearGradient>
              <linearGradient id="sbiLensSweep" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="rgba(255,255,255,0)" />
                <stop offset="52%" stopColor="rgba(255,255,255,0.62)" />
                <stop offset="100%" stopColor="rgba(255,255,255,0)" />
              </linearGradient>
            </defs>

            {/* Cardinal Micro-Notches (0 / 90 / 180 / 270) */}
            <g className={`transition-opacity duration-700 ${isSculpted ? 'opacity-100' : 'opacity-0'}`}>
              {CARDINAL_TICKS.map((deg) => (
                <line
                  key={deg}
                  x1="160"
                  y1="8"
                  x2="160"
                  y2="16"
                  stroke="rgba(255,255,255,0.48)"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                  transform={`rotate(${deg} 160 160)`}
                />
              ))}
            </g>

            {/* Subtle Inner Reference Hairline */}
            <circle
              cx="160"
              cy="160"
              r={INNER_R}
              fill="none"
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="0.75"
              className={`transition-opacity duration-700 ${isSculpted ? 'opacity-100' : 'opacity-0'}`}
            />

            {/* Primary Drawn Brushed-Titanium Bezel */}
            <circle
              cx="160"
              cy="160"
              r={RING_R}
              fill="none"
              stroke="url(#sbiChromeBezel)"
              strokeWidth="1.25"
              strokeLinecap="round"
              strokeDasharray={RING_C}
              strokeDashoffset={isSculpted ? 0 : RING_C}
              transform="rotate(-90 160 160)"
              className="sbi-ring-draw"
            />

            {/* Single Whisper-Thin Optical Highlight Arc gliding along the rim */}
            {isSculpted && !isExiting && (
              <g className="sbi-rim-glint-spin">
                <circle
                  cx="160"
                  cy="160"
                  r={RING_R}
                  fill="none"
                  stroke="url(#sbiLensSweep)"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeDasharray={`${RING_C * 0.16} ${RING_C}`}
                />
                <circle
                  cx="160"
                  cy="160"
                  r={INNER_R}
                  fill="none"
                  stroke="rgba(255,255,255,0.22)"
                  strokeWidth="0.9"
                  strokeLinecap="round"
                  strokeDasharray={`${INNER_C * 0.1} ${INNER_C}`}
                  transform="rotate(180 160 160)"
                />
              </g>
            )}
          </svg>

          {/* Clean Expanding Exit Aperture Ring */}
          {isExiting && <span aria-hidden="true" className="pointer-events-none sbi-exit-ring" />}

          {/* Mascot Sculpture + Grounded Reflection + Contact Shadow */}
          <div
            className={`relative w-[244px] h-[244px] sm:w-[292px] sm:h-[292px] flex items-center justify-center ${
              !isSculpted
                ? 'opacity-0 scale-[0.88] translate-y-5'
                : isLocked
                  ? 'sbi-mascot-poise'
                  : 'sbi-mascot-enter'
            }`}
          >
            {/* Subtle Floor Horizon Reflection Line Right Beneath Feet */}
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute left-[12%] right-[12%] top-[72.6%] h-px sbi-stage-line ${
                isSculpted ? 'is-on' : ''
              }`}
            />

            {/* Grounded Elliptical Contact Shadow Under Mascot Feet */}
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute left-[24%] right-[24%] top-[70.2%] h-[10%] sbi-contact-shadow ${
                isSculpted ? 'is-on' : ''
              }`}
            />

            {/* Minimal Stereo Acoustic Arcs Aligned Directly on Both Silver Earcups */}
            {isSculpted && !isExiting && (
              <div aria-hidden="true" className="pointer-events-none absolute inset-0">
                <span className="sbi-stereo-arc is-left" />
                <span className="sbi-stereo-arc is-right" />
              </div>
            )}

            {/* Real High-Res App Mascot */}
            <img
              src="/pwa-512x512.png"
              alt="FFF"
              draggable={false}
              className="relative z-10 w-full h-full object-contain sbi-mascot-img"
            />

            {/* Crisp Mirror Reflection Kissing the Exact Base of the Feet */}
            <img
              src="/pwa-512x512.png"
              alt=""
              aria-hidden="true"
              draggable={false}
              className="pointer-events-none absolute inset-0 w-full h-full object-contain sbi-mascot-mirror"
            />

            {/* Subtle Diagonal Liquid-Chrome Specular Sweep Across Headphones & Visor */}
            {isSculpted && !isExiting && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-full"
              >
                <span className="sbi-chrome-sheen" />
              </div>
            )}

            {/* Razor-Sharp 4-Point Specular Star Struck on the Tilted Chrome Crown Peak */}
            {isSculpted && !isExiting && (
              <svg
                viewBox="0 0 40 40"
                aria-hidden="true"
                className="pointer-events-none absolute z-30 top-[20%] right-[22%] w-9 h-9 sbi-crown-glint"
              >
                <path
                  d="M20 0 L21.7 18.3 L40 20 L21.7 21.7 L20 40 L18.3 21.7 L0 20 L18.3 18.3 Z"
                  fill="#FFFFFF"
                />
              </svg>
            )}
          </div>
        </div>

        {/* Pure Monolithic Brand Mark — Zero Subtitle, Zero Clutter */}
        <h1
          className={`mt-3 font-['Changa','Alexandria',sans-serif] text-[52px] sm:text-[62px] font-extrabold leading-none flex items-center justify-center ${
            isLocked ? 'is-locked' : ''
          }`}
        >
          <span className={`inline-block overflow-hidden px-1.5 ${isSculpted ? 'sbi-f-left' : 'opacity-0'}`}>
            <span className="sbi-titanium-glyph">F</span>
          </span>
          <span className={`inline-block overflow-hidden px-1.5 ${isSculpted ? 'sbi-f-center' : 'opacity-0'}`}>
            <span className="sbi-titanium-glyph">F</span>
          </span>
          <span className={`inline-block overflow-hidden px-1.5 ${isSculpted ? 'sbi-f-right' : 'opacity-0'}`}>
            <span className="sbi-titanium-glyph">F</span>
          </span>
        </h1>
      </div>
    </div>
  );
};
