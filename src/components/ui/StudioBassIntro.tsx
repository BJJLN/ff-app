import React, { useCallback, useEffect, useRef, useState } from 'react';
import { hapticLight } from '../../utils/haptics';

type IntroPhase = 'ignite' | 'drop' | 'live' | 'exit';

const SPARK_COUNT = 14;
const SPARKS = Array.from({ length: SPARK_COUNT }, (_, idx) => {
  const angle = (idx / SPARK_COUNT) * Math.PI * 2 + (idx % 2 === 0 ? 0.14 : -0.1);
  const dist = idx % 3 === 0 ? 156 : idx % 2 === 0 ? 128 : 104;
  return {
    id: idx,
    tx: `${Math.round(Math.cos(angle) * dist)}px`,
    ty: `${Math.round(Math.sin(angle) * dist)}px`,
    rot: `${Math.round((angle * 180) / Math.PI)}deg`,
    len: idx % 3 === 0 ? 20 : idx % 2 === 0 ? 14 : 10,
    delay: `${(idx % 5) * 28}ms`,
  };
});

function playSubBassPulse(kind: 'tap' | 'drop'): void {
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    // Deep sub-bass punch
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    if (kind === 'drop') {
      osc.frequency.setValueAtTime(118, now);
      osc.frequency.exponentialRampToValueAtTime(34, now + 0.34);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.22, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    } else {
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.24);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.24, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    }
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.45);

    // Crisp metallic click transient
    const click = ctx.createOscillator();
    const clickGain = ctx.createGain();
    click.type = 'triangle';
    click.frequency.setValueAtTime(kind === 'drop' ? 640 : 980, now);
    click.frequency.exponentialRampToValueAtTime(140, now + 0.06);
    clickGain.gain.setValueAtTime(0.001, now);
    clickGain.gain.linearRampToValueAtTime(0.09, now + 0.005);
    clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    click.connect(clickGain);
    clickGain.connect(ctx.destination);
    click.start(now);
    click.stop(now + 0.08);

    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 520);
  } catch {
    // Ignore audio errors on restricted devices
  }
}

export interface StudioBassIntroProps {
  onDone: () => void;
}

