import React, { useId } from 'react';
import { RelationType, relationTypeSpec } from '../../types/app';
import { RelationEmblemShapes } from '../relations/RelationEmblem';

type RelationWaveBeamProps = {
  relationType: RelationType;
  width?: number;
  compact?: boolean;
  celebration?: boolean;
  emblemAngleDeg?: number;
  variant?: 'default' | 'room';
  level?: number;
  speaking?: boolean;
  className?: string;
};

/**
 * Exact 180° point-symmetrical glossy S-wave relationship beam matching
 * the reference silhouette:
 * - Left wing arches gracefully up then sweeps down into the lower-left lobe
 * - Bare 3D glossy emblem with upper-left pearl specular glint & neon halo
 * - Right wing mirrors identically out from the upper-right lobe, dips down, lifts up
 * - Luminous white light streak & traveling pearl spark animate along both wings
 */
export const RelationWaveBeam: React.FC<RelationWaveBeamProps> = ({
  relationType,
  width = 180,
  compact = false,
  celebration = false,
  emblemAngleDeg = 0,
  variant = 'default',
  level,
  speaking = false,
  className = '',
}) => {
  const rawId = useId();
  const id = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const spec = relationTypeSpec(relationType);

  const isRoom = variant === 'room';
  const svgWidth = isRoom ? Math.max(26, Math.round(width)) : Math.max(96, Math.round(width));
  const height = isRoom ? 36 : compact ? 32 : 44;
  const centerX = svgWidth / 2;
  const centerY = height / 2;

  const iconSize = isRoom
    ? svgWidth >= 60
      ? 21
      : svgWidth >= 46
        ? 19.5
        : svgWidth >= 34
          ? 17.5
          : 15.5
    : compact
      ? 18
      : 23;

  // Tight harmonious breathing gap so the tapered wave tips kiss near the emblem without touching
  const innerGap = iconSize * (isRoom ? 0.56 : 0.62);
  const xOuter = isRoom ? 0.8 : 2.5;
  const xInner = Math.max(xOuter + 3, centerX - innerGap);
  const span = Math.max(3, xInner - xOuter);

  // Smooth S-curve vertical amplitude scaled harmoniously to wing span
  const amp = isRoom
    ? Math.min(8.6, Math.max(5.2, span * 0.54))
    : compact
      ? 8.2
      : 11.4;

  // Mathematical 180° point-reflection around (centerX, centerY)
  const rx = (x: number) => (2 * centerX - x).toFixed(2);
  const ry = (y: number) => (2 * centerY - y).toFixed(2);

  // Left wing: fades in low-left -> crests gracefully UP -> sweeps smoothly DOWN toward lower-left emblem
  const lx0 = xOuter;
  const ly0 = centerY + amp * 0.14;
  const lc1x = xOuter + span * 0.30;
  const lc1y = centerY - amp * 1.18;
  const lc2x = xOuter + span * 0.66;
  const lc2y = centerY + amp * 0.08;
  const lx1 = xInner;
  const ly1 = centerY + amp * 0.44;

  const leftPath = `M ${lx0.toFixed(2)} ${ly0.toFixed(2)} C ${lc1x.toFixed(2)} ${lc1y.toFixed(2)}, ${lc2x.toFixed(2)} ${lc2y.toFixed(2)}, ${lx1.toFixed(2)} ${ly1.toFixed(2)}`;

  // Right wing: exact 180° rotation of leftPath — emerges from upper-right emblem -> dips DOWN -> lifts up fading out
  const rightPath = `M ${rx(lx1)} ${ry(ly1)} C ${rx(lc2x)} ${ry(lc2y)}, ${rx(lc1x)} ${ry(lc1y)}, ${rx(lx0)} ${ry(ly0)}`;

  const strokeCore = isRoom ? (speaking ? 2.45 : 2.15) : compact ? 2.2 : 2.8;
  const strokeGlow = isRoom ? (speaking ? 6.4 : 5.0) : celebration ? 7.2 : compact ? 5.2 : 6.4;
  const emblemScale = iconSize / 24;
  const showWings = !isRoom || svgWidth >= iconSize + 10;

  return (
    <svg
      className={`relation-wave-beam ${className}`}
      width={svgWidth}
      height={height}
      viewBox={`0 0 ${svgWidth} ${height}`}
      role="img"
      aria-label={`رابطة ${spec.label}${level ? ` مستوى ${level}` : ''}`}
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      style={{ display: 'block', overflow: 'visible', flex: 'none' }}
    >
      <defs>
        {/* Seamless horizontal fade: outer tips dissolve smoothly, inner tips glow richly */}
        <linearGradient
          id={`rw-left-${id}`}
          x1={lx0}
          y1="0"
          x2={lx1}
          y2="0"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={spec.beamDeep} stopOpacity="0" />
          <stop offset="28%" stopColor={spec.beamColor} stopOpacity="0.62" />
          <stop offset="68%" stopColor={spec.accentHex} stopOpacity="0.96" />
          <stop offset="100%" stopColor={spec.beamHighlight} stopOpacity="0.98" />
        </linearGradient>

        <linearGradient
          id={`rw-right-${id}`}
          x1={2 * centerX - lx1}
          y1="0"
          x2={2 * centerX - lx0}
          y2="0"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={spec.beamHighlight} stopOpacity="0.98" />
          <stop offset="32%" stopColor={spec.accentHex} stopOpacity="0.96" />
          <stop offset="72%" stopColor={spec.beamColor} stopOpacity="0.62" />
          <stop offset="100%" stopColor={spec.beamDeep} stopOpacity="0" />
        </linearGradient>

        {/* Plump 3D glossy jewel gradient for the center emblem */}
        <linearGradient id={`rw-emblem-${id}`} x1="18%" y1="6%" x2="82%" y2="96%">
          <stop offset="0%" stopColor={spec.beamHighlight} />
          <stop offset="34%" stopColor={spec.accentHex} />
          <stop offset="78%" stopColor={spec.beamColor} />
          <stop offset="100%" stopColor={spec.beamDeep} />
        </linearGradient>

        {/* Soft breathing radial neon aura behind emblem */}
        <radialGradient id={`rw-halo-${id}`}>
          <stop
            offset="0%"
            stopColor={spec.accentHex}
            stopOpacity={speaking ? '0.68' : celebration ? '0.78' : '0.48'}
          />
          <stop offset="52%" stopColor={spec.beamGlow} stopOpacity={speaking ? '0.32' : '0.2'} />
          <stop offset="100%" stopColor={spec.beamGlow} stopOpacity="0" />
        </radialGradient>

        {/* Soft neon bloom filter */}
        <filter
          id={`rw-glow-${id}`}
          x="-30%"
          y="-140%"
          width="160%"
          height="380%"
          colorInterpolationFilters="sRGB"
        >
          <feGaussianBlur
            stdDeviation={isRoom ? (speaking ? '2.5' : '1.9') : celebration ? '3' : '2.2'}
            result="blur"
          />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        {/* Soft blur strictly for the pearl specular glint on the emblem's upper-left lobe */}
        <filter id={`rw-spec-${id}`} x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="0.9" />
        </filter>

        <style>{`
          @keyframes rwBeat-${id} {
            0%, 100% { transform: scale(1); }
            18% { transform: scale(${speaking ? '1.11' : '1.055'}); }
            34% { transform: scale(${speaking ? '1.02' : '1'}); }
            48% { transform: scale(${speaking ? '1.09' : '1.04'}); }
            72% { transform: scale(1); }
          }
          @keyframes rwHalo-${id} {
            0%, 100% { opacity: ${speaking ? '0.88' : '0.66'}; transform: scale(${speaking ? '0.96' : '0.92'}); }
            50% { opacity: 1; transform: scale(${speaking ? '1.16' : '1.08'}); }
          }
          @keyframes rwStreak-${id} {
            0% { stroke-dashoffset: 100; opacity: 0; }
            14% { opacity: ${speaking ? '1' : '0.95'}; }
            72% { opacity: ${speaking ? '0.96' : '0.85'}; }
            100% { stroke-dashoffset: -28; opacity: 0; }
          }
          @keyframes rwSpark-${id} {
            0% { offset-distance: 0%; opacity: 0; transform: scale(0.6); }
            18% { opacity: 1; transform: scale(1.1); }
            75% { opacity: 0.95; transform: scale(0.95); }
            100% { offset-distance: 100%; opacity: 0; transform: scale(0.5); }
          }
          .rw-beat-${id} {
            transform-box: fill-box;
            transform-origin: center;
            animation: rwBeat-${id} ${speaking ? '1.45s' : '2.6s'} ease-in-out infinite;
          }
          .rw-halo-${id} {
            transform-box: fill-box;
            transform-origin: center;
            animation: rwHalo-${id} ${speaking ? '1.45s' : '2.8s'} ease-in-out infinite;
          }
          .rw-streak-${id} {
            animation: rwStreak-${id} ${speaking ? '1.65s' : '3.2s'} ease-in-out infinite;
          }
          .rw-streak-delay-${id} {
            animation: rwStreak-${id} ${speaking ? '1.65s' : '3.2s'} ease-in-out infinite;
            animation-delay: ${speaking ? '0.82s' : '1.6s'};
          }
          @media (prefers-reduced-motion: reduce) {
            .rw-beat-${id},
            .rw-halo-${id} {
              animation: none !important;
              transform: scale(1) !important;
              opacity: 0.9 !important;
            }
            .rw-streak-${id},
            .rw-streak-delay-${id} {
              animation: none !important;
              opacity: 0.72 !important;
              stroke-dashoffset: 38 !important;
            }
          }
        `}</style>
      </defs>

      {/* Soft diffused neon S-wave bloom */}
      {showWings && (
        <g
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={speaking ? '0.68' : '0.48'}
          filter={`url(#rw-glow-${id})`}
        >
          <path d={leftPath} stroke={`url(#rw-left-${id})`} strokeWidth={strokeGlow} />
          <path d={rightPath} stroke={`url(#rw-right-${id})`} strokeWidth={strokeGlow} />
        </g>
      )}

      {/* Smooth silky core S-wave ribbon */}
      {showWings && (
        <g strokeLinecap="round" strokeLinejoin="round">
          <path d={leftPath} stroke={`url(#rw-left-${id})`} strokeWidth={strokeCore} />
          <path d={rightPath} stroke={`url(#rw-right-${id})`} strokeWidth={strokeCore} />
        </g>
      )}

      {/* Signature white traveling comet streaks & glowing pearl glints (matching reference) */}
      {showWings && (
        <g stroke="#FFFFFF" strokeLinecap="round" strokeLinejoin="round">
          {/* Left crest glowing comet streak */}
          <path
            d={leftPath}
            pathLength={100}
            strokeWidth={isRoom ? 1.85 : 2.1}
            strokeDasharray="19 109"
            className={`rw-streak-${id}`}
            filter={`url(#rw-glow-${id})`}
          />
          {/* Right trough glowing pearl spark */}
          <path
            d={rightPath}
            pathLength={100}
            strokeWidth={isRoom ? 2.15 : 2.35}
            strokeDasharray="5 123"
            className={`rw-streak-delay-${id}`}
            filter={`url(#rw-glow-${id})`}
          />
        </g>
      )}

      {/* Soft breathing neon halo behind the bare glossy emblem */}
      <circle
        cx={centerX}
        cy={centerY}
        r={iconSize * (isRoom ? 0.88 : 0.94)}
        fill={`url(#rw-halo-${id})`}
        className={`rw-halo-${id}`}
      />

      {/* Bare plump 3D glossy emblem with upper-left pearl specular glint */}
      <g
        transform={
          emblemAngleDeg !== 0
            ? `rotate(${emblemAngleDeg} ${centerX} ${centerY})`
            : undefined
        }
      >
        <g className={`rw-beat-${id}`}>
          <g
            transform={`translate(${(centerX - iconSize / 2).toFixed(2)}, ${(centerY - iconSize / 2).toFixed(2)}) scale(${emblemScale.toFixed(4)})`}
            style={{
              filter: `drop-shadow(0 0 ${speaking ? '7px' : '4.5px'} ${spec.beamGlow}) drop-shadow(0 1.5px 2.5px rgba(0,0,0,0.45))`,
            }}
          >
            <RelationEmblemShapes
              symbol={spec.beamSymbol}
              color={`url(#rw-emblem-${id})`}
              inline
            />
            {/* Signature soft-white glossy specular highlight on upper-left lobe */}
            <ellipse
              cx={spec.beamSymbol === 'heart' ? '7.6' : '8.8'}
              cy={spec.beamSymbol === 'heart' ? '7.4' : '7.2'}
              rx={spec.beamSymbol === 'heart' ? '2.55' : '2.0'}
              ry={spec.beamSymbol === 'heart' ? '1.65' : '1.25'}
              transform={`rotate(-26 ${spec.beamSymbol === 'heart' ? '7.6 7.4' : '8.8 7.2'})`}
              fill="#FFFFFF"
              opacity="0.88"
              filter={`url(#rw-spec-${id})`}
            />
            <circle
              cx={spec.beamSymbol === 'heart' ? '6.4' : '7.9'}
              cy={spec.beamSymbol === 'heart' ? '6.8' : '6.8'}
              r="0.75"
              fill="#FFFFFF"
              opacity="0.96"
            />
          </g>
        </g>
      </g>
    </svg>
  );
};
