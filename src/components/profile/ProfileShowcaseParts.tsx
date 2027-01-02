import React, { useId, useState } from 'react';
import {
  Camera,
  ChevronLeft,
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

/** Computes account display level (Lv.1–Lv.99), honoring an admin override (1–99) when set. */
export function computeAccountDisplayLevel(
  vipPoints: number,
  vipLevel: number,
  displayLevelOverride?: number | null
): number {
  if (
    typeof displayLevelOverride === 'number' &&
    Number.isFinite(displayLevelOverride) &&
    displayLevelOverride >= 1
  ) {
    return Math.max(1, Math.min(99, Math.floor(displayLevelOverride)));
  }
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
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(8,8,13,0.48)_0%,rgba(8,8,13,0.06)_44%,rgba(8,8,13,0.58)_100%)]"
      />

      {/* Discreet top-left quick cover upload trigger (keeps lower cover seam & CP strip completely clear) */}
      {onQuickCoverEdit && (
        <button
          type="button"
          onClick={onQuickCoverEdit}
          aria-label="تغيير صورة الغلاف"
          className="absolute top-[calc(12px+env(safe-area-inset-top))] left-4 z-20 min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/48 hover:bg-black/68 backdrop-blur-md border border-white/15 text-[11px] font-bold text-white/92 active:scale-95 transition-all cursor-pointer"
        >
          <Camera className="w-3.5 h-3.5 text-[#E8D5A8]" />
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
    <div className="relative z-10 -mt-[50px] flex items-end justify-start gap-0 min-w-0">
      {/* Main Floating Avatar (RTL Right Side) */}
      <button
        type="button"
        onClick={onAvatarClick}
        aria-label="عرض الصورة الشخصية"
        className="relative z-20 shrink-0 rounded-full cursor-pointer group active:scale-[0.97] transition-transform"
      >
        <div
          className={`relative rounded-full p-[3px] shadow-[0_14px_30px_rgba(0,0,0,0.52)] ${
            forceDark
              ? 'bg-[#08080D] ring-[1.5px] ring-white/[0.14]'
              : 'bg-white dark:bg-[#0B0B10] ring-[1.5px] ring-black/[0.06] dark:ring-white/[0.14]'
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
            className={`absolute bottom-1.5 right-1.5 z-30 w-3 h-3 rounded-full bg-[#22C55E] border-[2.5px] shadow-[0_2px_6px_rgba(0,0,0,0.55)] ${
              forceDark ? 'border-[#08080D]' : 'border-white dark:border-[#0B0B10]'
            }`}
          />
        )}
      </button>

      {/* Connected Sleek Obsidian CP / Partner Capsule Flowing Left of the Avatar */}
      {primaryRelation && relSpec && relKeepsake ? (
        <button
          type="button"
          onClick={() => onRelationClick?.(primaryRelation.rel)}
          aria-label={`علاقة ${relSpec.label} مع ${primaryRelation.partnerName}`}
          className="group relative z-10 -mr-7 mb-2.5 h-[46px] sm:h-[50px] pr-10 pl-1.5 rounded-full flex items-center gap-2 overflow-visible cursor-pointer active:scale-[0.97] transition-all max-w-[258px]"
          style={{
            background: `linear-gradient(108deg, #0D0E14 0%, #151722 50%, #0E1018 100%)`,
            border: `1px solid ${hexToRgba(relSpec.accentHex, 0.28)}`,
            boxShadow: `0 10px 24px rgba(0,0,0,0.48), inset 0 1px 0 rgba(255,255,255,0.14), inset 0 -1px 0 rgba(0,0,0,0.35)`,
          }}
        >
          {/* Clipped Inner Obsidian Sheen & Hairline Link */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full overflow-hidden"
          >
            <span
              className="absolute inset-0"
              style={{
                background: `radial-gradient(ellipse 68% 95% at 50% 50%, ${hexToRgba(relKeepsake.accentHex, 0.14)} 0%, ${hexToRgba(relSpec.accentHex, 0.08)} 48%, transparent 76%), linear-gradient(180deg, rgba(255,255,255,0.06) 0%, transparent 45%, rgba(0,0,0,0.22) 100%)`,
              }}
            />
            <span
              className="absolute inset-x-4 top-1/2 -translate-y-1/2 h-px opacity-38"
              style={{
                background: `linear-gradient(90deg, transparent 0%, ${hexToRgba(relSpec.accentHex, 0.5)} 30%, rgba(255,255,255,0.65) 50%, ${hexToRgba(relSpec.accentHex, 0.5)} 70%, transparent 100%)`,
              }}
            />
            <span
              className="absolute inset-y-0 right-0 w-9"
              style={{
                background: 'linear-gradient(90deg, transparent 0%, rgba(7,8,12,0.72) 100%)',
              }}
            />
          </span>

          {/* Restrained ambient halo directly behind the keepsake */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-[32px] top-1/2 -translate-y-1/2 w-[46px] h-[46px] rounded-full blur-[9px] opacity-55"
            style={{
              background: `radial-gradient(circle, ${hexToRgba(relKeepsake.accentHex, 0.58)} 0%, ${hexToRgba(relSpec.accentHex, 0.18)} 56%, transparent 80%)`,
            }}
          />

          {/* Seamless Floating Keepsake Jewel */}
          <div
            className="relative z-10 flex items-center justify-center w-[42px] h-[42px] sm:w-[46px] sm:h-[46px] -my-2 shrink-0"
            style={{ mixBlendMode: 'screen' }}
          >
            <KeepsakeArtwork
              keepsake={relKeepsake}
              level={relLevel}
              size="sm"
              sparkleBackdrop={false}
              seamless
              floating
              className="!w-[42px] !h-[42px] sm:!w-[46px] sm:!h-[46px]"
            />
          </div>

          {/* Partner Name + Quiet Level Meta */}
          <div className="relative z-10 text-right leading-tight max-w-[68px] pl-0.5 shrink-0">
            <span className="hidden sm:block text-[10.5px] font-bold text-white/92 truncate">
              {primaryRelation.partnerName}
            </span>
            <span className="block text-[9.5px] font-extrabold tabular-nums tracking-tight text-[#E8D5A8]">
              Lv.{relLevel}
            </span>
          </div>

          {/* Partner Portrait with Refined Hairline Ring & Obsidian CP Tag */}
          <div className="relative z-10 shrink-0">
            <div
              className="w-[36px] h-[36px] sm:w-[40px] sm:h-[40px] rounded-full p-[1.5px] shadow-[0_4px_12px_rgba(0,0,0,0.5)]"
              style={{
                background: `linear-gradient(135deg, rgba(255,255,255,0.45) 0%, ${hexToRgba(relSpec.accentHex, 0.78)} 60%, rgba(255,255,255,0.2) 100%)`,
              }}
            >
              <div className="w-full h-full rounded-full overflow-hidden bg-[#10121B] flex items-center justify-center text-xs font-black text-white">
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
              className="absolute -bottom-1 left-1/2 -translate-x-1/2 px-1.5 py-[0.5px] rounded-full bg-[#101119] text-[#F4F4F7] text-[7.5px] font-extrabold tracking-widest shadow-[0_2px_6px_rgba(0,0,0,0.65)] whitespace-nowrap leading-snug"
              style={{ border: `1px solid ${hexToRgba(relSpec.accentHex, 0.55)}` }}
            >
              {shortTag}
            </span>
          </div>
        </button>
      ) : showEmptyCpCta && onAddRelationClick ? (
        <button
          type="button"
          onClick={onAddRelationClick}
          className={`group relative z-10 -mr-6 mb-2.5 h-[44px] pr-9 pl-3 rounded-full border flex items-center gap-2 cursor-pointer active:scale-[0.97] transition-all shadow-[0_8px_20px_rgba(0,0,0,0.26)] ${
            forceDark
              ? 'bg-[#12131B]/95 border-white/[0.12] hover:border-white/[0.24] text-[#D8D8E2]'
              : 'bg-[#F4F4F7] dark:bg-[#12131B]/95 border-black/[0.08] dark:border-white/[0.12] hover:border-black/[0.16] dark:hover:border-white/[0.24] text-[#2A2C36] dark:text-[#D8D8E2]'
          }`}
        >
          <span className="text-[11px] font-bold whitespace-nowrap">أضف شريك CP</span>
          <span className="relative w-7 h-7 rounded-full border border-dashed border-[#E8D5A8]/55 bg-[#E8D5A8]/[0.08] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <Heart className="w-3.5 h-3.5 text-[#E8D5A8]" />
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

/** Shared luxury accent tokens synced to the user's VIP tier (V0–V24). */
export function getProfileVipAccent(vipLevel: number): {
  primary: string;
  secondary: string;
  highlight: string;
  glow: string;
  isObsidianWhite: boolean;
  isSovereignGold: boolean;
} {
  const clamped = Math.max(0, Math.min(24, Math.floor(Number(vipLevel) || 0)));
  if (clamped === 24) {
    return {
      primary: '#F3D27A',
      secondary: '#9E7428',
      highlight: '#FFF6DA',
      glow: 'rgba(243,210,122,0.34)',
      isObsidianWhite: false,
      isSovereignGold: true,
    };
  }
  if (clamped === 23) {
    return {
      primary: '#E4E4E7',
      secondary: '#52525B',
      highlight: '#FFFFFF',
      glow: 'rgba(244,244,245,0.28)',
      isObsidianWhite: true,
      isSovereignGold: false,
    };
  }
  if (clamped >= 7) {
    const [c1, c2] = vipColors(clamped);
    return {
      primary: c1,
      secondary: c2,
      highlight: '#FFFFFF',
      glow: hexToRgba(c1, 0.34),
      isObsidianWhite: false,
      isSovereignGold: false,
    };
  }
  return {
    primary: '#F5B82E',
    secondary: '#D97706',
    highlight: '#FFE07D',
    glow: 'rgba(245,184,46,0.28)',
    isObsidianWhite: false,
    isSovereignGold: false,
  };
}

/** Evolving metallic palettes for the bespoke Account Level Crest SVG (Lv.1–Lv.99). */
function getLevelCrestPalette(displayLevel: number) {
  const lvl = Math.max(1, Math.min(99, Math.floor(Number(displayLevel) || 1)));
  if (lvl >= 80) {
    return {
      tier: 'sovereign',
      bezelStart: '#FFF6DA',
      bezelMid: '#F3D27A',
      bezelEnd: '#9E7428',
      plateStart: '#171206',
      plateMid: '#2B200B',
      plateEnd: '#090703',
      textTop: '#FFF8E1',
      textBottom: '#F3D27A',
      gem: '#FEF08A',
      glow: 'rgba(243,210,122,0.52)',
      outerGlow: 'rgba(158,116,40,0.32)',
    };
  }
  if (lvl >= 60) {
    return {
      tier: 'rose',
      bezelStart: '#FFF1F8',
      bezelMid: '#F472B6',
      bezelEnd: '#BE185D',
      plateStart: '#1B0613',
      plateMid: '#4A0E31',
      plateEnd: '#10030B',
      textTop: '#FFF5FA',
      textBottom: '#F9A8D4',
      gem: '#FBCFE8',
      glow: 'rgba(244,114,182,0.5)',
      outerGlow: 'rgba(190,24,93,0.32)',
    };
  }
  if (lvl >= 40) {
    return {
      tier: 'amethyst',
      bezelStart: '#F5D0FE',
      bezelMid: '#C084FC',
      bezelEnd: '#7C3AED',
      plateStart: '#140826',
      plateMid: '#311463',
      plateEnd: '#0B0416',
      textTop: '#FAF5FF',
      textBottom: '#E9D5FF',
      gem: '#F5D0FE',
      glow: 'rgba(192,132,252,0.5)',
      outerGlow: 'rgba(124,58,237,0.32)',
    };
  }
  if (lvl >= 20) {
    return {
      tier: 'emerald',
      bezelStart: '#CCFBF1',
      bezelMid: '#2DD4BF',
      bezelEnd: '#0F766E',
      plateStart: '#041A18',
      plateMid: '#0D3B37',
      plateEnd: '#030E0D',
      textTop: '#F0FDFA',
      textBottom: '#5EEAD4',
      gem: '#99F6E4',
      glow: 'rgba(45,212,191,0.48)',
      outerGlow: 'rgba(15,118,110,0.3)',
    };
  }
  return {
    tier: 'steel',
    bezelStart: '#F8FAFC',
    bezelMid: '#93C5FD',
    bezelEnd: '#3B82F6',
    plateStart: '#09111F',
    plateMid: '#172847',
    plateEnd: '#060A14',
    textTop: '#F8FAFC',
    textBottom: '#BFDBFE',
    gem: '#E0F2FE',
    glow: 'rgba(96,165,250,0.44)',
    outerGlow: 'rgba(59,130,246,0.26)',
  };
}

/** Bespoke Winged Obsidian & Metallic Account Level Crest SVG matching the luxury VipBadge grammar. */
export const LevelCrestSvg: React.FC<{ displayLevel: number }> = ({ displayLevel }) => {
  const rawId = useId().replace(/:/g, '');
  const p = getLevelCrestPalette(displayLevel);
  const lvl = Math.max(1, Math.min(99, Math.floor(Number(displayLevel) || 1)));
  const bezelId = `lv-bezel-${rawId}`;
  const plateId = `lv-plate-${rawId}`;
  const textId = `lv-text-${rawId}`;
  const clipId = `lv-clip-${rawId}`;

  return (
    <span
      dir="ltr"
      className="relative inline-flex items-center justify-center shrink-0 select-none h-9"
      title={`المستوى Lv.${lvl}`}
    >
      <span
        aria-hidden="true"
        style={{
          background: `radial-gradient(ellipse at center, ${p.glow} 0%, ${p.outerGlow} 48%, transparent 78%)`,
        }}
        className="pointer-events-none absolute -inset-1.5 rounded-full blur-[5px] opacity-75"
      />
      <svg
        viewBox="0 0 286 98"
        aria-label={`Lv.${lvl}`}
        style={{
          filter: `drop-shadow(0 0 7px ${p.glow}) drop-shadow(0 3px 6px rgba(0,0,0,0.68))`,
        }}
        className="relative z-10 h-9 w-auto overflow-visible"
      >
        <defs>
          <linearGradient id={bezelId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={p.bezelStart} />
            <stop offset="35%" stopColor={p.bezelMid} />
            <stop offset="68%" stopColor={p.bezelEnd} />
            <stop offset="100%" stopColor={p.bezelStart} />
          </linearGradient>
          <linearGradient id={plateId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={p.plateStart} />
            <stop offset="50%" stopColor={p.plateMid} />
            <stop offset="100%" stopColor={p.plateEnd} />
          </linearGradient>
          <linearGradient id={textId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={p.textTop} />
            <stop offset="100%" stopColor={p.textBottom} />
          </linearGradient>
          <clipPath id={clipId}>
            <polygon points="44,18 242,18 266,49 242,80 44,80 20,49" />
          </clipPath>
        </defs>

        {/* Sculpted Architectural Side Wings */}
        <g stroke="#08080D" strokeWidth="1.8" strokeLinejoin="round">
          <path d="M36,30 L4,22 L18,43 L6,49 L19,55 L9,74 L36,68 Z" fill={`url(#${bezelId})`} />
          <path d="M250,30 L282,22 L268,43 L280,49 L267,55 L277,74 L250,68 Z" fill={`url(#${bezelId})`} />
        </g>

        {/* Outer Obsidian Guard Frame */}
        <polygon
          points="39,13 247,13 274,49 247,85 39,85 12,49"
          fill="#06060A"
          stroke={p.bezelMid}
          strokeWidth="1.8"
        />

        {/* Chamfered Metallic Bezel */}
        <polygon
          points="43,17 243,17 268,49 243,81 43,81 18,49"
          fill={`url(#${bezelId})`}
          stroke="#0A0A10"
          strokeWidth="1.6"
        />

        {/* Deep Enameled Obsidian Inner Plate */}
        <polygon
          points="48,22 238,22 260,49 238,76 48,76 26,49"
          fill={`url(#${plateId})`}
          stroke={p.bezelStart}
          strokeWidth="1.1"
          strokeOpacity="0.82"
        />

        {/* Inner Specular Facet Gloss */}
        <g clipPath={`url(#${clipId})`}>
          <polygon points="20,18 266,18 266,46 20,56" fill="rgba(255,255,255,0.1)" />
          <line
            x1="46"
            y1="24"
            x2="240"
            y2="24"
            stroke="rgba(255,255,255,0.55)"
            strokeWidth="1"
          />
          <circle cx="48" cy="49" r="3" fill={p.gem} />
          <circle cx="238" cy="49" r="3" fill={p.gem} />
        </g>

        {/* Top Jewel Crown Pip & Bottom Facet */}
        <polygon
          points="143,4 152,15 143,26 134,15"
          fill={p.gem}
          stroke={p.bezelEnd}
          strokeWidth="1.6"
        />
        <polygon
          points="143,72 149,80 143,88 137,80"
          fill={p.bezelMid}
          stroke={p.bezelStart}
          strokeWidth="1.2"
        />

        {/* Crisp Sculpted Star Emblem (Left inside plate) */}
        <path
          d="M72,38 L75.6,45.5 L83.8,46.4 L77.6,51.8 L79.4,59.8 L72,55.6 L64.6,59.8 L66.4,51.8 L60.2,46.4 L68.4,45.5 Z"
          fill={`url(#${bezelId})`}
          stroke="#08080D"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />

        {/* Italic Metallic Level Typography */}
        <text
          x="159"
          y="61"
          textAnchor="middle"
          fontFamily="system-ui, -apple-system, 'Segoe UI', sans-serif"
          fontSize="34"
          fontWeight="900"
          fontStyle="italic"
          letterSpacing="1.6"
          fill="#06060A"
          stroke="#06060A"
          strokeWidth="6"
          strokeLinejoin="round"
          paintOrder="stroke"
          transform="translate(0, 1.5)"
        >
          LV.{lvl}
        </text>
        <text
          x="159"
          y="61"
          textAnchor="middle"
          fontFamily="system-ui, -apple-system, 'Segoe UI', sans-serif"
          fontSize="34"
          fontWeight="900"
          fontStyle="italic"
          letterSpacing="1.6"
          fill={`url(#${textId})`}
        >
          LV.{lvl}
        </text>
      </svg>
    </span>
  );
};

/**
 * Unified Architectural Prestige Showcase Card:
 * Frames the bespoke VIP Crest & Account Level Crest side-by-side on a single
 * smoked-obsidian pedestal, with optional integrated VIP progress footer below
 * (eliminating duplicate VIP headings).
 */
export const ProfileJewelBadgesRow: React.FC<{
  vipLevel: number;
  displayLevel: number;
  onVipClick?: () => void;
  onLevelClick?: () => void;
  vipProgressPct?: number;
  nextVipLevel?: number | null;
  pointsRemaining?: number | null;
  onProgressClick?: () => void;
  forceDark?: boolean;
}> = ({
  vipLevel,
  displayLevel,
  onVipClick,
  onLevelClick,
  vipProgressPct,
  nextVipLevel,
  pointsRemaining,
  onProgressClick,
  forceDark = false,
}) => {
  const vipTheme = getVipPillTheme(vipLevel);
  const accent = getProfileVipAccent(vipLevel);
  const showProgress = typeof vipProgressPct === 'number';
  const barGradient = accent.isObsidianWhite
    ? 'linear-gradient(90deg, #52525B 0%, #E4E4E7 55%, #FFFFFF 100%)'
    : accent.isSovereignGold
      ? 'linear-gradient(90deg, #9E7428 0%, #F3D27A 55%, #FFF6DA 100%)'
      : `linear-gradient(90deg, ${accent.secondary} 0%, ${accent.primary} 68%, ${accent.highlight} 100%)`;

  return (
    <div
      className={`relative overflow-hidden rounded-[22px] border ${
        forceDark
          ? 'bg-[#111218] border-white/[0.07]'
          : 'bg-black/[0.025] dark:bg-[#111218] border-black/[0.06] dark:border-white/[0.07]'
      }`}
    >
      {/* Delicate hairline specular sheen along the top edge */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-10 right-10 h-px bg-gradient-to-r from-transparent via-white/[0.16] to-transparent"
      />

      {/* Side-by-Side Collector Crests Pedestal */}
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 py-2.5 overflow-visible">
        {/* Right Slot (RTL Start): Bespoke VIP Crest Badge */}
        <div className="flex items-center justify-center overflow-visible">
          {vipLevel >= 1 ? (
            <button
              type="button"
              onClick={onVipClick}
              aria-label={`VIP ${vipLevel}`}
              className="group relative overflow-visible shrink-0 min-h-[44px] px-2 py-1 rounded-xl flex items-center justify-center active:scale-[0.95] transition-transform cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
            >
              <span className="inline-flex items-center justify-center overflow-visible group-hover:scale-[1.04] transition-transform">
                <VipBadge level={vipLevel} size="md" />
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onVipClick}
              style={{
                background:
                  'linear-gradient(135deg, rgba(255,255,255,0.22) 0%, rgba(148,163,184,0.18) 50%, rgba(255,255,255,0.08) 100%)',
              }}
              className="group relative h-[38px] min-w-[106px] rounded-[11px] p-[1px] active:scale-[0.95] transition-transform cursor-pointer"
            >
              <div className="relative w-full h-full rounded-[10px] bg-[#14151E] px-3 flex items-center justify-center gap-1.5 overflow-hidden">
                <div className="relative z-10 group-hover:scale-105 transition-transform">
                  <VipJewelCrestSvg vipLevel={vipLevel} />
                </div>
                <span
                  dir="ltr"
                  style={{ backgroundImage: vipTheme.textGrad }}
                  className="relative z-10 font-display text-[13px] font-black tracking-wide bg-clip-text text-transparent tabular-nums"
                >
                  VIP 0
                </span>
              </div>
            </button>
          )}
        </div>

        {/* Hairline Center Divider */}
        <span
          aria-hidden="true"
          className={`h-7 w-px shrink-0 ${
            forceDark ? 'bg-white/[0.08]' : 'bg-black/[0.07] dark:bg-white/[0.08]'
          }`}
        />

        {/* Left Slot (RTL End): Bespoke Winged Account Level Crest */}
        <div className="flex items-center justify-center overflow-visible">
          <button
            type="button"
            onClick={onLevelClick}
            aria-label={`Lv.${displayLevel}`}
            className="group relative overflow-visible shrink-0 min-h-[44px] px-2 py-1 rounded-xl flex items-center justify-center active:scale-[0.95] transition-transform cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
          >
            <span className="inline-flex items-center justify-center overflow-visible group-hover:scale-[1.04] transition-transform">
              <LevelCrestSvg displayLevel={displayLevel} />
            </span>
          </button>
        </div>
      </div>

      {/* Integrated VIP Progress Strip inside the same Prestige Card */}
      {showProgress && (
        <>
          <div
            aria-hidden="true"
            className={`h-px mx-3.5 ${
              forceDark ? 'bg-white/[0.06]' : 'bg-black/[0.06] dark:bg-white/[0.06]'
            }`}
          />
          <button
            type="button"
            onClick={onProgressClick || onVipClick}
            className={`w-full px-4 py-3 text-right space-y-2 transition-colors cursor-pointer active:opacity-85 ${
              forceDark
                ? 'hover:bg-white/[0.025]'
                : 'hover:bg-black/[0.02] dark:hover:bg-white/[0.025]'
            }`}
          >
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span
                className={`font-semibold ${
                  forceDark ? 'text-white/55' : 'text-[#5C6070] dark:text-white/55'
                }`}
              >
                {nextVipLevel ? `التقدم إلى V${nextVipLevel}` : 'المستوى الأعلى مكتمل'}
              </span>
              {nextVipLevel && typeof pointsRemaining === 'number' && (
                <span
                  className={`font-bold tabular-nums ${
                    forceDark ? 'text-[#E8D5A8]' : 'text-[#92400E] dark:text-[#E8D5A8]'
                  }`}
                >
                  متبقي {formatNum(Math.max(0, pointsRemaining))}
                </span>
              )}
            </div>
            <div
              className={`w-full h-[4px] rounded-full overflow-hidden ${
                forceDark ? 'bg-white/[0.08]' : 'bg-black/[0.08] dark:bg-white/[0.08]'
              }`}
            >
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.max(2, Math.min(100, vipProgressPct))}%`,
                  background: barGradient,
                  boxShadow: `0 0 10px ${accent.glow}`,
                }}
              />
            </div>
          </button>
        </>
      )}
    </div>
  );
};

/**
 * Clean Unboxed Metadata Strip (Optional Leading ID Slot · Role · Account Days · Region Flag + Chevron)
 * Eliminates colored pill clutter and decorative dots for crisp editorial hierarchy.
 */
export const ProfileMetaStrip: React.FC<{
  accountDays: number;
  roleLabel: string;
  onClick?: () => void;
  forceDark?: boolean;
  vipLevel?: number;
  leadingSlot?: React.ReactNode;
}> = ({ accountDays, roleLabel, onClick, forceDark = false, leadingSlot }) => {
  const isElevatedRole = roleLabel === 'إدارة' || roleLabel === 'مشرف';
  const dotClass = forceDark
    ? 'text-white/22 select-none'
    : 'text-black/20 dark:text-white/22 select-none';
  const metaTextClass = forceDark
    ? 'text-white/62'
    : 'text-[#5C6070] dark:text-white/62';
  const roleTextClass = isElevatedRole
    ? forceDark
      ? 'text-[#E8D5A8] font-bold'
      : 'text-[#92400E] dark:text-[#E8D5A8] font-bold'
    : forceDark
      ? 'text-white/78 font-semibold'
      : 'text-[#3F4352] dark:text-white/78 font-semibold';

  return (
    <div className="w-full flex items-center justify-between gap-2 min-h-[28px]">
      <div className="flex items-center gap-2 flex-wrap min-w-0 text-[12px] leading-none">
        {leadingSlot && (
          <>
            <span className="inline-flex items-center shrink-0">{leadingSlot}</span>
            <span aria-hidden="true" className={dotClass}>
              ·
            </span>
          </>
        )}
        <button
          type="button"
          onClick={onClick}
          className="inline-flex items-center gap-2 flex-wrap text-right cursor-pointer group min-h-[28px]"
        >
          <span className={roleTextClass}>{roleLabel}</span>
          <span aria-hidden="true" className={dotClass}>
            ·
          </span>
          <span className={`font-medium tabular-nums ${metaTextClass}`}>
            {formatNum(accountDays)} يوم
          </span>
          <span aria-hidden="true" className={dotClass}>
            ·
          </span>
          <img
            src="/assets/sa-flag.svg"
            alt="المملكة العربية السعودية"
            title="المملكة العربية السعودية"
            width={17}
            height={12}
            referrerPolicy="no-referrer"
            className="w-[17px] h-[12px] rounded-[2px] object-cover shrink-0 opacity-90"
          />
        </button>
      </div>

      {onClick && (
        <button
          type="button"
          onClick={onClick}
          aria-label="عرض تفاصيل الحساب"
          className="shrink-0 w-7 h-7 -ml-1 rounded-full flex items-center justify-center cursor-pointer group"
        >
          <ChevronLeft
            className={`w-4 h-4 transition-all group-hover:-translate-x-0.5 ${
              forceDark
                ? 'text-white/40 group-hover:text-[#E8D5A8]'
                : 'text-[#8E8E9B] dark:text-white/40 group-hover:text-[#92400E] dark:group-hover:text-[#E8D5A8]'
            }`}
          />
        </button>
      )}
    </div>
  );
};

/** Bespoke Ornate Collector Medal SVGs with scoped IDs & dark obsidian enameled cores */
const OrnateMedalSvg: React.FC<{ variant: 'vip' | 'relation' | 'sub' | 'frame' | 'gift' }> = ({
  variant,
}) => {
  const rawId = useId().replace(/:/g, '');
  const g1 = `om1_${rawId}`;
  const g2 = `om2_${rawId}`;

  if (variant === 'vip') {
    return (
      <svg viewBox="0 0 46 46" className="w-8 h-8 drop-shadow-[0_2px_6px_rgba(245,184,46,0.34)]">
        <defs>
          <linearGradient id={g1} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFF7D6" />
            <stop offset="48%" stopColor="#F5B82E" />
            <stop offset="100%" stopColor="#92400E" />
          </linearGradient>
        </defs>
        <path d="M5 24 C2 17, 6 10, 13 13 C11 19, 12 24, 15 29 Z" fill={`url(#${g1})`} />
        <path d="M41 24 C44 17, 40 10, 33 13 C35 19, 34 24, 31 29 Z" fill={`url(#${g1})`} />
        <circle cx="23" cy="24" r="13.5" fill="#0B0A08" stroke={`url(#${g1})`} strokeWidth="2.2" />
        <circle cx="23" cy="24" r="9.8" fill="#1D1408" stroke="#FFF7D6" strokeWidth="0.7" strokeOpacity="0.65" />
        <path d="M16.5 28 L15.5 20.5 L19.8 23 L23 17.5 L26.2 23 L30.5 20.5 L29.5 28 Z" fill={`url(#${g1})`} />
        <circle cx="23" cy="10.2" r="2.1" fill="#FFF7D6" />
      </svg>
    );
  }
  if (variant === 'relation') {
    return (
      <svg viewBox="0 0 46 46" className="w-8 h-8 drop-shadow-[0_2px_6px_rgba(236,72,153,0.34)]">
        <defs>
          <linearGradient id={g1} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FCE7F3" />
            <stop offset="50%" stopColor="#EC4899" />
            <stop offset="100%" stopColor="#9D174D" />
          </linearGradient>
          <linearGradient id={g2} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="100%" stopColor="#B45309" />
          </linearGradient>
        </defs>
        <path d="M6 23 C3 16, 7 10, 14 13 C12 18, 12 24, 15 28 Z" fill={`url(#${g2})`} />
        <path d="M40 23 C43 16, 39 10, 32 13 C34 18, 34 24, 31 28 Z" fill={`url(#${g2})`} />
        <circle cx="23" cy="24" r="13.2" fill="#0B070C" stroke={`url(#${g1})`} strokeWidth="2.2" />
        <circle cx="23" cy="24" r="9.6" fill="#2A0B1B" stroke="#FBCFE8" strokeWidth="0.7" strokeOpacity="0.6" />
        <path
          d="M23 29.8 C18.2 26.8 16 24.4 16 21.8 C16 19.6 17.7 18.2 19.7 18.2 C21.1 18.2 22.3 19 23 20.1 C23.7 19 24.9 18.2 26.3 18.2 C28.3 18.2 30 19.6 30 21.8 C30 24.4 27.8 26.8 23 29.8 Z"
          fill={`url(#${g1})`}
        />
      </svg>
    );
  }
  if (variant === 'sub') {
    return (
      <svg viewBox="0 0 46 46" className="w-8 h-8 drop-shadow-[0_2px_6px_rgba(20,184,166,0.34)]">
        <defs>
          <linearGradient id={g1} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#CCFBF1" />
            <stop offset="48%" stopColor="#2DD4BF" />
            <stop offset="100%" stopColor="#0F766E" />
          </linearGradient>
        </defs>
        <path d="M23 5.5 L37.5 14.5 V27.5 L23 39.5 L8.5 27.5 V14.5 Z" fill="#071112" stroke={`url(#${g1})`} strokeWidth="2.2" />
        <path d="M23 9.8 L33.5 16.5 V25.8 L23 35.2 L12.5 25.8 V16.5 Z" fill="#0B2726" stroke="#99F6E4" strokeWidth="0.7" strokeOpacity="0.6" />
        <path
          d="M23 14.2 L25.3 19.4 L30.8 20.1 L26.7 24 L27.8 29.5 L23 26.7 L18.2 29.5 L19.3 24 L15.2 20.1 L20.7 19.4 Z"
          fill={`url(#${g1})`}
        />
      </svg>
    );
  }
  if (variant === 'frame') {
    return (
      <svg viewBox="0 0 46 46" className="w-8 h-8 drop-shadow-[0_2px_6px_rgba(168,85,247,0.36)]">
        <defs>
          <linearGradient id={g1} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F5D0FE" />
            <stop offset="50%" stopColor="#A855F7" />
            <stop offset="100%" stopColor="#6B21A8" />
          </linearGradient>
        </defs>
        <circle cx="23" cy="23" r="14.5" fill="#0C0714" stroke={`url(#${g1})`} strokeWidth="2.2" />
        <circle cx="23" cy="23" r="10.8" fill="#1C0E34" stroke="#F5D0FE" strokeWidth="0.9" strokeOpacity="0.7" />
        <path d="M23 14 L25.3 20.7 L32 23 L25.3 25.3 L23 32 L20.7 25.3 L14 23 L20.7 20.7 Z" fill="#FDE68A" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 46 46" className="w-8 h-8 drop-shadow-[0_2px_6px_rgba(244,63,94,0.34)]">
      <defs>
        <linearGradient id={g1} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FBCFE8" />
          <stop offset="50%" stopColor="#EC4899" />
          <stop offset="100%" stopColor="#7C3AED" />
        </linearGradient>
        <linearGradient id={g2} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFF7D6" />
          <stop offset="100%" stopColor="#F5B82E" />
        </linearGradient>
      </defs>
      <path d="M6.5 22 C4 16, 8 11, 14 14 L15 26 Z" fill={`url(#${g2})`} opacity="0.92" />
      <path d="M39.5 22 C42 16, 38 11, 32 14 L31 26 Z" fill={`url(#${g2})`} opacity="0.92" />
      <rect x="13" y="18" width="20" height="16" rx="4" fill="#18081B" stroke={`url(#${g1})`} strokeWidth="2" />
      <rect x="11.5" y="14.5" width="23" height="5.2" rx="2" fill={`url(#${g1})`} stroke="#FFF7ED" strokeWidth="0.8" />
      <rect x="21.2" y="14.5" width="3.6" height="19.5" fill={`url(#${g2})`} />
      <path d="M23 14.5 C19 8.5, 14 11.5, 18.5 14.5 Z" fill="#FEF08A" />
      <path d="M23 14.5 C27 8.5, 32 11.5, 27.5 14.5 Z" fill="#FEF08A" />
    </svg>
  );
};

/**
 * Interactive Collector Honors Dock right underneath the dual VIP / Lv crests.
 * Displays 5 obsidian-pedestal medallions with an unlocked counter and VIP-accented details.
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
  const accent = getProfileVipAccent(vipLevel);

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

  const unlockedCount = medals.filter((m) => m.active).length;
  const activeMedal = medals.find((m) => m.id === selectedId) || null;

  return (
    <div
      className={`rounded-[20px] border px-3.5 py-3 space-y-2.5 ${
        forceDark
          ? 'bg-[#111218] border-white/[0.07]'
          : 'bg-black/[0.025] dark:bg-[#111218] border-black/[0.06] dark:border-white/[0.07]'
      }`}
    >
      {/* Structured Section Header: Title + Unlocked Counter */}
      <div className="flex items-center justify-between gap-2">
        <span
          className={`text-[12px] font-extrabold tracking-tight ${
            forceDark ? 'text-white/85' : 'text-[#15161D] dark:text-white/85'
          }`}
        >
          الأوسمة
        </span>
        {onClick ? (
          <button
            type="button"
            onClick={onClick}
            className="inline-flex items-center gap-1 cursor-pointer group"
          >
            <span
              dir="ltr"
              className={`text-[11.5px] font-bold tabular-nums leading-none ${
                forceDark ? 'text-[#E8D5A8]' : 'text-[#92400E] dark:text-[#E8D5A8]'
              }`}
            >
              {unlockedCount}/{medals.length}
            </span>
            <ChevronLeft
              className={`w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5 ${
                forceDark ? 'text-white/40' : 'text-[#8E8E9B] dark:text-white/40'
              }`}
            />
          </button>
        ) : (
          <span
            dir="ltr"
            className={`text-[11.5px] font-bold tabular-nums leading-none ${
              forceDark ? 'text-[#E8D5A8]' : 'text-[#92400E] dark:text-[#E8D5A8]'
            }`}
          >
            {unlockedCount}/{medals.length}
          </span>
        )}
      </div>

      <div
        aria-hidden="true"
        className={`h-px ${
          forceDark ? 'bg-white/[0.055]' : 'bg-black/[0.05] dark:bg-white/[0.055]'
        }`}
      />

      {/* Balanced 5-Column Medal Pedestal Row */}
      <div className="grid grid-cols-5 gap-1.5">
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
                      borderColor: hexToRgba(accent.primary, 0.55),
                      background: hexToRgba(accent.primary, 0.12),
                    }
                  : undefined
              }
              className={`relative min-h-[46px] rounded-xl border flex items-center justify-center transition-all active:scale-92 cursor-pointer ${
                m.active
                  ? forceDark
                    ? 'bg-white/[0.035] border-white/[0.07] hover:bg-white/[0.06] opacity-100'
                    : 'bg-black/[0.03] dark:bg-white/[0.035] border-black/[0.05] dark:border-white/[0.07] hover:bg-black/[0.05] dark:hover:bg-white/[0.06] opacity-100'
                  : 'bg-transparent border-transparent opacity-35 grayscale hover:opacity-55'
              } ${isSelected ? 'scale-[1.03]' : ''}`}
            >
              <OrnateMedalSvg variant={m.variant} />
            </button>
          );
        })}
      </div>

      {activeMedal && (
        <div
          className={`rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-3 border transition-all ${
            forceDark
              ? 'bg-[#0C0D12] border-white/[0.09] text-white'
              : 'bg-white dark:bg-[#0C0D12] border-black/[0.07] dark:border-white/[0.09] text-[#15161D] dark:text-white'
          }`}
        >
          <div className="min-w-0 text-right">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-extrabold">{activeMedal.label}</span>
              <span aria-hidden="true" className="text-white/25">
                ·
              </span>
              <span
                className={`text-[10.5px] font-bold ${
                  activeMedal.active
                    ? 'text-[#E8D5A8]'
                    : forceDark
                      ? 'text-white/45'
                      : 'text-[#8E8E9B] dark:text-white/45'
                }`}
              >
                {activeMedal.active ? 'مفعّل' : 'مغلق'}
              </span>
            </div>
            <p
              className={`text-[11px] mt-0.5 leading-snug ${
                forceDark ? 'text-white/55' : 'text-[#5C6070] dark:text-white/55'
              }`}
            >
              {activeMedal.desc}
            </p>
          </div>
          {onClick && (
            <button
              type="button"
              onClick={onClick}
              className={`shrink-0 min-h-[36px] px-3.5 py-1.5 rounded-xl border text-[11px] font-bold active:scale-95 transition-all cursor-pointer ${
                forceDark
                  ? 'border-[#E8D5A8]/35 bg-[#E8D5A8]/12 text-[#E8D5A8] hover:bg-[#E8D5A8]/20'
                  : 'border-[#D97706]/30 dark:border-[#E8D5A8]/35 bg-[#E8D5A8]/15 text-[#92400E] dark:text-[#E8D5A8] hover:bg-[#E8D5A8]/25'
              }`}
            >
              تخصيص
            </button>
          )}
        </div>
      )}
    </div>
  );
};

/** Bespoke Vector Loadout Emblems for the "طقم" Wardrobe Strip (replaces plain emojis) */
const OutfitSlotEmblem: React.FC<{ kind: 'frame' | 'entry' | 'idstyle'; color: string; active: boolean }> = ({
  kind,
  color,
  active,
}) => {
  const strokeColor = active ? color : '#94A3B8';
  if (kind === 'frame') {
    return (
      <svg viewBox="0 0 24 24" className="w-4.5 h-4.5" fill="none">
        <circle cx="12" cy="12" r="8.2" stroke={strokeColor} strokeWidth="2" />
        <circle cx="12" cy="12" r="5" stroke={strokeColor} strokeWidth="1.2" strokeDasharray="2.5 2" opacity="0.85" />
        <circle cx="12" cy="3.8" r="1.4" fill={active ? '#FFFFFF' : '#94A3B8'} />
      </svg>
    );
  }
  if (kind === 'entry') {
    return (
      <svg viewBox="0 0 24 24" className="w-4.5 h-4.5" fill="none">
        <path
          d="M12 3.2 L14.2 9.4 L20.4 11.6 L14.2 13.8 L12 20 L9.8 13.8 L3.6 11.6 L9.8 9.4 Z"
          fill={strokeColor}
          fillOpacity={active ? 0.3 : 0.12}
          stroke={strokeColor}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <circle cx="18.2" cy="5.8" r="1.2" fill={active ? '#FFFFFF' : '#94A3B8'} />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="w-4.5 h-4.5" fill="none">
      <rect x="3" y="5.5" width="18" height="13" rx="3" stroke={strokeColor} strokeWidth="1.8" />
      <circle cx="8.5" cy="11.5" r="2.1" stroke={strokeColor} strokeWidth="1.4" />
      <path d="M12.8 10 H17.8 M12.8 13.6 H16.4" stroke={strokeColor} strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
};

/**
 * Elevated "طقم" (Outfit / Wardrobe) Row with bespoke vector medallions
 * and live equipped status for Frame, Entry Effect, and Public ID Style.
 */
export const ProfileOutfitShowcaseRow: React.FC<{
  activeFrameId?: string;
  activeEntryEffectId?: string;
  publicIdStyle?: string;
  onClick?: () => void;
  forceDark?: boolean;
  vipLevel?: number;
}> = ({
  activeFrameId,
  activeEntryEffectId,
  publicIdStyle,
  onClick,
  forceDark = false,
  vipLevel = 0,
}) => {
  const accent = getProfileVipAccent(vipLevel);
  const frame = DEFAULT_STORE_ITEMS.find((f) => f.category === 'frame' && f.id === activeFrameId);
  const entry = DEFAULT_STORE_ITEMS.find(
    (e) => e.category === 'entry' && e.id === activeEntryEffectId
  );
  const idStyle = PUBLIC_ID_STYLES.find((s) => s.id === publicIdStyle);

  const items: Array<{
    id: 'frame' | 'entry' | 'idstyle';
    label: string;
    meta: string;
    active: boolean;
    color: string;
  }> = [
    {
      id: 'frame',
      label: frame ? frame.name : 'إطار افتراضي',
      meta: frame ? 'مجهّز' : 'الإطار',
      active: Boolean(frame),
      color: frame?.accentHex || '#F5B82E',
    },
    {
      id: 'entry',
      label: entry ? entry.name : 'دخول كلاسيكي',
      meta: entry ? 'مجهّز' : 'الدخول',
      active: Boolean(entry),
      color: entry?.accentHex || '#C084FC',
    },
    {
      id: 'idstyle',
      label: idStyle && idStyle.id !== 'default' ? `ID ${idStyle.label}` : 'ID كلاسيكي',
      meta: idStyle && idStyle.id !== 'default' ? 'مجهّز' : 'الهوية',
      active: Boolean(idStyle && idStyle.id !== 'default'),
      color: idStyle?.previewSwatch || '#2DD4BF',
    },
  ];

  const equippedCount = items.filter((i) => i.active).length;

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={onClick}
        className="w-full min-h-[36px] flex items-center justify-between gap-2 text-right cursor-pointer group"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={`text-[15px] font-extrabold tracking-tight ${
              forceDark ? 'text-white' : 'text-[#15161D] dark:text-white'
            }`}
          >
            طقم
          </span>
          <span
            style={forceDark ? { color: accent.primary } : undefined}
            className={
              forceDark
                ? 'inline-flex items-center gap-1 text-[11px] font-semibold tabular-nums opacity-80'
                : 'inline-flex items-center gap-1 text-[11px] font-semibold tabular-nums text-[#92400E] dark:text-[#FFE07D] opacity-80'
            }
          >
            <Wand2 className="w-3 h-3 opacity-75" />
            <span>{equippedCount > 0 ? `${equippedCount}/3 مفعّل` : 'تخصيص'}</span>
          </span>
        </div>
        <ChevronLeft
          style={forceDark ? { color: accent.primary } : undefined}
          className="w-4 h-4 text-[#8E8E9B] dark:text-[#D4D4E0] opacity-60 group-hover:opacity-100 group-hover:-translate-x-0.5 transition-all shrink-0"
        />
      </button>

      <div className="grid grid-cols-3 gap-2">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={onClick}
            style={
              item.active
                ? {
                    background: forceDark
                      ? `radial-gradient(120% 90% at 50% 0%, ${hexToRgba(item.color, 0.14)} 0%, rgba(255,255,255,0.035) 62%, rgba(255,255,255,0.025) 100%)`
                      : undefined,
                  }
                : undefined
            }
            className={`relative overflow-hidden rounded-[18px] px-2 py-3 flex flex-col items-center justify-center gap-2 text-center transition-all active:scale-[0.96] cursor-pointer ${
              forceDark
                ? item.active
                  ? 'backdrop-blur-md text-white hover:brightness-110'
                  : 'bg-white/[0.025] backdrop-blur-md text-white/55 hover:bg-white/[0.045]'
                : item.active
                  ? 'bg-black/[0.035] dark:bg-white/[0.045] dark:backdrop-blur-md text-[#15161D] dark:text-white hover:bg-black/[0.055] dark:hover:bg-white/[0.07]'
                  : 'bg-black/[0.02] dark:bg-white/[0.025] dark:backdrop-blur-md text-[#7A7E8F] dark:text-white/55 hover:bg-black/[0.04] dark:hover:bg-white/[0.045]'
            }`}
          >
            <span
              className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
              style={{
                background: item.active
                  ? `radial-gradient(circle at 35% 30%, ${hexToRgba(item.color, 0.28)}, ${hexToRgba(item.color, 0.06)} 70%, transparent)`
                  : forceDark
                    ? 'rgba(255,255,255,0.04)'
                    : 'rgba(148,163,184,0.1)',
              }}
            >
              <OutfitSlotEmblem kind={item.id} color={item.color} active={item.active} />
            </span>
            <div className="min-w-0 w-full space-y-0.5">
              <span className="block text-[11px] font-bold tracking-tight truncate leading-tight">
                {item.label}
              </span>
              <span
                className="block text-[9.5px] font-medium tracking-wide truncate opacity-55"
                style={item.active ? { color: forceDark ? item.color : undefined, opacity: 0.82 } : undefined}
              >
                {item.meta}
              </span>
            </div>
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
    <div className="space-y-3">
      <button
        type="button"
        onClick={onOpenAll}
        className="w-full min-h-[36px] flex items-center justify-between gap-2 text-right cursor-pointer group"
      >
        <span
          className={`text-[15px] font-extrabold tracking-tight ${
            forceDark ? 'text-white' : 'text-[#15161D] dark:text-white'
          }`}
        >
          المنشورات
        </span>
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-white/50 group-hover:text-white/90 tabular-nums transition-colors">
          <span className={forceDark ? 'text-white/55' : 'text-[#7A7E8F] dark:text-white/55'}>
            {formatNum(totalCount)}
          </span>
          <ChevronLeft className="w-4 h-4 text-[#8E8E9B] dark:text-white/45 group-hover:-translate-x-0.5 transition-transform" />
        </span>
      </button>

      {moments.length === 0 ? (
        <button
          type="button"
          onClick={onOpenAll}
          className={`w-full rounded-[18px] py-6 px-4 text-center text-[11.5px] font-medium transition-colors cursor-pointer flex flex-col items-center justify-center gap-2 ${
            forceDark
              ? 'bg-white/[0.025] backdrop-blur-md text-white/50 hover:bg-white/[0.045]'
              : 'bg-black/[0.025] dark:bg-white/[0.025] dark:backdrop-blur-md text-[#7A7E8F] dark:text-white/50 hover:bg-black/[0.04] dark:hover:bg-white/[0.045]'
          }`}
        >
          <Sparkles className="w-4 h-4 opacity-60 text-[#F5B82E]" />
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
                className={`group relative aspect-square rounded-[18px] overflow-hidden bg-gradient-to-br ${tile.bg} p-2.5 flex flex-col justify-between text-right active:scale-[0.97] transition-transform cursor-pointer`}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{ background: tile.glow }}
                />
                <span className="relative z-10 inline-flex items-center gap-1 self-start px-2 py-0.5 rounded-full bg-black/32 backdrop-blur-md text-[9.5px] font-semibold tracking-wide text-[#FFE07D] max-w-full truncate">
                  <Flame className="w-2.5 h-2.5 shrink-0" />
                  <span className="truncate">{m.tag || 'لحظة'}</span>
                </span>
                <p className="relative z-10 text-[11px] font-semibold text-white/95 line-clamp-3 leading-[1.4] break-words">
                  {m.content}
                </p>
                <div className="relative z-10 flex items-center justify-between text-[9.5px] font-medium text-white/80 tabular-nums rounded-lg bg-black/24 backdrop-blur-sm px-1.5 py-0.5">
                  <span className="inline-flex items-center gap-0.5">
                    <Heart className="w-2.5 h-2.5 fill-[#FB7185] text-[#FB7185]" />
                    {formatNum(m.likesCount)}
                  </span>
                  <span className="inline-flex items-center gap-0.5">
                    <MessageCircle className="w-2.5 h-2.5 opacity-75" />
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
