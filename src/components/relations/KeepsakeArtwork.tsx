import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { KeepsakeDefinition, keepsakeEvolutionTier } from '../../types/app';
import bagRubyImg from '../../assets/images/ks_bag_royal_ruby_1798750969149.jpg';
import bagCrystalImg from '../../assets/images/ks_bag_celestial_crystal_1798750967430.jpg';
import bagOceanPearlImg from '../../assets/images/ks_bag_ocean_pearl_1798751304505.jpg';
import bagVintageClockImg from '../../assets/images/ks_bag_vintage_clock_1798751304003.jpg';
import ringCrownImg from '../../assets/images/ks_ring_winged_crown_1798750969362.jpg';
import ringRoseImg from '../../assets/images/ks_ring_crimson_rose_1798750968613.jpg';
import ringLionImg from '../../assets/images/ks_ring_golden_lion_1798751306118.jpg';
import ringFloralCrystalImg from '../../assets/images/ks_ring_floral_crystal_1798751305743.jpg';
import watchGoldImg from '../../assets/images/ks_watch_celestial_gold_1798750971181.jpg';
import watchPocketImg from '../../assets/images/ks_watch_pocket_dragon_1798751306304.jpg';
import flowerBloomImg from '../../assets/images/ks_flower_crystal_bloom_1798750971926.jpg';
import flowerLotusImg from '../../assets/images/ks_flower_golden_lotus_1798751306495.jpg';

interface KeepsakeVisualSpec {
  src: string;
  /** Gentle color/crispness filter applied on the photorealistic render */
  filter?: string;
  /** Targeted jewel/petal tint overlay preserving 24k gold highlights & diamond sparkle */
  tintHex?: string;
  /** Opacity of the targeted mix-blend-color tint (0..0.9) */
  tintOpacity?: number;
  /** Radial tint position matching the focal gem/body */
  tintCenter?: string;
  /** Radial fade radius (percent) so tint stays focused on the centerpiece */
  tintRadius?: number;
  /** Slight scale to balance framing cleanly */
  scale?: number;
}

/**
 * 12 distinct razor-sharp photorealistic 3D studio renders mapped across all 29 keepsakes:
 * - Bags: 4/4 100% unique silhouettes (seashell clutch, quilted satin, vintage clock trunk, crystal orbital)
 * - Rings: 4 distinct silhouettes alternating cleanly (lion signet, winged crown, gothic rose, floral wreath)
 * - Watches: 2 distinct silhouettes alternating cleanly (open dragon pocket watch, skeleton tourbillon wristwatch)
 * - Flowers: 2 distinct silhouettes alternating cleanly (sculptural glass lotus, crystal-velvet rose bouquet)
 */