export const StudioBassIntro: React.FC<StudioBassIntroProps> = ({ onDone }) => {
  const [phase, setPhase] = useState<IntroPhase>('ignite');
  const [burstSeq, setBurstSeq] = useState(0);
  const tiltRef = useRef<HTMLDivElement | null>(null);
  const glareRef = useRef<HTMLDivElement | null>(null);
  const exitingRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const triggerExit = useCallback(
    (fromUser: boolean) => {
      if (exitingRef.current) return;
      exitingRef.current = true;
      clearTimers();

      if (fromUser) {
        hapticLight();
        try {
          if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
            navigator.vibrate([12, 18, 28]);
          }
        } catch {
          // Silent no-op
        }
        playSubBassPulse('tap');
        setBurstSeq((s) => s + 1);
      }

      setPhase('exit');
      const doneId = window.setTimeout(() => {
        onDone();
      }, 480);
      timersRef.current.push(doneId);
    },
    [onDone],
  );

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      const quickId = window.setTimeout(onDone, 220);
      return () => window.clearTimeout(quickId);
    }

    const tDrop = window.setTimeout(() => {
      setPhase('drop');
      setBurstSeq(1);
      try {
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate([16, 16, 26]);
        }
      } catch {
        // Silent no-op
      }
    }, 240);

    const tLive = window.setTimeout(() => {
      setPhase((prev) => (prev === 'exit' ? 'exit' : 'live'));
    }, 920);

    const tAutoExit = window.setTimeout(() => {
      triggerExit(false);
    }, 3100);

    timersRef.current = [tDrop, tLive, tAutoExit];
    return () => {
      clearTimers();
    };
  }, [onDone, triggerExit]);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (exitingRef.current) return;
    const el = tiltRef.current;
    if (!el) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    const rx = Math.max(-14, Math.min(14, -ny * 26));
    const ry = Math.max(-16, Math.min(16, nx * 28));
    el.style.transform = `perspective(900px) rotateX(${rx.toFixed(1)}deg) rotateY(${ry.toFixed(1)}deg) scale3d(1.03, 1.03, 1)`;

    const glare = glareRef.current;
    if (glare) {
      const gx = (nx + 0.5) * 100;
      const gy = (ny + 0.5) * 100;
      glare.style.background = `radial-gradient(circle at ${gx.toFixed(0)}% ${gy.toFixed(0)}%, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.06) 28%, transparent 62%)`;
      glare.style.opacity = '1';
    }
  }, []);

  const handlePointerLeave = useCallback(() => {
    const el = tiltRef.current;
    if (el && !exitingRef.current) {
      el.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
    }
    const glare = glareRef.current;
    if (glare) {
      glare.style.opacity = '0';
    }
  }, []);

  const handleTap = useCallback(() => {
    if (phase === 'ignite') return;
    triggerExit(true);
  }, [phase, triggerExit]);

  const isDropped = phase === 'drop' || phase === 'live' || phase === 'exit';
  const isLive = phase === 'live';
  const isExiting = phase === 'exit';

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="دخول تطبيق FFF"
      dir="rtl"
      onClick={handleTap}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleTap();
        }
      }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`sbi-root fixed inset-0 z-[220] flex flex-col items-center justify-center overflow-hidden select-none touch-none cursor-pointer ${
        phase === 'drop' ? 'sbi-camera-shake' : ''
      } ${isExiting ? 'sbi-root-exit' : ''}`}
    >
      {/* Pure obsidian vignette backdrop (zero heavy blur for cool mobile GPU) */}
      <div className="pointer-events-none absolute inset-0 sbi-backdrop" />

      {/* Phase 1: Horizontal razor-thin chrome ignition laser */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute left-0 right-0 top-1/2 -translate-y-1/2 h-[2px] ${
          phase === 'ignite' ? 'sbi-laser-on' : 'sbi-laser-fade'
        }`}
      />

      {/* Phase 2+: Impact flash burst */}
      {burstSeq > 0 && (
        <div key={`flash-${burstSeq}`} aria-hidden="true" className="pointer-events-none sbi-flash" />
      )}

      {/* Center Stage */}
      <div className="relative flex flex-col items-center justify-center">
        {/* Dual Shockwave Rings & Radial Chrome Sparks anchored behind mascot */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden="true">
          {burstSeq > 0 && (
            <>
              <span key={`r1-${burstSeq}`} className="sbi-ring sbi-ring-primary" />
              <span key={`r2-${burstSeq}`} className="sbi-ring sbi-ring-secondary" />
              <div key={`sparks-${burstSeq}`} className="relative w-0 h-0">
                {SPARKS.map((sp) => (
                  <span
                    key={sp.id}
                    className="sbi-spark"
                    style={
                      {
                        '--sbi-tx': sp.tx,
                        '--sbi-ty': sp.ty,
                        '--sbi-rot': sp.rot,
                        '--sbi-delay': sp.delay,
                        width: `${sp.len}px`,
                      } as React.CSSProperties
                    }
                  />
                ))}
              </div>
            </>
          )}
          {isExiting && <span className="sbi-iris-ring" />}
        </div>

        {/* 3D Interactive Tilt Wrapper */}
        <div
          ref={tiltRef}
          className="relative transition-transform duration-200 ease-out will-change-transform"
        >
          <div
            className={`relative w-[228px] h-[228px] sm:w-[268px] sm:h-[268px] flex items-center justify-center ${
              !isDropped
                ? 'opacity-0 scale-125 -translate-y-14'
                : isExiting
                  ? 'sbi-mascot-exit'
                  : phase === 'drop'
                    ? 'sbi-mascot-drop'
                    : 'sbi-mascot-idle'
            }`}
          >
            {/* Feathered mascot image blends seamlessly into obsidian void */}
            <img
              src="/pwa-512x512.png"
              alt="FFF"
              draggable={false}
              className="w-full h-full object-contain sbi-mascot-img"
            />

            {/* Dynamic specular chrome sheen tracking user pointer */}
            <div
              ref={glareRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-full opacity-0 transition-opacity duration-200 mix-blend-screen"
            />

            {/* Automated diagonal chrome light sweep across crown & visor */}
            {(isLive || phase === 'drop') && !isExiting && (
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-full">
                <span className="sbi-sheen" />
              </div>
            )}
          </div>
        </div>

        {/* Brand Wordmark + Live Studio Equalizer */}
        <div
          className={`mt-3 flex flex-col items-center gap-3 ${
            !isDropped ? 'opacity-0 translate-y-4' : isExiting ? 'sbi-copy-exit' : 'sbi-copy-in'
          }`}
        >
          <div className="flex items-center gap-1 h-4" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((bar) => (
              <span
                key={bar}
                className={`sbi-eq-bar sbi-eq-${bar} ${isExiting ? 'sbi-eq-boost' : ''}`}
              />
            ))}
          </div>

          <h1 className="sbi-wordmark text-[34px] sm:text-[40px] font-black tracking-[0.26em] leading-none ps-[0.26em]">
            FFF
          </h1>

          <span className="sbi-tap-hint text-[11.5px] font-bold tracking-[0.14em] text-white/55">
            المس للدخول
          </span>
        </div>
      </div>
    </div>
  );
};
