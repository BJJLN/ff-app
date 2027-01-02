import React, { useId, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  Clock,
  Flame,
  Heart,
  MessageCircle,
  Sparkles,
  Wand2,
} from 'lucide-react';
import {
  DEFAULT_STORE_ITEMS,
  MomentPost,
  PUBLIC_ID_STYLES,
  Relationship,
  formatNum,
  getKeepsakeById,
  relationLevelProgress,
  relationTypeSpec,
  vipColors,
} from '../../types/app';
import { KeepsakeArtwork } from '../relations/KeepsakeArtwork';
import { GoldAvatar, VipBadge } from '../ui/LuxUI';

/** Computes a clean display social/charm level (Lv.1–Lv.99) from VIP points and VIP tier. */
export function computeAccountDisplayLevel(vipPoints: number, vipLevel: number): number {
  const pts = Math.max(0, Number(vipPoints) || 0);
  const base = Math.floor(Math.sqrt(pts / 14)) + Math.max(1, vipLevel * 3);
  return Math.max(1, Math.min(99, base));
}

/**
 * Atmospheric Royal Stage Banner Backdrop (velvet drapes, illuminated palace arches,
 * twinkling starlight glints, and 3D perspective checkered chessboard stage floor).
 */
export const ProfileStageBackdrop: React.FC<{
  coverUrl?: string;
  coverFailed?: boolean;
  onCoverError?: () => void;
  alt: string;
  heightClass?: string;
  vipLevel?: number;
  onQuickCoverEdit?: () => void;
  children?: React.ReactNode;
}> = ({
  coverUrl,
  coverFailed = false,
  onCoverError,
  alt,
  heightClass = 'h-[214px] sm:h-[234px]',
  vipLevel = 0,
  onQuickCoverEdit,
  children,
}) => {
  const uid = useId().replace(/:/g, '');
  const showImage = Boolean(coverUrl && !coverFailed);
  const clampedVip = Math.max(0, Math.min(24, Math.floor(vipLevel || 0)));
  const isVipStyled = clampedVip >= 4;
  const [vc1, vc2] = isVipStyled ? vipColors(clampedVip) : ['#9333EA', '#4C1D95'];
  const isSovereign = clampedVip >= 24;
  const isObsidian = clampedVip === 23;
  const primaryGlow = isSovereign ? '#F3D27A' : isObsidian ? '#E4E4E7' : vc1;
  const deepBase = isSovereign ? '#120D05' : isObsidian ? '#09090B' : isVipStyled ? '#110E1A' : '#1C0A3D';
  const abyssBase = isSovereign ? '#050402' : isObsidian ? '#030305' : isVipStyled ? '#07060C' : '#0E0524';
  const archMainId = `stageArchMain_${uid}`;
  const archSideId = `stageArchSide_${uid}`;
  const velvetLId = `stageVelvetL_${uid}`;
  const velvetRId = `stageVelvetR_${uid}`;
  const starGlowId = `stageStarGlow_${uid}`;

  return (
    <div
      className={`relative ${heightClass} w-full overflow-hidden select-none`}
      style={{
        background: isVipStyled
          ? `radial-gradient(ellipse 92% 68% at 50% 16%, ${hexToRgba(primaryGlow, isSovereign ? 0.34 : isObsidian ? 0.24 : 0.44)} 0%, ${hexToRgba(vc2, isSovereign ? 0.78 : isObsidian ? 0.72 : 0.66)} 40%, ${deepBase} 76%, ${abyssBase} 100%)`
          : 'radial-gradient(ellipse 90% 65% at 50% 16%, rgba(147,51,234,0.62) 0%, rgba(76,29,149,0.78) 38%, #1C0A3D 74%, #0E0524 100%)',
      }}
    >
      {showImage ? (
        <img
          src={coverUrl}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={onCoverError}
          className="w-full h-full object-cover"
        />
      ) : (
        <>
          {/* Center Royal Spotlight Halo (VIP-tinted) */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute top-[-18%] left-1/2 -translate-x-1/2 w-[84%] h-[80%] rounded-full opacity-75 blur-2xl ${
              clampedVip >= 12 ? 'staff-banner-aura motion-reduce:animate-none' : ''
            }`}
            style={{
              background: isVipStyled
                ? `radial-gradient(circle, ${hexToRgba(primaryGlow, isObsidian ? 0.34 : 0.48)} 0%, ${hexToRgba(vc2, 0.24)} 48%, transparent 74%)`
                : 'radial-gradient(circle, rgba(192,132,252,0.52) 0%, rgba(124,58,237,0.24) 48%, transparent 74%)',
            }}
          />

          {/* Royal Palace Arch Silhouettes, Velvet Stage Curtains & Starlight Glints */}
          <svg
            aria-hidden="true"
            viewBox="0 0 480 230"
            preserveAspectRatio="xMidYMax slice"
            className="pointer-events-none absolute inset-0 w-full h-full"
          >
            <defs>
              <linearGradient id={archMainId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={isVipStyled ? primaryGlow : '#DDD6FE'} stopOpacity={isVipStyled ? '0.36' : '0.32'} />
                <stop offset="55%" stopColor={isVipStyled ? vc2 : '#7C3AED'} stopOpacity="0.16" />
                <stop offset="100%" stopColor={deepBase} stopOpacity="0.02" />
              </linearGradient>
              <linearGradient id={archSideId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={isVipStyled ? primaryGlow : '#C4B5FD'} stopOpacity="0.22" />
                <stop offset="100%" stopColor={deepBase} stopOpacity="0.02" />
              </linearGradient>
              <linearGradient id={velvetLId} x1="0" y1="0" x2="1" y2="0.25">
                <stop offset="0%" stopColor={abyssBase} stopOpacity="0.96" />
                <stop offset="55%" stopColor={isVipStyled ? vc2 : '#3B0F7A'} stopOpacity="0.58" />
                <stop offset="100%" stopColor={isVipStyled ? primaryGlow : '#6D28D9'} stopOpacity="0" />
              </linearGradient>
              <linearGradient id={velvetRId} x1="1" y1="0" x2="0" y2="0.25">
                <stop offset="0%" stopColor={abyssBase} stopOpacity="0.96" />
                <stop offset="55%" stopColor={isVipStyled ? vc2 : '#3B0F7A'} stopOpacity="0.58" />
                <stop offset="100%" stopColor={isVipStyled ? primaryGlow : '#6D28D9'} stopOpacity="0" />
              </linearGradient>
              <radialGradient id={starGlowId} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.96" />
                <stop offset="45%" stopColor={isVipStyled ? primaryGlow : '#E9D5FF'} stopOpacity="0.48" />
                <stop offset="100%" stopColor={isVipStyled ? primaryGlow : '#E9D5FF'} stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Distant Royal Palace Dome & Spires */}
            <path
              d="M240 20 C244 30, 266 40, 272 58 L208 58 C214 40, 236 30, 240 20 Z"
              fill={`url(#${archMainId})`}
              opacity="0.72"
            />
            <rect
              x="239"
              y="10"
              width="2"
              height="12"
              fill={isVipStyled ? primaryGlow : '#E9D5FF'}
              opacity="0.52"
            />

            {/* Grand Center Palace Arch */}
            <path
              d="M168 148 V70 Q240 16 312 70 V148 Z"
              fill={`url(#${archMainId})`}
              stroke={hexToRgba(isVipStyled ? primaryGlow : '#DDD6FE', 0.28)}
              strokeWidth="1.2"
            />
            {/* Inner Ornamental Arch */}
            <path
              d="M192 148 V84 Q240 44 288 84 V148 Z"
              fill="none"
              stroke={hexToRgba(isObsidian ? '#FFFFFF' : '#F5B82E', isVipStyled ? 0.28 : 0.16)}
              strokeWidth="1"
            />

            {/* Flanking Arches */}
            <path
              d="M84 148 V90 Q124 52 164 90 V148 Z"
              fill={`url(#${archSideId})`}
              stroke={hexToRgba(isVipStyled ? primaryGlow : '#C4B5FD', 0.16)}
              strokeWidth="0.9"
            />
            <path
              d="M316 148 V90 Q356 52 396 90 V148 Z"
              fill={`url(#${archSideId})`}
              stroke={hexToRgba(isVipStyled ? primaryGlow : '#C4B5FD', 0.16)}
              strokeWidth="0.9"
            />

            {/* Velvet Stage Drapes with Fold Lines */}
            <path d="M0 0 H134 Q78 72 22 126 L0 144 Z" fill={`url(#${velvetLId})`} />
            <path
              d="M0 0 H88 Q46 58 0 102 Z"
              fill="none"
              stroke={hexToRgba(isVipStyled ? primaryGlow : '#D8B4FE', 0.2)}
              strokeWidth="1"
            />
            <path d="M480 0 H346 Q402 72 458 126 L480 144 Z" fill={`url(#${velvetRId})`} />
            <path
              d="M480 0 H392 Q434 58 480 102 Z"
              fill="none"
              stroke={hexToRgba(isVipStyled ? primaryGlow : '#D8B4FE', 0.2)}
              strokeWidth="1"
            />

            {/* 4-Point Royal Sparkle Stars */}
            <g className={clampedVip >= 7 ? 'staff-banner-glint motion-reduce:animate-none' : ''} opacity="0.88">
              <circle cx="94" cy="40" r="6" fill={`url(#${starGlowId})`} />
              <path d="M94 34 L95.2 38.8 L100 40 L95.2 41.2 L94 46 L92.8 41.2 L88 40 L92.8 38.8 Z" fill="#FFF7ED" />
            </g>
            <g
              className={clampedVip >= 7 ? 'staff-banner-glint motion-reduce:animate-none' : ''}
              style={clampedVip >= 7 ? { animationDelay: '1.1s' } : undefined}
              opacity="0.78"
            >
              <circle cx="388" cy="34" r="7" fill={`url(#${starGlowId})`} />
              <path
                d="M388 27 L389.4 32.6 L395 34 L389.4 35.4 L388 41 L386.6 35.4 L381 34 L386.6 32.6 Z"
                fill={isVipStyled ? primaryGlow : '#E9D5FF'}
              />
            </g>
            <circle cx="240" cy="28" r="1.5" fill="#FFFFFF" opacity="0.78" />
            <circle cx="332" cy="66" r="1.4" fill={isObsidian ? '#FFFFFF' : '#FDE68A'} opacity="0.72" />
            <circle cx="146" cy="62" r="1.2" fill={isVipStyled ? primaryGlow : '#C4B5FD'} opacity="0.65" />
            {clampedVip >= 12 && (
              <>
                <g
                  className="staff-banner-glint motion-reduce:animate-none"
                  style={{ animationDelay: '0.6s' }}
                  opacity="0.82"
                >
                  <circle cx="240" cy="52" r="5" fill={`url(#${starGlowId})`} />
                  <path d="M240 47 L241 51 L245 52 L241 53 L240 57 L239 53 L235 52 L239 51 Z" fill="#FFFFFF" />
                </g>
                <circle cx="192" cy="36" r="1.2" fill={primaryGlow} opacity="0.75" />
                <circle cx="290" cy="44" r="1.1" fill="#FFFFFF" opacity="0.65" />
              </>
            )}
          </svg>

          {/* Perspective Royal Checkered Chessboard Stage Floor */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-[-24%] bottom-[-4%] h-[58%] opacity-85"
            style={{
              transform: 'perspective(235px) rotateX(51deg)',
              transformOrigin: 'bottom center',
              backgroundImage: isVipStyled
                ? `conic-gradient(from 90deg at 50% 50%, ${hexToRgba(vc2, 0.5)} 0 90deg, ${hexToRgba(abyssBase, 0.9)} 90deg 180deg, ${hexToRgba(vc2, 0.5)} 180deg 270deg, ${hexToRgba(abyssBase, 0.9)} 270deg 360deg)`
                : 'conic-gradient(from 90deg at 50% 50%, rgba(91,33,182,0.52) 0 90deg, rgba(22,8,52,0.88) 90deg 180deg, rgba(91,33,182,0.52) 180deg 270deg, rgba(22,8,52,0.88) 270deg 360deg)',
              backgroundSize: '46px 34px',
              maskImage: 'linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.85) 36%, black 100%)',
              WebkitMaskImage:
                'linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.85) 36%, black 100%)',
            }}
          />

          {/* Warm Stage Floor Spotlight Reflection */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[44%] opacity-70"
            style={{
              background: isVipStyled
                ? `radial-gradient(ellipse 70% 72% at 50% 100%, ${hexToRgba(primaryGlow, isObsidian ? 0.22 : 0.34)} 0%, ${hexToRgba(vc2, 0.14)} 52%, transparent 80%)`
                : 'radial-gradient(ellipse 68% 72% at 50% 100%, rgba(168,85,247,0.34) 0%, rgba(91,33,182,0.1) 52%, transparent 80%)',
            }}
          />
        </>
      )}

      {/* Subtle ambient VIP sheen sweep for high tiers */}
      {clampedVip >= 12 && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 bg-gradient-to-r from-transparent via-white/10 to-transparent staff-banner-sheen motion-reduce:hidden"
        />
      )}

      {/* Top readability scrim + soft bottom depth vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(8,5,20,0.46)_0%,rgba(8,5,20,0.06)_44%,rgba(8,5,20,0.42)_100%)]"
      />

      {/* Discreet bottom-left quick cover upload badge for self */}
      {onQuickCoverEdit && (
        <button
          type="button"
          onClick={onQuickCoverEdit}
          aria-label="تغيير صورة الغلاف"
          className="absolute bottom-9 left-3.5 z-20 min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/45 hover:bg-black/65 backdrop-blur-md border border-white/18 text-[11px] font-extrabold text-white/92 active:scale-95 transition-all cursor-pointer"
        >
          <Camera className="w-3.5 h-3.5 text-[#E9D5FF]" />
          <span>الغلاف</span>
        </button>
      )}

      {children}
    </div>
  );
};

/**
 * Floating Avatar + Connected Glowing Cosmic CP / Featured Partner Capsule
 * Straddling the seam between the Royal Stage Banner and the rounded profile sheet.
 */
export const ProfileAvatarWithCpStrip: React.FC<{
  avatarUrl?: string;
  displayName: string;
  frameId?: string;
  vipLevel: number;
  online?: boolean;
  onAvatarClick?: () => void;
  primaryRelation?: {
    rel: Relationship;
    partnerName: string;
    partnerAvatar?: string;
  } | null;
  onRelationClick?: (rel: Relationship) => void;
  onAddRelationClick?: () => void;
  showEmptyCpCta?: boolean;
  ringBgClass?: string;
  forceDark?: boolean;
}> = ({
  avatarUrl,
  displayName,
  frameId,
  vipLevel,
  online = true,
  onAvatarClick,
  primaryRelation,
  onRelationClick,
  onAddRelationClick,
  showEmptyCpCta = false,
  ringBgClass = 'ring-white dark:ring-[#0D0D14]',
  forceDark = false,
}) => {
  const relSpec = primaryRelation ? relationTypeSpec(primaryRelation.rel.relationType) : null;
  const relKeepsake = primaryRelation ? getKeepsakeById(primaryRelation.rel.keepsakeId) : null;
  const relLevel = primaryRelation
    ? relationLevelProgress(primaryRelation.rel.interactionPoints).level
    : 1;
  const shortTag =
    primaryRelation?.rel.relationType === 'partner'
      ? 'CP'
      : primaryRelation?.rel.relationType === 'bestie'
        ? 'توأم'
        : primaryRelation?.rel.relationType === 'brother'
          ? 'أخ'
          : primaryRelation?.rel.relationType === 'sister'
            ? 'أخت'
            : 'CP';

  return (
    <div className="relative z-10 -mt-[48px] flex items-end justify-start gap-0 min-w-0">
      {/* Main Floating Avatar (RTL Right Side) */}
      <button
        type="button"
        onClick={onAvatarClick}
        aria-label="عرض الصورة الشخصية"
        className="relative z-20 shrink-0 rounded-full cursor-pointer group active:scale-[0.97] transition-transform"
      >
        <div
          className={`relative rounded-full p-[3px] shadow-[0_14px_30px_rgba(0,0,0,0.45)] ${
            forceDark
              ? 'bg-[#08080D] ring-[2px] ring-white/[0.14]'
              : 'bg-white dark:bg-[#0D0D14] ring-[2px] ring-black/[0.05] dark:ring-white/[0.12]'
          } ${ringBgClass}`}
        >
          <GoldAvatar
            url={avatarUrl}
            name={displayName}
            size="xl"
            frameId={frameId}
            vipLevel={vipLevel}
          />
        </div>
        {online && (
          <span
            title="متصل الآن"
            className={`absolute bottom-1 right-1 z-30 w-3.5 h-3.5 rounded-full bg-[#22C55E] border-[2.5px] shadow-[0_0_8px_rgba(34,197,94,0.7)] ${
              forceDark ? 'border-[#08080D]' : 'border-white dark:border-[#0D0D14]'
            }`}
          />
        )}
      </button>

      {/* Connected Luxury Cosmic CP / Partner Capsule Flowing Left of the Avatar */}
      {primaryRelation && relSpec && relKeepsake ? (
        <button
          type="button"
          onClick={() => onRelationClick?.(primaryRelation.rel)}
          aria-label={`علاقة ${relSpec.label} مع ${primaryRelation.partnerName}`}
          className="group relative z-10 -mr-8 mb-3 h-[52px] sm:h-[56px] pr-11 pl-1.5 rounded-full flex items-center gap-2 overflow-visible cursor-pointer active:scale-[0.97] transition-all max-w-[268px]"
          style={{
            background: `linear-gradient(108deg, #0D1022 0%, ${hexToRgba(relSpec.accentHex, 0.24)} 48%, #151730 78%, #0C0F20 100%)`,
            border: `1px solid ${hexToRgba(relSpec.accentHex, 0.42)}`,
            boxShadow: `0 10px 26px rgba(0,0,0,0.48), 0 0 22px ${hexToRgba(relSpec.accentHex, 0.2)}, inset 0 1px 0 rgba(255,255,255,0.22), inset 0 -1px 0 rgba(0,0,0,0.35)`,
          }}
        >
          {/* Clipped Inner Velvet Starfield, Accent Glow & Subtle Hairline Bridge */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full overflow-hidden"
          >
            {/* Base deep midnight sheen */}
            <span
              className="absolute inset-0"
              style={{
                background: `radial-gradient(ellipse 68% 95% at 50% 50%, ${hexToRgba(relKeepsake.accentHex, 0.22)} 0%, transparent 72%), linear-gradient(180deg, rgba(255,255,255,0.08) 0%, transparent 45%, rgba(0,0,0,0.26) 100%)`,
              }}
            />
            {/* Delicate starlight specks */}
            <span
              className="absolute inset-0 opacity-75"
              style={{
                backgroundImage:
                  'radial-gradient(circle at 18% 28%, rgba(255,255,255,0.85) 0.8px, transparent 1.5px), radial-gradient(circle at 46% 78%, rgba(255,255,255,0.65) 0.9px, transparent 1.6px), radial-gradient(circle at 72% 24%, rgba(255,255,255,0.75) 0.8px, transparent 1.5px), radial-gradient(circle at 86% 72%, rgba(255,255,255,0.6) 0.7px, transparent 1.4px)',
              }}
            />
            {/* Glowing energy thread linking the two avatars through the keepsake */}
            <span
              className="absolute inset-x-4 top-1/2 -translate-y-1/2 h-[1px] opacity-55"
              style={{
                background: `linear-gradient(90deg, ${hexToRgba(relSpec.accentHex, 0.7)} 0%, rgba(255,255,255,0.85) 50%, ${hexToRgba(relSpec.accentHex, 0.7)} 100%)`,
              }}
            />
            {/* Soft shadow seam tucked behind main avatar for true 3D depth */}
            <span
              className="absolute inset-y-0 right-0 w-10"
              style={{
                background: 'linear-gradient(90deg, transparent 0%, rgba(5,6,14,0.65) 100%)',
              }}
            />
          </span>

          {/* Ambient halo directly behind the seamless keepsake */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-[36px] top-1/2 -translate-y-1/2 w-[54px] h-[54px] rounded-full blur-[10px] opacity-75"
            style={{
              background: `radial-gradient(circle, ${hexToRgba(relKeepsake.accentHex, 0.72)} 0%, ${hexToRgba(relSpec.accentHex, 0.28)} 52%, transparent 78%)`,
            }}
          />

          {/* Seamless Floating Keepsake Jewel (direct stacking child for true screen blending) */}
          <div
            className="relative z-10 flex items-center justify-center w-[46px] h-[46px] sm:w-[50px] sm:h-[50px] -my-2 shrink-0"
            style={{ mixBlendMode: 'screen' }}
          >
            <KeepsakeArtwork
              keepsake={relKeepsake}
              level={relLevel}
              size="sm"
              sparkleBackdrop={false}
              seamless
              floating
              className="!w-[46px] !h-[46px] sm:!w-[50px] sm:!h-[50px]"
            />
          </div>

          {/* Partner Name + Quiet Level Meta */}
          <div className="relative z-10 text-right leading-tight max-w-[70px] pl-0.5 shrink-0">
            <span className="hidden sm:block text-[10.5px] font-black text-white truncate drop-shadow-sm">
              {primaryRelation.partnerName}
            </span>
            <span
              className="block text-[9.5px] font-black tabular-nums tracking-tight"
              style={{ color: '#F1F5F9', textShadow: `0 0 8px ${hexToRgba(relSpec.accentHex, 0.85)}` }}
            >
              Lv.{relLevel}
            </span>
          </div>

          {/* Partner Portrait with Harmonized Gradient Ring & Sleek CP Tag */}
          <div className="relative z-10 shrink-0">
            <div
              className="w-[40px] h-[40px] sm:w-[44px] sm:h-[44px] rounded-full p-[2px] shadow-[0_4px_14px_rgba(0,0,0,0.5)]"
              style={{
                background: relSpec.pillGradient,
                boxShadow: `0 4px 14px rgba(0,0,0,0.5), 0 0 12px ${hexToRgba(relSpec.accentHex, 0.45)}`,
              }}
            >
              <div className="w-full h-full rounded-full overflow-hidden bg-[#101322] flex items-center justify-center text-xs font-black text-white">
                {primaryRelation.partnerAvatar ? (
                  <img
                    src={primaryRelation.partnerAvatar}
                    alt={primaryRelation.partnerName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span>{(primaryRelation.partnerName || 'C').slice(0, 1)}</span>
                )}
              </div>
            </div>
            <span
              className="absolute -bottom-1 left-1/2 -translate-x-1/2 px-2 py-[0.5px] rounded-full text-white text-[8px] font-black tracking-widest border border-[#0C0F20] shadow-[0_2px_8px_rgba(0,0,0,0.6)] whitespace-nowrap leading-snug"
              style={{ background: relSpec.pillGradient }}
            >
              {shortTag}
            </span>
          </div>
        </button>
      ) : showEmptyCpCta && onAddRelationClick ? (
        <button
          type="button"
          onClick={onAddRelationClick}
          className={`group relative z-10 -mr-6 mb-3 h-[48px] pr-10 pl-3 rounded-full border border-[#818CF8]/45 hover:border-[#F472B6]/70 flex items-center gap-2.5 cursor-pointer active:scale-[0.97] transition-all shadow-[0_8px_20px_rgba(30,27,75,0.28)] ${
            forceDark
              ? 'bg-[linear-gradient(115deg,rgba(15,23,66,0.92)_0%,rgba(49,46,129,0.78)_60%,rgba(88,28,135,0.72)_100%)] text-[#E9D5FF]'
              : 'bg-[linear-gradient(115deg,#EEF2FF_0%,#F5F3FF_60%,#FDF2F8_100%)] dark:bg-[linear-gradient(115deg,rgba(15,23,66,0.92)_0%,rgba(49,46,129,0.78)_60%,rgba(88,28,135,0.72)_100%)] text-[#4C1D95] dark:text-[#E9D5FF]'
          }`}
        >
          <span className="text-[11px] font-black whitespace-nowrap">أضف شريك CP</span>
          <span className="relative w-8 h-8 rounded-full border border-dashed border-[#F472B6]/75 bg-[#F472B6]/15 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <Heart className="w-3.5 h-3.5 text-[#F472B6] fill-[#F472B6]/45" />
            <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 px-1.5 rounded-full bg-[linear-gradient(90deg,#EC4899,#F43F5E)] text-[7.5px] font-black text-white leading-tight">
              CP
            </span>
          </span>
        </button>
      ) : null}
    </div>
  );
};

/** Converts a hex color (#RRGGBB) to rgba(r,g,b,a) for dynamic VIP surface tints & glows. */
function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(245,184,46,${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if ([r, g, b].some(Number.isNaN)) return `rgba(245,184,46,${alpha})`;
  return `rgba(${r},${g},${b},${alpha})`;
}

/** Dynamic shape & color theme for the VIP pill matching V0–V23 catalog tiers. */
function getVipPillTheme(vipLevel: number) {
  if (vipLevel <= 0) {
    return {
      tier: 'starter' as const,
      c1: '#94A3B8',
      c2: '#334155',
      rim: 'linear-gradient(135deg, #CBD5E1 0%, #64748B 50%, #334155 100%)',
      innerBg: 'linear-gradient(135deg, #1E2430 0%, #11131A 55%, #181C26 100%)',
      textGrad: 'linear-gradient(180deg, #F1F5F9 0%, #CBD5E1 100%)',
      glow: '0 4px 12px rgba(15,23,42,0.32)',
      radiusClass: 'rounded-[10px]',
      innerRadiusClass: 'rounded-[9px]',
      crownColor: '#CBD5E1',
      rimTint: '#94A3B8',
    };
  }

  const clamped = Math.min(24, Math.floor(vipLevel));
  const [c1, c2] = vipColors(clamped);

  if (clamped === 24) {
    return {
      tier: 'imperial' as const,
      c1: '#F3D27A',
      c2: '#1A1408',
      rim: 'linear-gradient(135deg, #FFF6DA 0%, #F3D27A 26%, #9E7428 52%, #1A1408 70%, #D4A24C 88%, #FFF6DA 100%)',
      innerBg: 'linear-gradient(135deg, #241A0B 0%, #060503 52%, #1A1408 100%)',
      textGrad: 'linear-gradient(180deg, #FFF6DA 0%, #F3D27A 58%, #C8963E 100%)',
      glow: '0 0 20px rgba(243,210,122,0.42), 0 4px 18px rgba(0,0,0,0.92)',
      radiusClass: 'rounded-full',
      innerRadiusClass: 'rounded-full',
      crownColor: '#FFF6DA',
      rimTint: '#D4A24C',
    };
  }

  if (clamped === 23) {
    return {
      tier: 'imperial' as const,
      c1: '#D4D4D8',
      c2: '#09090B',
      rim: 'linear-gradient(135deg, #D4D4D8 0%, #71717A 26%, #27272A 50%, #09090B 66%, #A1A1AA 86%, #52525B 100%)',
      innerBg: 'linear-gradient(135deg, #18181B 0%, #050506 52%, #1F1F23 100%)',
      textGrad: 'linear-gradient(180deg, #E4E4E7 0%, #A1A1AA 64%, #71717A 100%)',
      glow: '0 0 18px rgba(161,161,170,0.3), 0 4px 16px rgba(0,0,0,0.88)',
      radiusClass: 'rounded-full',
      innerRadiusClass: 'rounded-full',
      crownColor: '#D4D4D8',
      rimTint: '#71717A',
    };
  }

  if (clamped >= 18) {
    return {
      tier: 'imperial' as const,
      c1,
      c2,
      rim: `linear-gradient(135deg, #FFFDF0 0%, ${c1} 36%, ${c2} 72%, ${c1} 100%)`,
      innerBg: `linear-gradient(135deg, ${hexToRgba(c2, 0.92)} 0%, #0D0B14 52%, ${hexToRgba(c1, 0.3)} 100%)`,
      textGrad: `linear-gradient(180deg, #FFFFFF 0%, ${c1} 85%)`,
      glow: `0 0 16px ${hexToRgba(c1, 0.45)}, 0 4px 14px ${hexToRgba(c2, 0.55)}`,
      radiusClass: 'rounded-full',
      innerRadiusClass: 'rounded-full',
      crownColor: '#FFF7D6',
      rimTint: c1,
    };
  }

  if (clamped >= 15) {
    return {
      tier: 'crimson' as const,
      c1,
      c2,
      rim: `linear-gradient(135deg, #FFF0F5 0%, ${c1} 42%, ${c2} 100%)`,
      innerBg: `linear-gradient(135deg, ${hexToRgba(c2, 0.9)} 0%, #140910 54%, ${hexToRgba(c1, 0.28)} 100%)`,
      textGrad: `linear-gradient(180deg, #FFFFFF 0%, ${c1} 90%)`,
      glow: `0 4px 14px ${hexToRgba(c1, 0.38)}`,
      radiusClass: 'rounded-[12px]',
      innerRadiusClass: 'rounded-[11px]',
      crownColor: '#FDE68A',
      rimTint: c1,
    };
  }

  if (clamped >= 13) {
    return {
      tier: 'metal' as const,
      c1,
      c2,
      rim: `linear-gradient(135deg, #FFF7D6 0%, ${c1} 40%, ${c2} 78%, ${c1} 100%)`,
      innerBg: `linear-gradient(135deg, ${hexToRgba(c2, 0.85)} 0%, #17120D 52%, ${hexToRgba(c1, 0.24)} 100%)`,
      textGrad: `linear-gradient(180deg, #FFFBEB 0%, ${c1} 85%)`,
      glow: `0 4px 14px ${hexToRgba(c1, 0.34)}`,
      radiusClass: 'rounded-[11px]',
      innerRadiusClass: 'rounded-[10px]',
      crownColor: '#FFF3C4',
      rimTint: c1,
    };
  }

  if (clamped === 12) {
    return {
      tier: 'purple' as const,
      c1,
      c2,
      rim: `linear-gradient(135deg, #F5D0FE 0%, ${c1} 45%, ${c2} 100%)`,
      innerBg: `linear-gradient(135deg, ${hexToRgba(c2, 0.9)} 0%, #130B24 54%, ${hexToRgba(c1, 0.26)} 100%)`,
      textGrad: `linear-gradient(180deg, #FDF4FF 0%, ${c1} 88%)`,
      glow: `0 4px 14px ${hexToRgba(c1, 0.38)}`,
      radiusClass: 'rounded-[12px]',
      innerRadiusClass: 'rounded-[11px]',
      crownColor: '#FDE68A',
      rimTint: c1,
    };
  }

  if (clamped >= 9) {
    return {
      tier: 'blue' as const,
      c1,
      c2,
      rim: `linear-gradient(135deg, #E0F2FE 0%, ${c1} 44%, ${c2} 100%)`,
      innerBg: `linear-gradient(135deg, ${hexToRgba(c2, 0.88)} 0%, #0A1428 54%, ${hexToRgba(c1, 0.26)} 100%)`,
      textGrad: `linear-gradient(180deg, #F0F9FF 0%, ${c1} 90%)`,
      glow: `0 4px 14px ${hexToRgba(c1, 0.34)}`,
      radiusClass: 'rounded-[10px]',
      innerRadiusClass: 'rounded-[9px]',
      crownColor: '#E0F2FE',
      rimTint: c1,
    };
  }

  if (clamped >= 4) {
    return {
      tier: 'green' as const,
      c1,
      c2,
      rim: `linear-gradient(135deg, #DCFCE7 0%, ${c1} 42%, ${c2} 100%)`,
      innerBg: `linear-gradient(135deg, ${hexToRgba(c2, 0.9)} 0%, #081A13 54%, ${hexToRgba(c1, 0.24)} 100%)`,
      textGrad: `linear-gradient(180deg, #ECFDF5 0%, ${c1} 90%)`,
      glow: `0 4px 14px ${hexToRgba(c1, 0.32)}`,
      radiusClass: 'rounded-[11px]',
      innerRadiusClass: 'rounded-[10px]',
      crownColor: '#FEF08A',
      rimTint: c1,
    };
  }

  // V1–V3 Silver
  return {
    tier: 'silver' as const,
    c1,
    c2,
    rim: `linear-gradient(135deg, #FFFFFF 0%, ${c1} 48%, ${c2} 100%)`,
    innerBg: 'linear-gradient(135deg, #272B36 0%, #14171F 54%, #1F2430 100%)',
    textGrad: 'linear-gradient(180deg, #FFFFFF 0%, #CBD5E1 90%)',
    glow: '0 4px 12px rgba(148,163,184,0.28)',
    radiusClass: 'rounded-[10px]',
    innerRadiusClass: 'rounded-[9px]',
    crownColor: '#F8FAFC',
    rimTint: '#CBD5E1',
  };
}

/** Bespoke Dynamic Crest SVG whose silhouette and gemstone adapt to the user's VIP tier (V0–V24). */
const VipJewelCrestSvg: React.FC<{ vipLevel: number }> = ({ vipLevel }) => {
  const theme = getVipPillTheme(vipLevel);
  const gradId = `vipCrestGem_${Math.max(0, Math.min(24, Math.floor(vipLevel)))}`;
  const rimId = `vipCrestRim_${Math.max(0, Math.min(24, Math.floor(vipLevel)))}`;

  const hasLaurel =
    theme.tier === 'green' || theme.tier === 'metal' || theme.tier === 'crimson';
  const hasWings =
    theme.tier === 'blue' || theme.tier === 'purple' || theme.tier === 'imperial';
  const isDiamondShape = theme.tier === 'blue' || theme.tier === 'purple';
  const isImperial = theme.tier === 'imperial';

  return (
    <svg
      viewBox="0 0 46 44"
      className="w-6 h-6 shrink-0"
      style={{ filter: `drop-shadow(0 2px 5px ${hexToRgba(theme.c1, 0.45)})` }}
    >
      <defs>
        <linearGradient id={rimId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="48%" stopColor={theme.rimTint} />
          <stop offset="100%" stopColor={theme.c2} />
        </linearGradient>
        <linearGradient id={gradId} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor={theme.c1} />
          <stop offset="100%" stopColor={theme.c2} />
        </linearGradient>
      </defs>

      {hasLaurel && (
        <>
          <path d="M8 22 C4 16, 7 10, 12 11 C10 16, 10 21, 13 26 Z" fill={`url(#${rimId})`} opacity="0.88" />
          <path d="M38 22 C42 16, 39 10, 34 11 C36 16, 36 21, 33 26 Z" fill={`url(#${rimId})`} opacity="0.88" />
        </>
      )}

      {hasWings && (
        <>
          <path
            d={isImperial ? 'M12 18 C3 10, 2 18, 7 25 C9 28, 12 29, 15 28 Z' : 'M12 19 C5 14, 4 21, 9 25 Z'}
            fill={`url(#${rimId})`}
            opacity="0.92"
          />
          <path
            d={isImperial ? 'M34 18 C43 10, 44 18, 39 25 C37 28, 34 29, 31 28 Z' : 'M34 19 C41 14, 42 21, 37 25 Z'}
            fill={`url(#${rimId})`}
            opacity="0.92"
          />
        </>
      )}

      {isDiamondShape ? (
        <>
          <polygon points="23,4 36,16 32,36 23,41 14,36 10,16" fill={`url(#${rimId})`} />
          <polygon points="23,7.2 33,17 29.8,33.5 23,37.8 16.2,33.5 13,17" fill={`url(#${gradId})`} />
          <polygon points="23,7.2 33,17 23,22 13,17" fill="rgba(255,255,255,0.24)" />
        </>
      ) : isImperial ? (
        <>
          <circle cx="23" cy="23" r="14.2" fill={`url(#${rimId})`} />
          <circle cx="23" cy="23" r="11.2" fill={`url(#${gradId})`} />
          <path
            d="M15 17 A10 10 0 0 1 31 17"
            fill="none"
            stroke="rgba(255,255,255,0.55)"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </>
      ) : (
        <>
          <path
            d="M23 4 L36 11 V24 C36 31.5 30 36.8 23 40 C16 36.8 10 31.5 10 24 V11 Z"
            fill={`url(#${rimId})`}
          />
          <path
            d="M23 7.2 L33.2 12.8 V23.4 C33.2 29.4 28.6 33.8 23 36.5 C17.4 33.8 12.8 29.4 12.8 23.4 V12.8 Z"
            fill={`url(#${gradId})`}
          />
          <path d="M23 7.2 L33.2 12.8 L23 21 L12.8 12.8 Z" fill="rgba(255,255,255,0.22)" />
        </>
      )}

      {/* Center Emblem */}
      {theme.tier === 'starter' || theme.tier === 'silver' ? (
        <polygon points="23,15 29,22 23,29 17,22" fill={theme.crownColor} opacity="0.92" />
      ) : (
        <>
          <path
            d="M16.5 26.8 L15.5 19.5 L19.8 22 L23 17 L26.2 22 L30.5 19.5 L29.5 26.8 Z"
            fill={theme.crownColor}
            stroke="rgba(255,255,255,0.65)"
            strokeWidth="0.6"
          />
          <circle cx="23" cy="15.2" r="1.4" fill="#FFFFFF" />
        </>
      )}
    </svg>
  );
};

/** Bespoke Winged Crystal Crown Crest for Level Card */
const LevelWingedCrestSvg: React.FC = () => (
  <svg viewBox="0 0 46 44" className="w-6 h-6 shrink-0 drop-shadow-[0_2px_6px_rgba(76,29,149,0.45)]">
    <defs>
      <linearGradient id="lvWingSilver" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="50%" stopColor="#E9D5FF" />
        <stop offset="100%" stopColor="#A855F7" />
      </linearGradient>
      <linearGradient id="lvOrbCore" x1="0.2" y1="0" x2="0.8" y2="1">
        <stop offset="0%" stopColor="#FDF4FF" />
        <stop offset="45%" stopColor="#C084FC" />
        <stop offset="100%" stopColor="#6D28D9" />
      </linearGradient>
    </defs>
    {/* Left & Right Crystal Wings */}
    <path
      d="M11 19 C4 14, 2 20, 6 25 C8 27.5, 11 28, 14 27 Z"
      fill="url(#lvWingSilver)"
      opacity="0.95"
    />
    <path
      d="M35 19 C42 14, 44 20, 40 25 C38 27.5, 35 28, 32 27 Z"
      fill="url(#lvWingSilver)"
      opacity="0.95"
    />
    {/* Outer Radiant Ring */}
    <circle cx="23" cy="22" r="14" fill="url(#lvWingSilver)" />
    <circle cx="23" cy="22" r="11.2" fill="url(#lvOrbCore)" />
    {/* Gloss Arc */}
    <path
      d="M15 17 A10 10 0 0 1 31 17"
      fill="none"
      stroke="rgba(255,255,255,0.65)"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
    {/* Royal Inner Crown */}
    <path
      d="M16.8 26.2 L15.8 19 L20 21.8 L23 16.8 L26 21.8 L30.2 19 L29.2 26.2 Z"
      fill="#FFFFFF"
      stroke="#DDD6FE"
      strokeWidth="0.6"
    />
    <circle cx="23" cy="15.2" r="1.4" fill="#FEF08A" />
  </svg>
);

/**
 * Dual Side-by-Side Compact Glossy Jewel Badges:
 * - VIP pill dynamically adapts its silhouette, colors, crest, and glow to the user's VIP (V0–V23).
 * - Lv pill displays the user's account level.
 */
export const ProfileJewelBadgesRow: React.FC<{
  vipLevel: number;
  displayLevel: number;
  onVipClick?: () => void;
  onLevelClick?: () => void;
}> = ({ vipLevel, displayLevel, onVipClick, onLevelClick }) => {
  const vipTheme = getVipPillTheme(vipLevel);

  return (
    <div className="flex items-center gap-2 flex-wrap">
      {/* Right Slot (RTL Start): Bespoke VIP Crest Badge (neutral pill fallback for VIP 0) */}
      {vipLevel >= 1 ? (
        <button
          type="button"
          onClick={onVipClick}
          aria-label={`VIP ${vipLevel}`}
          className="group relative overflow-visible shrink-0 min-h-[40px] px-1.5 py-1.5 rounded-xl flex items-center justify-center active:scale-[0.95] transition-transform cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
        >
          <span className="inline-flex items-center justify-center overflow-visible group-hover:scale-[1.04] transition-transform">
            <VipBadge level={vipLevel} size="md" />
          </span>
        </button>
      ) : (
        <button
          type="button"
          onClick={onVipClick}
          style={{ background: vipTheme.rim, boxShadow: vipTheme.glow }}
          className={`group relative overflow-hidden h-[40px] sm:h-[38px] min-w-[114px] ${vipTheme.radiusClass} p-[1.2px] active:scale-[0.95] transition-transform cursor-pointer`}
        >
          <div
            style={{ background: vipTheme.innerBg }}
            className={`relative w-full h-full ${vipTheme.innerRadiusClass} px-3 py-0.5 flex items-center justify-center gap-1.5 overflow-hidden`}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-4 right-5 w-10 h-16 rotate-[24deg] bg-gradient-to-b from-white/22 via-white/6 to-transparent group-hover:translate-x-[-10px] transition-transform duration-500"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-3 top-0 h-px"
              style={{
                background: `linear-gradient(90deg, transparent, ${hexToRgba(vipTheme.c1, 0.85)}, transparent)`,
              }}
            />

            <div className="relative z-10 group-hover:scale-105 transition-transform">
              <VipJewelCrestSvg vipLevel={vipLevel} />
            </div>
            <span
              dir="ltr"
              style={{
                backgroundImage: vipTheme.textGrad,
              }}
              className="relative z-10 font-display text-[13.5px] font-black tracking-wide bg-clip-text text-transparent drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)] tabular-nums"
            >
              VIP {vipLevel}
            </span>
          </div>
        </button>
      )}

      {/* Left Pill (RTL End): Compact Royal-Amethyst Crystal Level Badge */}
      <button
        type="button"
        onClick={onLevelClick}
        className="group relative overflow-hidden h-[40px] sm:h-[38px] min-w-[110px] rounded-[11px] p-[1.2px] bg-[linear-gradient(135deg,#F5D0FE_0%,#C084FC_42%,#7C3AED_78%,#F0ABFC_100%)] shadow-[0_4px_14px_rgba(124,58,237,0.3)] active:scale-[0.95] transition-transform cursor-pointer"
      >
        <div className="relative w-full h-full rounded-[10px] bg-[linear-gradient(130deg,#C084FC_0%,#9333EA_46%,#6D28D9_100%)] px-3 py-0.5 flex items-center justify-center gap-1.5 overflow-hidden">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-65"
            style={{
              backgroundImage:
                'radial-gradient(circle at 20% 28%, rgba(255,255,255,0.85) 0.9px, transparent 1.4px), radial-gradient(circle at 78% 72%, rgba(245,208,254,0.85) 1px, transparent 1.6px)',
            }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-4 right-5 w-10 h-16 rotate-[24deg] bg-gradient-to-b from-white/30 via-white/10 to-transparent group-hover:translate-x-[-10px] transition-transform duration-500"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-3 top-0 h-px bg-gradient-to-r from-transparent via-white/75 to-transparent"
          />

          <div className="relative z-10 group-hover:scale-105 transition-transform">
            <LevelWingedCrestSvg />
          </div>
          <span
            dir="ltr"
            className="relative z-10 font-display text-[13.5px] font-black tracking-wide text-white drop-shadow-[0_1px_3px_rgba(46,16,101,0.65)] tabular-nums"
          >
            Lv.{displayLevel}
          </span>
        </div>
      </button>
    </div>
  );
};

/**
 * Compact Meta Chips Strip (Role green tag + Days Joined + Country + chevron)
 */
export const ProfileMetaStrip: React.FC<{
  accountDays: number;
  roleLabel: string;
  onClick?: () => void;
  forceDark?: boolean;
}> = ({ accountDays, roleLabel, onClick, forceDark = false }) => (
  <button
    type="button"
    onClick={onClick}
    className="w-full flex items-center justify-between gap-2 py-0.5 text-right cursor-pointer group"
  >
    <div className="flex items-center gap-2 flex-wrap">
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[linear-gradient(90deg,#22C55E,#16A34A)] text-white text-[10.5px] font-extrabold shadow-[0_2px_10px_rgba(34,197,94,0.34)]">
        <span>{roleLabel}</span>
      </span>
      <span
        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[10.5px] font-bold tabular-nums ${
          forceDark
            ? 'bg-white/[0.07] border-white/[0.09] text-[#C8C8D8]'
            : 'bg-black/[0.05] dark:bg-white/[0.07] border-black/[0.06] dark:border-white/[0.08] text-[#5C6070] dark:text-[#B8B8C8]'
        }`}
      >
        <Clock className="w-3 h-3 text-[#8E8E9B]" />
        <span>{formatNum(accountDays)} يوم</span>
      </span>
      <span
        title="المملكة العربية السعودية"
        aria-label="المملكة العربية السعودية"
        className={`inline-flex items-center justify-center px-2 py-[3px] rounded-full ${
          forceDark
            ? 'bg-white/[0.06]'
            : 'bg-black/[0.04] dark:bg-white/[0.06]'
        }`}
      >
        <img
          src="/assets/sa-flag.svg"
          alt="علم المملكة العربية السعودية"
          width={22}
          height={15}
          referrerPolicy="no-referrer"
          className="w-[22px] h-[15px] rounded-[2.5px] object-cover ring-1 ring-black/15 dark:ring-white/20 shadow-[0_1px_3px_rgba(0,0,0,0.22)] shrink-0"
        />
      </span>
    </div>
    <ChevronLeft className="w-4 h-4 text-[#8E8E9B] group-hover:text-[#F5B82E] group-hover:-translate-x-0.5 transition-all shrink-0" />
  </button>
);

/** Bespoke Ornate Collector Medal SVGs (Winged Crown, Rose Heart Crest, Emerald Star, Amethyst Halo, Royal Gift) */
const OrnateMedalSvg: React.FC<{ variant: 'vip' | 'relation' | 'sub' | 'frame' | 'gift' }> = ({
  variant,
}) => {
  if (variant === 'vip') {
    return (
      <svg viewBox="0 0 46 46" className="w-7 h-7 drop-shadow-[0_2px_5px_rgba(0,0,0,0.28)]">
        <defs>
          <linearGradient id="omVipG" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFF7D6" />
            <stop offset="50%" stopColor="#F5B82E" />
            <stop offset="100%" stopColor="#B45309" />
          </linearGradient>
        </defs>
        <path d="M5 25 C2 18, 6 11, 13 13 C11 19, 12 24, 15 29 Z" fill="url(#omVipG)" />
        <path d="M41 25 C44 18, 40 11, 33 13 C35 19, 34 24, 31 29 Z" fill="url(#omVipG)" />
        <circle cx="23" cy="24" r="13" fill="url(#omVipG)" />
        <circle cx="23" cy="24" r="9.8" fill="#2A160B" />
        <path d="M16.5 27.5 L15.5 20.5 L19.8 23 L23 18 L26.2 23 L30.5 20.5 L29.5 27.5 Z" fill="#FFE07D" />
        <circle cx="23" cy="11" r="2.2" fill="#FFF7D6" />
      </svg>
    );
  }
  if (variant === 'relation') {
    return (
      <svg viewBox="0 0 46 46" className="w-7 h-7 drop-shadow-[0_2px_5px_rgba(0,0,0,0.28)]">
        <defs>
          <linearGradient id="omRelR" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FBCFE8" />
            <stop offset="50%" stopColor="#EC4899" />
            <stop offset="100%" stopColor="#9D174D" />
          </linearGradient>
          <linearGradient id="omRelGold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="100%" stopColor="#D97706" />
          </linearGradient>
        </defs>
        <path d="M6 23 C3 16, 7 10, 14 13 C12 18, 12 24, 15 28 Z" fill="url(#omRelGold)" />
        <path d="M40 23 C43 16, 39 10, 32 13 C34 18, 34 24, 31 28 Z" fill="url(#omRelGold)" />
        <circle cx="23" cy="24" r="12.5" fill="url(#omRelGold)" />
        <circle cx="23" cy="24" r="9.6" fill="url(#omRelR)" />
        <path
          d="M23 29.8 C18.2 26.8 16 24.4 16 21.8 C16 19.6 17.7 18.2 19.7 18.2 C21.1 18.2 22.3 19 23 20.1 C23.7 19 24.9 18.2 26.3 18.2 C28.3 18.2 30 19.6 30 21.8 C30 24.4 27.8 26.8 23 29.8 Z"
          fill="#FFFFFF"
        />
      </svg>
    );
  }
  if (variant === 'sub') {
    return (
      <svg viewBox="0 0 46 46" className="w-7 h-7 drop-shadow-[0_2px_5px_rgba(0,0,0,0.28)]">
        <defs>
          <linearGradient id="omSubT" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#99F6E4" />
            <stop offset="50%" stopColor="#14B8A6" />
            <stop offset="100%" stopColor="#0F766E" />
          </linearGradient>
        </defs>
        <path d="M23 6 L37 15 V27 L23 39 L9 27 V15 Z" fill="#FDE68A" />
        <path d="M23 9.2 L34 16.5 V25.8 L23 35.6 L12 25.8 V16.5 Z" fill="url(#omSubT)" />
        <path
          d="M23 14.5 L25.3 19.5 L30.8 20.2 L26.8 24 L27.8 29.5 L23 26.8 L18.2 29.5 L19.2 24 L15.2 20.2 L20.7 19.5 Z"
          fill="#FFFFFF"
        />
      </svg>
    );
  }
  if (variant === 'frame') {
    return (
      <svg viewBox="0 0 46 46" className="w-7 h-7 drop-shadow-[0_2px_5px_rgba(0,0,0,0.28)]">
        <defs>
          <linearGradient id="omFrmP" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F5D0FE" />
            <stop offset="50%" stopColor="#A855F7" />
            <stop offset="100%" stopColor="#6B21A8" />
          </linearGradient>
        </defs>
        <circle cx="23" cy="23" r="14.5" fill="url(#omFrmP)" />
        <circle cx="23" cy="23" r="11" fill="#1E1038" stroke="#F5D0FE" strokeWidth="1.2" />
        <path d="M23 14.5 L25.2 20.8 L31.5 23 L25.2 25.2 L23 31.5 L20.8 25.2 L14.5 23 L20.8 20.8 Z" fill="#FDE68A" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 46 46" className="w-7 h-7 drop-shadow-[0_2px_5px_rgba(0,0,0,0.28)]">
      <defs>
        <linearGradient id="omGiftG" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F9A8D4" />
          <stop offset="50%" stopColor="#EC4899" />
          <stop offset="100%" stopColor="#7C3AED" />
        </linearGradient>
      </defs>
      <path d="M7 22 C4 16, 8 11, 14 14 L15 26 Z" fill="#FDE68A" opacity="0.9" />
      <path d="M39 22 C42 16, 38 11, 32 14 L31 26 Z" fill="#FDE68A" opacity="0.9" />
      <rect x="13" y="18" width="20" height="16" rx="4" fill="url(#omGiftG)" stroke="#FDE68A" strokeWidth="1.2" />
      <rect x="11.5" y="15" width="23" height="5" rx="2" fill="#F43F5E" stroke="#FFF7ED" strokeWidth="0.9" />
      <rect x="21.2" y="15" width="3.6" height="19" fill="#FEF08A" />
      <path d="M23 15 C19 9, 14 12, 18.5 15 Z" fill="#FEF08A" />
      <path d="M23 15 C27 9, 32 12, 27.5 15 Z" fill="#FEF08A" />
    </svg>
  );
};

/**
 * Interactive Ornate Collector Honors Row right underneath the dual VIP / Level cards.
 * Tapping any medal opens an inline gleam detail banner showing its title and status.
 */
export const ProfileHonorsMedalRow: React.FC<{
  vipLevel: number;
  relationsCount: number;
  hasActiveSub?: boolean;
  hasCustomFrame?: boolean;
  forceDark?: boolean;
  onClick?: () => void;
}> = ({
  vipLevel,
  relationsCount,
  hasActiveSub,
  hasCustomFrame,
  forceDark = false,
  onClick,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const medals: Array<{
    id: string;
    variant: 'vip' | 'relation' | 'sub' | 'frame' | 'gift';
    label: string;
    desc: string;
    active: boolean;
  }> = [
    {
      id: 'vip_crest',
      variant: 'vip',
      label: vipLevel > 0 ? `وسام التاج VIP ${vipLevel}` : 'وسام التاج الملكي',
      desc:
        vipLevel > 0
          ? `مفعل بمستوى VIP ${vipLevel} — يمنحك حضوراً مميزاً في الغرف والملف`
          : 'اشحن أو أهدِ للوصول إلى VIP 1 وتفعيل التاج الملكي',
      active: vipLevel > 0,
    },
    {
      id: 'rel_emblem',
      variant: 'relation',
      label: 'وسام الوفاء و CP',
      desc:
        relationsCount > 0
          ? `نشط مع ${formatNum(relationsCount)} علاقة موثقة في ملفك`
          : 'أضف شريك CP أو صديقاً مقرباً لفتح وسام الوفاء',
      active: relationsCount > 0,
    },
    {
      id: 'sub_star',
      variant: 'sub',
      label: 'نجم الاشتراك الذهبي',
      desc: hasActiveSub
        ? 'اشتراكك الشهري نشط مع امتيازات يومية وحضور بارز'
        : 'فعّل إحدى باقات الاشتراك لإضاءة نجم الامتياز',
      active: Boolean(hasActiveSub),
    },
    {
      id: 'style_frame',
      variant: 'frame',
      label: 'هالة الزينة والإطار',
      desc: hasCustomFrame
        ? 'ترتدي حالياً إطاراً فاخراً يبرز صورتك في الغرف'
        : 'اختر إطاراً مميزاً من قسم طقم لتفعيل هالة التألق',
      active: Boolean(hasCustomFrame),
    },
    {
      id: 'social_gift',
      variant: 'gift',
      label: 'وسام نجم FFF',
      desc: 'وسام الحضور والتفاعل الرسمي لأعضاء مجتمع FFF',
      active: true,
    },
  ];

  const activeMedal = medals.find((m) => m.id === selectedId) || null;

  const [medalAccent] = vipLevel >= 7 ? vipColors(Math.min(24, Math.floor(vipLevel))) : ['#F5B82E'];

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-start gap-2 pt-0.5 overflow-x-auto no-scrollbar">
        {medals.map((m) => {
          const isSelected = selectedId === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setSelectedId((prev) => (prev === m.id ? null : m.id))}
              title={m.label}
              aria-label={m.label}
              aria-pressed={isSelected}
              style={
                isSelected
                  ? {
                      boxShadow: `0 0 0 2px ${medalAccent}, 0 6px 16px ${hexToRgba(medalAccent, 0.28)}`,
                      background: hexToRgba(medalAccent, 0.12),
                    }
                  : undefined
              }
              className={`relative min-w-[44px] min-h-[44px] grid place-items-center rounded-xl p-1 shrink-0 transition-all active:scale-90 cursor-pointer ${
                m.active ? 'opacity-100' : 'opacity-40 grayscale'
              } ${isSelected ? 'scale-[1.05]' : 'hover:scale-105'}`}
            >
              <OrnateMedalSvg variant={m.variant} />
            </button>
          );
        })}
      </div>

      {activeMedal && (
        <div
          style={
            vipLevel >= 7
              ? {
                  borderColor: hexToRgba(medalAccent, 0.36),
                  boxShadow: `0 6px 18px ${hexToRgba(medalAccent, 0.12)}`,
                }
              : undefined
          }
          className={`rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-3 border transition-all ${
            forceDark
              ? 'bg-[#13131C] border-[#F5B82E]/30 text-white'
              : 'bg-[#FAF7F0] dark:bg-[#13131C] border-[#D97706]/25 dark:border-[#F5B82E]/25 text-[#15161D] dark:text-white'
          }`}
        >
          <div className="min-w-0 text-right">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs font-black">{activeMedal.label}</span>
              <span
                className={`px-1.5 py-[1px] rounded-full text-[9.5px] font-extrabold ${
                  activeMedal.active
                    ? 'bg-[#22C55E]/15 text-[#22C55E]'
                    : 'bg-[#9A9AA8]/15 text-[#9A9AA8]'
                }`}
              >
                {activeMedal.active ? 'مفعّل' : 'مغلق'}
              </span>
            </div>
            <p
              className={`text-[11px] mt-0.5 leading-snug ${
                forceDark ? 'text-[#A8A8B8]' : 'text-[#5C6070] dark:text-[#A8A8B8]'
              }`}
            >
              {activeMedal.desc}
            </p>
          </div>
          {onClick && (
            <button
              type="button"
              onClick={onClick}
              className="shrink-0 min-h-[36px] px-3.5 py-1.5 rounded-xl bg-[#F5B82E]/18 text-[#B47709] dark:text-[#FFE07D] text-[11px] font-extrabold hover:bg-[#F5B82E]/28 active:scale-95 transition-all cursor-pointer"
            >
              تخصيص
            </button>
          )}
        </div>
      )}
    </div>
  );
};

/**
 * Elevated "طقم" (Outfit / Wardrobe) Row with live visual preview chips
 * for the user's equipped Frame, Entry Effect, and Public ID Style.
 */
export const ProfileOutfitShowcaseRow: React.FC<{
  activeFrameId?: string;
  activeEntryEffectId?: string;
  publicIdStyle?: string;
  onClick?: () => void;
  forceDark?: boolean;
}> = ({
  activeFrameId,
  activeEntryEffectId,
  publicIdStyle,
  onClick,
  forceDark = false,
}) => {
  const frame = DEFAULT_STORE_ITEMS.find((f) => f.category === 'frame' && f.id === activeFrameId);
  const entry = DEFAULT_STORE_ITEMS.find(
    (e) => e.category === 'entry' && e.id === activeEntryEffectId
  );
  const idStyle = PUBLIC_ID_STYLES.find((s) => s.id === publicIdStyle);

  const items = [
    {
      id: 'frame',
      label: frame ? frame.name : 'إطار افتراضي',
      active: Boolean(frame),
      color: frame?.accentHex || '#F5B82E',
      icon: '⭕',
    },
    {
      id: 'entry',
      label: entry ? entry.name : 'دخول كلاسيكي',
      active: Boolean(entry),
      color: entry?.accentHex || '#A78BFA',
      icon: '✨',
    },
    {
      id: 'idstyle',
      label: idStyle && idStyle.id !== 'default' ? `ID ${idStyle.label}` : 'ID كلاسيكي',
      active: Boolean(idStyle && idStyle.id !== 'default'),
      color: idStyle?.previewSwatch || '#2DD4BF',
      icon: '🪪',
    },
  ];

  const equippedCount = items.filter((i) => i.active).length;

  return (
    <div className="space-y-2.5">
      <button
        type="button"
        onClick={onClick}
        className="w-full min-h-[40px] flex items-center justify-between gap-2 text-right cursor-pointer group"
      >
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`text-[16px] font-black ${
              forceDark ? 'text-white' : 'text-[#15161D] dark:text-white'
            }`}
          >
            طقم
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#A78BFA]/15 text-[#7C3AED] dark:text-[#DDD6FE] text-[10px] font-extrabold">
            <Wand2 className="w-2.5 h-2.5" />
            <span>{equippedCount > 0 ? `${equippedCount} مفعّل` : 'تخصيص'}</span>
          </span>
        </div>
        <ChevronLeft className="w-4 h-4 text-[#8E8E9B] group-hover:text-[#F5B82E] group-hover:-translate-x-0.5 transition-all shrink-0" />
      </button>

      <div className="grid grid-cols-3 gap-2">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={onClick}
            className={`rounded-2xl border px-2.5 py-2 flex items-center gap-2 text-right transition-all active:scale-[0.97] cursor-pointer ${
              forceDark
                ? item.active
                  ? 'bg-[#1C1C28] border-[#F5B82E]/35 text-white'
                  : 'bg-[#13131C]/80 border-white/[0.07] text-[#9A9AA8]'
                : item.active
                  ? 'bg-[#FAF6EC] dark:bg-[#1C1C28] border-[#D97706]/30 dark:border-[#F5B82E]/35 text-[#15161D] dark:text-white'
                  : 'bg-black/[0.025] dark:bg-white/[0.03] border-black/[0.06] dark:border-white/[0.07] text-[#7A7E8F] dark:text-[#9A9AA8]'
            }`}
          >
            <span
              className="w-7 h-7 rounded-xl flex items-center justify-center text-sm shrink-0 border"
              style={{
                backgroundColor: item.active ? `${item.color}22` : 'rgba(148,163,184,0.1)',
                borderColor: item.active ? `${item.color}55` : 'rgba(148,163,184,0.18)',
              }}
            >
              {item.icon}
            </span>
            <span className="text-[10.5px] font-extrabold truncate">{item.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

const MOMENT_TILE_STYLES = [
  {
    bg: 'from-[#1E1B4B] via-[#312E81] to-[#0F172A]',
    glow: 'radial-gradient(circle at 82% 18%, rgba(245,184,46,0.34) 0%, transparent 56%)',
  },
  {
    bg: 'from-[#2D103D] via-[#581C87] to-[#120A21]',
    glow: 'radial-gradient(circle at 82% 18%, rgba(244,114,182,0.36) 0%, transparent 56%)',
  },
  {
    bg: 'from-[#0D283A] via-[#115E59] to-[#0A1320]',
    glow: 'radial-gradient(circle at 82% 18%, rgba(45,212,191,0.34) 0%, transparent 56%)',
  },
];

/**
 * 3-Column Square Magazine-Style Moments Preview Row ("المنشورات").
 */
export const ProfileMomentsPreviewStrip: React.FC<{
  moments: MomentPost[];
  totalCount: number;
  onOpenAll: () => void;
  emptyHint?: string;
  forceDark?: boolean;
}> = ({
  moments,
  totalCount,
  onOpenAll,
  emptyHint = 'شارك لحظاتك الأولى لتظهر هنا',
  forceDark = false,
}) => {
  return (
    <div className="space-y-2.5">
      <button
        type="button"
        onClick={onOpenAll}
        className="w-full flex items-center justify-between gap-2 py-1 text-right cursor-pointer group"
      >
        <span
          className={`text-[16px] font-black ${
            forceDark ? 'text-white' : 'text-[#15161D] dark:text-white'
          }`}
        >
          المنشورات
        </span>
        <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#8E8E9B] group-hover:text-[#F5B82E] tabular-nums transition-colors">
          <span>{formatNum(totalCount)}</span>
          <ChevronLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
        </span>
      </button>

      {moments.length === 0 ? (
        <button
          type="button"
          onClick={onOpenAll}
          className={`w-full rounded-2xl border border-dashed py-5 px-4 text-center text-xs font-bold hover:border-[#F5B82E]/45 transition-colors cursor-pointer flex flex-col items-center justify-center gap-1.5 ${
            forceDark
              ? 'border-white/[0.12] bg-[#13131C]/75 text-[#9A9AA8]'
              : 'border-black/[0.1] dark:border-white/[0.1] bg-black/[0.02] dark:bg-[#13131C]/70 text-[#7A7E8F] dark:text-[#9A9AA8]'
          }`}
        >
          <Sparkles className="w-4 h-4 text-[#F5B82E]/80" />
          <span>{emptyHint}</span>
        </button>
      ) : (
        <div className="grid grid-cols-3 gap-2">
          {moments.slice(0, 3).map((m, idx) => {
            const tile = MOMENT_TILE_STYLES[idx % MOMENT_TILE_STYLES.length];
            return (
              <button
                key={m.id}
                type="button"
                onClick={onOpenAll}
                className={`group relative aspect-square rounded-2xl overflow-hidden bg-gradient-to-br ${tile.bg} border border-white/[0.12] p-2.5 flex flex-col justify-between text-right shadow-[0_8px_18px_rgba(0,0,0,0.28)] active:scale-[0.97] transition-transform cursor-pointer`}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{ background: tile.glow }}
                />
                <span className="relative z-10 inline-flex items-center gap-1 self-start px-2 py-0.5 rounded-full bg-black/38 backdrop-blur-md border border-white/10 text-[9.5px] font-extrabold text-[#FFE07D] max-w-full truncate">
                  <Flame className="w-2.5 h-2.5 shrink-0" />
                  <span className="truncate">{m.tag || 'لحظة'}</span>
                </span>
                <p className="relative z-10 text-[11px] font-bold text-white/95 line-clamp-3 leading-snug break-words drop-shadow-sm">
                  {m.content}
                </p>
                <div className="relative z-10 flex items-center justify-between text-[10px] font-bold text-white/85 tabular-nums rounded-lg bg-black/28 backdrop-blur-sm px-1.5 py-0.5">
                  <span className="inline-flex items-center gap-0.5">
                    <Heart className="w-2.5 h-2.5 fill-[#FB7185] text-[#FB7185]" />
                    {formatNum(m.likesCount)}
                  </span>
                  <span className="inline-flex items-center gap-0.5">
                    <MessageCircle className="w-2.5 h-2.5" />
                    {formatNum(m.commentsCount)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