const VARIANT_VISUALS: Record<string, KeepsakeVisualSpec> = {
  // Starter bond keepsake
  starter_locket: {
    src: flowerLotusImg,
    filter: 'contrast(1.06) brightness(1.04) saturate(1.08)',
    scale: 1.03,
  },

  // 1. Bags (حقيبة) — 4/4 completely unique shapes!
  pearl_white: {
    src: bagOceanPearlImg,
    filter: 'contrast(1.05) brightness(1.03) saturate(1.06)',
    scale: 1.04,
  },
  crystal_gold: {
    src: bagRubyImg,
    tintHex: '#F59E0B',
    tintOpacity: 0.42,
    tintCenter: '50% 56%',
    tintRadius: 72,
    filter: 'contrast(1.06) brightness(1.06) saturate(1.08)',
    scale: 1.04,
  },
  classic_brown: {
    src: bagVintageClockImg,
    filter: 'contrast(1.07) brightness(1.04) saturate(1.05)',
    scale: 1.03,
  },
  sapphire_night: {
    src: bagCrystalImg,
    filter: 'contrast(1.06) brightness(1.04) saturate(1.1)',
    scale: 1.03,
  },

  // 2. Flowers (زهرة) — alternating glass lotus & crystal-velvet rose bouquet
  sunflower: {
    src: flowerBloomImg,
    tintHex: '#FBBF24',
    tintOpacity: 0.72,
    tintCenter: '50% 44%',
    tintRadius: 70,
    filter: 'contrast(1.06) brightness(1.06) saturate(1.2)',
    scale: 1.04,
  },
  crimson_rose: {
    src: flowerBloomImg,
    tintHex: '#E11D48',
    tintOpacity: 0.68,
    tintCenter: '50% 44%',
    tintRadius: 72,
    filter: 'contrast(1.08) brightness(0.98) saturate(1.22)',
    scale: 1.04,
  },
  white_lily: {
    src: flowerLotusImg,
    filter: 'contrast(1.07) saturate(0.24) brightness(1.12)',
    scale: 1.03,
  },
  peach_rose: {
    src: flowerBloomImg,
    tintHex: '#FB923C',
    tintOpacity: 0.62,
    tintCenter: '50% 44%',
    tintRadius: 70,
    filter: 'contrast(1.06) brightness(1.05) saturate(1.12)',
    scale: 1.04,
  },
  dandelion: {
    src: flowerLotusImg,
    tintHex: '#93C5FD',
    tintOpacity: 0.42,
    tintCenter: '50% 48%',
    tintRadius: 72,
    filter: 'contrast(1.06) saturate(0.45) brightness(1.1)',
    scale: 1.03,
  },
  sakura: {
    src: flowerBloomImg,
    filter: 'contrast(1.06) brightness(1.04) saturate(1.08)',
    scale: 1.04,
  },
  bouquet: {
    src: flowerBloomImg,
    tintHex: '#F43F5E',
    tintOpacity: 0.46,
    tintCenter: '50% 44%',
    tintRadius: 70,
    filter: 'contrast(1.07) brightness(1.03) saturate(1.18)',
    scale: 1.04,
  },
  orchid: {
    src: flowerLotusImg,
    tintHex: '#A855F7',
    tintOpacity: 0.68,
    tintCenter: '50% 46%',
    tintRadius: 70,
    filter: 'contrast(1.06) brightness(1.03) saturate(1.16)',
    scale: 1.03,
  },
  lotus: {
    src: flowerLotusImg,
    filter: 'contrast(1.06) brightness(1.04) saturate(1.12)',
    scale: 1.03,
  },
  lavender: {
    src: flowerBloomImg,
    tintHex: '#8B5CF6',
    tintOpacity: 0.72,
    tintCenter: '50% 44%',
    tintRadius: 72,
    filter: 'contrast(1.06) brightness(1.02) saturate(1.14)',
    scale: 1.04,
  },

  // 3. Rings (خاتم) — 4 distinct shapes alternating cleanly!
  phoenix_ring: {
    src: ringLionImg,
    filter: 'contrast(1.07) brightness(1.05) saturate(1.12)',
    scale: 1.03,
  },
  pink_diamond_ring: {
    src: ringCrownImg,
    filter: 'contrast(1.06) brightness(1.04) saturate(1.08)',
    scale: 1.03,
  },
  amber_ring: {
    src: ringRoseImg,
    tintHex: '#F59E0B',
    tintOpacity: 0.66,
    tintCenter: '50% 38%',
    tintRadius: 68,
    filter: 'contrast(1.06) brightness(1.05) saturate(1.14)',
    scale: 1.03,
  },
  wings_ring: {
    src: ringRoseImg,
    filter: 'contrast(1.07) brightness(1.05) saturate(1.1)',
    scale: 1.03,
  },
  emerald_ring: {
    src: ringCrownImg,
    tintHex: '#10B981',
    tintOpacity: 0.86,
    tintCenter: '50% 36%',
    tintRadius: 50,
    filter: 'contrast(1.07) brightness(1.04) saturate(1.1)',
    scale: 1.03,
  },
  galaxy_ring: {
    src: ringFloralCrystalImg,
    filter: 'contrast(1.07) brightness(1.04) saturate(1.12)',
    scale: 1.02,
  },
  citrine_ring: {
    src: ringLionImg,
    tintHex: '#FACC15',
    tintOpacity: 0.56,
    tintCenter: '50% 36%',
    tintRadius: 68,
    filter: 'contrast(1.06) brightness(1.08) saturate(1.15)',
    scale: 1.03,
  },
  butterfly_ring: {
    src: ringFloralCrystalImg,
    tintHex: '#A855F7',
    tintOpacity: 0.68,
    tintCenter: '50% 42%',
    tintRadius: 72,
    filter: 'contrast(1.06) brightness(1.04) saturate(1.16)',
    scale: 1.02,
  },

  // 4. Watches (ساعة) — alternating open dragon pocket watch & skeleton tourbillon wristwatch!
  dragon_watch: {
    src: watchPocketImg,
    filter: 'contrast(1.07) brightness(1.04) saturate(1.1)',
    scale: 1.03,
  },
  moon_watch: {
    src: watchGoldImg,
    tintHex: '#8B5CF6',
    tintOpacity: 0.64,
    tintCenter: '50% 46%',
    tintRadius: 56,
    filter: 'contrast(1.06) brightness(1.02) saturate(1.12)',
    scale: 1.03,
  },
  emerald_watch: {
    src: watchPocketImg,
    tintHex: '#10B981',
    tintOpacity: 0.72,
    tintCenter: '52% 54%',
    tintRadius: 54,
    filter: 'contrast(1.06) brightness(1.04) saturate(1.12)',
    scale: 1.03,
  },
  pearl_watch: {
    src: watchGoldImg,
    tintHex: '#FEF3C7',
    tintOpacity: 0.52,
    tintCenter: '50% 46%',
    tintRadius: 54,
    filter: 'contrast(1.06) brightness(1.07) saturate(0.88)',
    scale: 1.03,
  },
  butterfly_watch: {
    src: watchPocketImg,
    tintHex: '#C084FC',
    tintOpacity: 0.7,
    tintCenter: '52% 54%',
    tintRadius: 58,
    filter: 'contrast(1.06) brightness(1.04) saturate(1.14)',
    scale: 1.03,
  },
  rose_watch: {
    src: watchGoldImg,
    tintHex: '#F472B6',
    tintOpacity: 0.68,
    tintCenter: '50% 46%',
    tintRadius: 56,
    filter: 'contrast(1.06) brightness(1.05) saturate(1.14)',
    scale: 1.03,
  },
  star_watch: {
    src: watchGoldImg,
    filter: 'contrast(1.07) brightness(1.04) saturate(1.1)',
    scale: 1.03,
  },
};

function resolveVisual(keepsake: KeepsakeDefinition): KeepsakeVisualSpec {
  if (VARIANT_VISUALS[keepsake.variant]) return VARIANT_VISUALS[keepsake.variant];
  if (keepsake.category === 'bag') return VARIANT_VISUALS.sapphire_night;
  if (keepsake.category === 'ring') return VARIANT_VISUALS.pink_diamond_ring;
  if (keepsake.category === 'watch') return VARIANT_VISUALS.star_watch;
  return VARIANT_VISUALS.lotus;
}

const SIZE_CLASSES: Record<'xs' | 'sm' | 'md' | 'lg' | 'xl', string> = {
  xs: 'w-9 h-9',
  sm: 'w-14 h-14',
  md: 'w-20 h-20',
  lg: 'w-28 h-28',
  xl: 'w-56 h-56',
};

interface BurstParticle {
  id: number;
  tx: number;
  ty: number;
  size: number;
  color: string;
  isStar: boolean;
}

export const KeepsakeArtwork: React.FC<{
  keepsake: KeepsakeDefinition;
  level: number;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  sparkleBackdrop?: boolean;
  interactive?: boolean;
  floating?: boolean;
  /** Removes the solid dark square frame and blends seamlessly into dark ribbons/gradients */
  seamless?: boolean;
  onTapBurst?: () => void;
  className?: string;
}> = ({
  keepsake,
  level,
  size = 'md',
  sparkleBackdrop = true,
  interactive = false,
  floating = false,
  seamless = false,
  onTapBurst,
  className = '',
}) => {
  const evo = keepsakeEvolutionTier(level);
  const visual = useMemo(() => resolveVisual(keepsake), [keepsake]);
  const rootRef = useRef<HTMLDivElement>(null);

  const [tilt, setTilt] = useState({ rx: 0, ry: 0, px: 50, py: 42, active: false });
  const [burstKey, setBurstKey] = useState(0);
  const [bursts, setBursts] = useState<BurstParticle[]>([]);
  const [glintNonce, setGlintNonce] = useState(0);
  const [popping, setPopping] = useState(false);

  useEffect(() => {
    if (bursts.length === 0) return;
    const t = window.setTimeout(() => setBursts([]), 860);
    return () => window.clearTimeout(t);
  }, [burstKey, bursts.length]);

  useEffect(() => {
    if (!popping) return;
    const t = window.setTimeout(() => setPopping(false), 450);
    return () => window.clearTimeout(t);
  }, [popping]);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!interactive || !rootRef.current) return;
      const rect = rootRef.current.getBoundingClientRect();
      const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
      const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
      setTilt({
        rx: (0.5 - ny) * 20,
        ry: (nx - 0.5) * 24,
        px: Math.round(nx * 100),
        py: Math.round(ny * 100),
        active: true,
      });
    },
    [interactive]
  );

  const handlePointerLeave = useCallback(() => {
    if (!interactive) return;
    setTilt({ rx: 0, ry: 0, px: 50, py: 42, active: false });
  }, [interactive]);

  const handleTap = useCallback(() => {
    if (!interactive) return;
    const maxDist = size === 'xl' ? 112 : size === 'lg' ? 72 : 48;
    const palette = [keepsake.accentHex, evo.auraHex, '#FFFFFF', '#FDE68A'];
    const particles: BurstParticle[] = Array.from({ length: 12 }).map((_, i) => {
      const angle = (Math.PI * 2 * i) / 12 + (i % 2 === 0 ? 0.14 : -0.14);
      const dist = maxDist * (0.64 + (i % 3) * 0.22);
      return {
        id: i,
        tx: Math.round(Math.cos(angle) * dist),
        ty: Math.round(Math.sin(angle) * dist),
        size: i % 3 === 0 ? 9 : i % 2 === 0 ? 6 : 5,
        color: palette[i % palette.length],
        isStar: i % 2 === 0,
      };
    });
    setBursts(particles);
    setBurstKey((k) => k + 1);
    setGlintNonce((n) => n + 1);
    setPopping(true);
    if (
      typeof window !== 'undefined' &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
      typeof navigator !== 'undefined' &&
      navigator.vibrate
    ) {
      try {
        navigator.vibrate(14);
      } catch {
        // ignore unsupported haptics
      }
    }
    onTapBurst?.();
  }, [interactive, size, keepsake.accentHex, evo.auraHex, onTapBurst]);

  const isLarge = size === 'lg' || size === 'xl';
  const showFullAura = sparkleBackdrop && (size !== 'xs' || evo.tier >= 2);
  const roundedClass =
    size === 'xs'
      ? 'rounded-xl'
      : size === 'sm'
        ? 'rounded-2xl'
        : size === 'xl'
          ? 'rounded-[30px]'
          : 'rounded-2xl';

  const maskGradient = seamless
    ? 'radial-gradient(circle at 50% 50%, #000 44%, rgba(0,0,0,0.88) 62%, transparent 90%)'
    : size === 'xs' || size === 'sm'
      ? 'radial-gradient(circle at 50% 50%, #000 62%, rgba(0,0,0,0.88) 76%, transparent 98%)'
      : undefined;

  return (
    <div
      ref={rootRef}
      onPointerMove={interactive ? handlePointerMove : undefined}
      onPointerLeave={interactive ? handlePointerLeave : undefined}
      onClick={interactive ? handleTap : undefined}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-label={interactive ? `تفاعل مع تذكار ${keepsake.name}` : undefined}
      onKeyDown={
        interactive
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleTap();
              }
            }
          : undefined
      }
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${SIZE_CLASSES[size]} ${
        interactive ? 'cursor-pointer touch-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2DD4BF]' : ''
      } ${className}`}
      style={seamless ? { mixBlendMode: 'screen' } : undefined}
    >
      {/* Back ambient glow strictly behind the artwork so jewel facets stay razor-sharp */}
      {showFullAura && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-2 rounded-full blur-xl transition-opacity duration-300 ${
            evo.tier >= 4 ? 'ks-pedestal-pulse' : ''
          }`}
          style={{
            background: `radial-gradient(circle, ${keepsake.accentHex}4D 0%, ${evo.auraHex}26 44%, transparent 74%)`,
            opacity: tilt.active ? 0.92 : evo.glowOpacity * 0.62,
          }}
        />
      )}

      {/* Grounded luminous pedestal reflection on L15+ large showcases */}
      {sparkleBackdrop && isLarge && evo.tier >= 3 && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-[20%] right-[20%] h-2.5 rounded-full blur-md ks-pedestal-pulse"
          style={{
            background: `radial-gradient(ellipse, ${evo.auraHex}99 0%, ${keepsake.accentHex}38 55%, transparent 100%)`,
          }}
        />
      )}

      {/* Rotating orbital light rings for high evolution tiers (L30+ / L60+) */}
      {sparkleBackdrop && evo.tier >= 4 && size !== 'xs' && (
        <>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-[-5%] rounded-full p-[1.25px] animate-[vipOrbitSpin_11s_linear_infinite] motion-reduce:animate-none"
            style={{
              background:
                evo.tier === 5
                  ? `conic-gradient(from 0deg, ${keepsake.accentHex}, #FFE47A, #FFFFFF, #2DD4BF, #C084FC, ${keepsake.accentHex})`
                  : `conic-gradient(from 0deg, ${evo.auraHex}, transparent 35%, ${keepsake.accentHex}, transparent 75%, ${evo.auraHex})`,
              WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
              WebkitMaskComposite: 'xor',
              maskComposite: 'exclude',
              opacity: size === 'xl' ? 0.9 : 0.65,
            }}
          />
          {evo.tier === 5 && isLarge && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-[-11%] rounded-full border border-dashed border-[#FFE47A]/40 ks-orbit-rev"
            />
          )}
        </>
      )}

      {/* Subtle floating + 3D parallax tilt + bounce wrapper */}
      <div
        className={`relative w-full h-full flex items-center justify-center ${
          floating ? 'ks-float' : ''
        } ${popping ? 'ks-pop' : ''}`}
        style={
          interactive
            ? {
                transform: `perspective(680px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(${
                  tilt.active ? 1.055 : 1
                })`,
                transition: tilt.active
                  ? 'transform 90ms ease-out'
                  : 'transform 460ms cubic-bezier(0.22, 1, 0.36, 1)',
                transformStyle: 'preserve-3d',
              }
            : undefined
        }
      >
        {/* Ultra-sharp photorealistic 3D jewel render inside an isolated blending frame */}
        <div
          className={`relative w-full h-full overflow-hidden isolate ${seamless ? '' : roundedClass}`}
          style={{
            backgroundColor: seamless ? 'transparent' : '#0E1426',
            WebkitMaskImage: maskGradient,
            maskImage: maskGradient,
            boxShadow:
              !seamless && isLarge
                ? `0 20px 44px rgba(0,0,0,0.48), 0 0 28px ${keepsake.accentHex}20`
                : undefined,
          }}
        >
          <img
            src={visual.src}
            alt={keepsake.name}
            draggable={false}
            decoding="async"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover pointer-events-none select-none"
            style={{
              filter: seamless
                ? `${visual.filter || ''} contrast(1.16) brightness(0.96)`.trim()
                : visual.filter,
              transform: `scale(${seamless ? Math.max(1.08, (visual.scale || 1.03) + 0.04) : visual.scale || 1.03}) translateZ(0)`,
            }}
          />

          {/* Tightly focused jewel/petal tint preserving crisp 24k gold, pearls & diamonds */}
          {visual.tintHex && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background: `radial-gradient(circle at ${visual.tintCenter || '50% 48%'}, ${visual.tintHex} 0%, ${visual.tintHex}CC ${Math.round((visual.tintRadius ?? 64) * 0.58)}%, transparent ${visual.tintRadius ?? 64}%)`,
                mixBlendMode: 'color',
                opacity: visual.tintOpacity ?? 0.6,
              }}
            />
          )}

          {/* Subtle luxury glass glint sweep */}
          {sparkleBackdrop && (floating || isLarge) && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 ks-glint"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.34) 50%, transparent 100%)',
                mixBlendMode: 'overlay',
              }}
            />
          )}

          {/* Instant glint flash on tap */}
          {glintNonce > 0 && (
            <span
              key={`glint-${glintNonce}`}
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/2 ks-glint-flash"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.8) 50%, transparent 100%)',
                mixBlendMode: 'screen',
              }}
            />
          )}

          {/* Live pointer-tracking specular light sheen */}
          {interactive && tilt.active && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background: `radial-gradient(circle at ${tilt.px}% ${tilt.py}%, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0.1) 24%, transparent 52%)`,
                mixBlendMode: 'overlay',
              }}
            />
          )}

          {/* Crisp jewel-case inner rim catchlight */}
          {isLarge && (
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 ${roundedClass}`}
              style={{
                boxShadow: `inset 0 1px 0 rgba(255,255,255,0.2), inset 0 0 18px ${keepsake.accentHex}18`,
              }}
            />
          )}
        </div>

        {/* Crisp twinkling micro-stars on large showcases */}
        {sparkleBackdrop && isLarge && (
          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            <span
              className="absolute top-[9%] right-[12%] w-1.5 h-1.5 rounded-full bg-white shadow-[0_0_8px_#fff] ks-twinkle"
              style={{ animationDelay: '0s' }}
            />
            <span
              className="absolute bottom-[18%] left-[10%] w-1.5 h-1.5 rounded-full shadow-[0_0_8px_currentColor] ks-twinkle"
              style={{ backgroundColor: evo.auraHex, color: evo.auraHex, animationDelay: '0.8s' }}
            />
            <span
              className="absolute top-[30%] left-[7%] w-1 h-1 rounded-full shadow-[0_0_6px_currentColor] ks-twinkle"
              style={{ backgroundColor: keepsake.accentHex, color: keepsake.accentHex, animationDelay: '1.5s' }}
            />
          </div>
        )}
      </div>

      {/* Tap-to-burst radial sparkle explosion + ripple shockwave */}
      {bursts.length > 0 && (
        <div
          key={burstKey}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-visible z-30"
        >
          <span
            className="absolute left-1/2 top-1/2 w-full h-full rounded-full border-2"
            style={{
              borderColor: evo.auraHex,
              animation: 'ksRippleExpand 680ms ease-out forwards',
              boxShadow: `0 0 18px ${keepsake.accentHex}88`,
            }}
          />
          {bursts.map((p) => (
            <span
              key={p.id}
              className="absolute left-1/2 top-1/2"
              style={
                {
                  '--ks-tx': `${p.tx}px`,
                  '--ks-ty': `${p.ty}px`,
                  width: `${p.size}px`,
                  height: `${p.size}px`,
                  animation: 'ksBurstOut 760ms cubic-bezier(0.16, 1, 0.3, 1) forwards',
                } as React.CSSProperties
              }
            >
              {p.isStar ? (
                <svg viewBox="0 0 16 16" className="w-full h-full drop-shadow-[0_0_6px_rgba(255,255,255,0.9)]">
                  <path d="M8 0 L9.8 6.2 L16 8 L9.8 9.8 L8 16 L6.2 9.8 L0 8 L6.2 6.2 Z" fill={p.color} />
                </svg>
              ) : (
                <span
                  className="block w-full h-full rounded-full"
                  style={{
                    backgroundColor: p.color,
                    boxShadow: `0 0 10px ${p.color}`,
                  }}
                />
              )}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
