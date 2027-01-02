import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Crown,
  Lock,
  Maximize2,
  MessageSquare,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import vip23BackdropImg from '../../assets/images/vip23_obsidian_throne_backdrop_1798870870718.jpg';
import {
  UserProfile,
  VIP_LEVELS,
  vipChatBubbleStyle,
  vipChatTextStyle,
  vipTierPerksFor,
} from '../../types/app';
import { useBodyScrollLock } from '../../hooks/useBodyScrollLock';
import { GoldAvatar, VipBadge, VipUsername, vipWaveMeta } from '../ui/LuxUI';

const formatNum = (n: number) => n.toLocaleString('en-US');

type EntranceMode = 'doors' | 'descent' | 'meteor' | 'seal';

const ENTRANCE_MODES: { id: EntranceMode; label: string; caption: string }[] = [
  {
    id: 'doors',
    label: 'فتح البوابة',
    caption: 'انفتاح بوابة الأوبسيديان السوداء مع لمعة رمادية ناعمة',
  },
  {
    id: 'descent',
    label: 'هبوط التاج',
    caption: 'هبوط التاج التساعي من الأعلى مع نبضة هالة رمادية هادئة',
  },
  {
    id: 'meteor',
    label: 'موكب الشهاب',
    caption: 'عبور شهاب رمادي مصقول يسبق دخول صاحب العرش',
  },
  {
    id: 'seal',
    label: 'الختم المظلم',
    caption: 'انتشار ختمين متعاكسين من الجرافيت المطفي لحظة إعلان الحضور',
  },
];

const STARLIGHT_POINTS = [
  { top: '12%', left: '14%', size: 8, delay: '0s', duration: '3.4s' },
  { top: '20%', left: '84%', size: 10, delay: '0.8s', duration: '2.9s' },
  { top: '34%', left: '9%', size: 6, delay: '1.4s', duration: '3.8s' },
  { top: '28%', left: '91%', size: 7, delay: '0.4s', duration: '3.1s' },
  { top: '62%', left: '18%', size: 5, delay: '1.9s', duration: '4.1s' },
  { top: '58%', left: '82%', size: 6, delay: '1.1s', duration: '3.5s' },
  { top: '76%', left: '28%', size: 5, delay: '2.2s', duration: '3.7s' },
  { top: '74%', left: '72%', size: 7, delay: '0.6s', duration: '3.2s' },
];

const DUST_MOTES = [
  { bottom: '6%', left: '22%', size: 3, delay: '0s', duration: '4.2s' },
  { bottom: '10%', left: '38%', size: 2, delay: '1.1s', duration: '5.1s' },
  { bottom: '8%', left: '52%', size: 3, delay: '0.5s', duration: '4.8s' },
  { bottom: '12%', left: '66%', size: 2, delay: '1.7s', duration: '4.4s' },
  { bottom: '7%', left: '79%', size: 3, delay: '2.4s', duration: '5.3s' },
  { bottom: '14%', left: '31%', size: 2, delay: '2.9s', duration: '4.9s' },
  { bottom: '9%', left: '61%', size: 3, delay: '0.9s', duration: '5.4s' },
];

const ROYAL_DECREE_MESSAGES = [
  {
    id: 'welcome',
    label: 'تحية العرش',
    text: 'أهلاً بالجميع في الغرفة، أمسية تليق بحضوركم.',
  },
  {
    id: 'decree',
    label: 'مرسوم ملكي',
    text: 'مساء الفخامة والوقار — لنبدأ الأمسية معاً.',
  },
  {
    id: 'honor',
    label: 'إهداء خاص',
    text: 'شكراً لتواجدكم الرائع ودعمكم المستمر.',
  },
];

const SOVEREIGN_PRIVILEGES = [
  {
    title: 'شارة العرش بالأسود والرمادي',
    detail: 'أوبسيديان أسود فاحم مع لمسات رمادية ناعمة وتاج تساعي مصقول بلمعة هادئة.',
    icon: Crown,
  },
  {
    title: 'موكب دخول الأوبسيديان الأسطوري',
    detail: '4 حركات دخول ملكية: فتح البوابة، هبوط التاج، الشهاب الرمادي، والختم المظلم أمام الجميع.',
    icon: Sparkles,
  },
  {
    title: 'هالات مدارية ثلاثية الأبعاد',
    detail: 'حلقات رمادية داكنة دوّارة متعاكسة مع هالة صوتية سداسية تتناغم أثناء التحدث.',
    icon: Volume2,
  },
  {
    title: 'فقاعة المرسوم الملكي في الدردشة',
    detail: 'فقاعة سوداء مطفية بإطار رمادي خفيف وتوقيع اسم أوبسيديان أنيق.',
    icon: MessageSquare,
  },
  {
    title: 'أولوية السيادة المطلقة في الظهور',
    detail: 'صدارة قوائم المتحدثين والمشاهدين والأعضاء المميزين في الغرف والتصنيفات.',
    icon: Shield,
  },
  {
    title: 'صلاحية سنوية كاملة 365 يوماً',
    detail: 'استمرارية كاملة للمزايا والشارة والهالات الملكية طوال العام بأقصى درجات التميّز.',
    icon: Check,
  },
];

/** Multi-layer rotating imperial halos — Stealth Matte Black & Soft Smoked Gray */
const ImperialHaloCluster: React.FC<{
  size?: 'hero' | 'ceremony';
  animateEntry?: boolean;
}> = ({ size = 'hero', animateEntry = false }) => {
  const boxClass =
    size === 'ceremony'
      ? 'w-64 h-44 sm:w-80 sm:h-48'
      : 'w-56 h-36 sm:w-68 sm:h-40';
  const sunburstClass = size === 'ceremony' ? 'w-56 h-56 sm:w-64 sm:h-64' : 'w-48 h-48 sm:w-52 sm:h-52';
  const outerRingClass = size === 'ceremony' ? 'w-48 h-48 sm:w-56 sm:h-56' : 'w-40 h-40 sm:w-48 sm:h-48';
  const innerRingClass = size === 'ceremony' ? 'w-36 h-36 sm:w-44 sm:h-44' : 'w-32 h-32 sm:w-36 sm:h-36';
  const equatorClass = size === 'ceremony' ? 'w-56 h-56 sm:w-68 sm:h-68' : 'w-48 h-48 sm:w-56 sm:h-56';

  return (
    <div
      className={`relative mx-auto flex items-center justify-center ${boxClass}`}
      style={{ perspective: '760px' }}
    >
      {/* Slow rotating soft-gray sunburst halo */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute rounded-full opacity-28 vip23-sunburst ${sunburstClass}`}
        style={{
          background:
            'repeating-conic-gradient(from 0deg, rgba(161,161,170,0.34) 0deg 6deg, transparent 6deg 30deg)',
          maskImage: 'radial-gradient(circle, rgba(0,0,0,0.92) 18%, rgba(0,0,0,0.28) 54%, transparent 72%)',
          WebkitMaskImage:
            'radial-gradient(circle, rgba(0,0,0,0.92) 18%, rgba(0,0,0,0.28) 54%, transparent 72%)',
        }}
      />

      {/* Slow rotating brushed-gunmetal horology tick dial */}
      <svg
        aria-hidden="true"
        viewBox="0 0 220 220"
        className={`pointer-events-none absolute opacity-45 vip23-dial-spin ${sunburstClass}`}
      >
        <circle cx="110" cy="110" r="102" fill="none" stroke="#52525B" strokeWidth="0.8" />
        <circle cx="110" cy="110" r="95" fill="none" stroke="#71717A" strokeWidth="0.6" strokeDasharray="2 7" />
        {Array.from({ length: 24 }).map((_, i) => {
          const deg = i * 15;
          const isMajor = i % 3 === 0;
          return (
            <line
              key={deg}
              x1="110"
              y1={isMajor ? '7' : '11'}
              x2="110"
              y2={isMajor ? '19' : '16'}
              stroke={isMajor ? '#D4D4D8' : '#71717A'}
              strokeWidth={isMajor ? '1.6' : '0.9'}
              transform={`rotate(${deg} 110 110)`}
            />
          );
        })}
      </svg>

      {/* Rhythmic expanding concentric gray halo pulses */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute rounded-full border border-[#A1A1AA]/34 vip23-halo-pulse ${innerRingClass}`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute rounded-full border border-[#52525B]/42 vip23-halo-pulse ${innerRingClass}`}
        style={{ animationDelay: '1.6s' }}
      />

      {/* Twin counter-rotating orbital rings with soft-gray pearls */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute rounded-full border border-[#A1A1AA]/20 vip23-orbit-cw ${outerRingClass}`}
      >
        <span className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-[#D4D4D8] shadow-[0_0_10px_rgba(161,161,170,0.8)]" />
        <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-[#71717A] shadow-[0_0_6px_#52525B]" />
      </span>
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute rounded-full border border-[#71717A]/30 border-dashed vip23-orbit-ccw ${innerRingClass}`}
      >
        <span className="absolute top-1/2 -left-1 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-[#A1A1AA] shadow-[0_0_6px_#71717A]" />
      </span>

      {/* Twin 3D tilted equatorial rotating halos */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute rounded-full border border-[#A1A1AA]/32 vip23-equator-a ${equatorClass}`}
        style={{ transformStyle: 'preserve-3d' }}
      >
        <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-[#E4E4E7] shadow-[0_0_12px_rgba(212,212,216,0.75),0_0_20px_rgba(82,82,91,0.6)]" />
      </span>
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute rounded-full border border-[#52525B]/36 vip23-equator-b ${innerRingClass}`}
        style={{ transformStyle: 'preserve-3d' }}
      >
        <span className="absolute top-1/2 -right-1 -translate-y-1/2 w-2 h-2 rounded-full bg-[#A1A1AA] shadow-[0_0_8px_#71717A]" />
      </span>

      {/* Centerpiece breathing / descending VIP 23 winged emblem */}
      <div className={`relative z-10 ${animateEntry ? 'vip23-crest-descend' : ''}`}>
        <div className="vip23-crest-breathe">
          <VipBadge level={23} size="xl" />
        </div>
      </div>
    </div>
  );
};

const AmbientRoyalLayer: React.FC<{ intensive?: boolean }> = ({ intensive = false }) => (
  <>
    <img
      src={vip23BackdropImg}
      alt=""
      aria-hidden="true"
      referrerPolicy="no-referrer"
      className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center opacity-55 grayscale contrast-[1.12]"
    />
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0"
      style={{
        background:
          'linear-gradient(180deg, rgba(4,4,5,0.78) 0%, rgba(8,8,10,0.48) 38%, rgba(5,5,6,0.84) 78%, rgba(2,2,3,0.98) 100%)',
      }}
    />
    {/* Subtle soft-gray converging beam */}
    <div
      aria-hidden="true"
      className="pointer-events-none absolute top-0 left-1/2 w-[88%] h-[82%] vip23-chamber-ray"
      style={{
        background:
          'radial-gradient(ellipse at 50% 0%, rgba(212,212,216,0.22) 0%, rgba(82,82,91,0.12) 38%, transparent 74%)',
      }}
    />
    {/* Subtle diagonal smoked-gray meteor streak */}
    <span
      aria-hidden="true"
      className="pointer-events-none absolute top-[18%] right-[12%] h-[1.5px] w-44 rounded-full vip23-meteor"
      style={{
        background:
          'linear-gradient(90deg, rgba(228,228,231,0.8) 0%, rgba(113,113,122,0.5) 28%, transparent 100%)',
        boxShadow: '0 0 10px rgba(161,161,170,0.5)',
      }}
    />
    {/* Subtle gray starlight points */}
    {STARLIGHT_POINTS.slice(0, intensive ? STARLIGHT_POINTS.length : 6).map((pt, idx) => (
      <span
        key={idx}
        aria-hidden="true"
        className="pointer-events-none absolute vip23-star"
        style={{
          top: pt.top,
          left: pt.left,
          width: pt.size,
          height: pt.size,
          animationDelay: pt.delay,
          animationDuration: pt.duration,
        }}
      >
        <svg viewBox="0 0 24 24" className="w-full h-full" fill="none">
          <path
            d="M12 0L14.6 9.4L24 12L14.6 14.6L12 24L9.4 14.6L0 12L9.4 9.4L12 0Z"
            fill={idx % 2 === 0 ? '#D4D4D8' : '#71717A'}
          />
        </svg>
      </span>
    ))}
    {/* Floating subtle gray dust motes */}
    {DUST_MOTES.map((mote, idx) => (
      <span
        key={idx}
        aria-hidden="true"
        className="pointer-events-none absolute rounded-full vip23-dust"
        style={{
          bottom: mote.bottom,
          left: mote.left,
          width: mote.size,
          height: mote.size,
          backgroundColor: idx % 2 === 0 ? '#D4D4D8' : '#71717A',
          boxShadow: idx % 2 === 0 ? '0 0 7px rgba(212,212,216,0.7)' : '0 0 6px rgba(113,113,122,0.65)',
          animationDelay: mote.delay,
          animationDuration: mote.duration,
        }}
      />
    ))}
  </>
);

/** Twin matte black doors trimmed in soft smoked gray */
const SplitImperialDoors: React.FC<{ triggerKey: string }> = ({ triggerKey }) => (
  <div
    key={triggerKey}
    aria-hidden="true"
    className="pointer-events-none absolute inset-0 z-30 flex overflow-hidden"
  >
    <div
      className="h-full w-1/2 vip23-door-left border-l border-[#A1A1AA]/45 shadow-[12px_0_40px_rgba(0,0,0,0.96)]"
      style={{
        background:
          'linear-gradient(90deg, #020203 0%, #0A0A0C 80%, #1C1C20 100%)',
      }}
    />
    <div
      className="h-full w-1/2 vip23-door-right border-r border-[#A1A1AA]/45 shadow-[-12px_0_40px_rgba(0,0,0,0.96)]"
      style={{
        background:
          'linear-gradient(270deg, #020203 0%, #0A0A0C 80%, #1C1C20 100%)',
      }}
    />
  </div>
);

export const Vip23HeroChamber: React.FC<{
  profile: UserProfile;
  points: number;
  onOpenCeremony?: () => void;
}> = ({ profile, points, onOpenCeremony }) => {
  const tierMeta = vipTierPerksFor(23);

  return (
    <div className="relative rounded-3xl p-[1px] overflow-hidden shadow-[0_24px_70px_rgba(0,0,0,0.92)]">
      {/* Rotating matte black & soft gray metallic border */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-[-120%] vip23-border-gleam"
        style={{
          background:
            'conic-gradient(from 0deg, rgba(82,82,91,0.14) 0deg, rgba(212,212,216,0.72) 55deg, rgba(113,113,122,0.5) 95deg, rgba(82,82,91,0.1) 180deg, rgba(161,161,170,0.48) 260deg, rgba(82,82,91,0.14) 360deg)',
        }}
      />
      <div className="relative rounded-[23px] bg-[#050506] overflow-hidden px-5 py-7 sm:px-8 sm:py-9 text-center space-y-5">
        <AmbientRoyalLayer intensive />

        <div className="relative z-10">
          <ImperialHaloCluster size="hero" />
        </div>

        <div className="relative z-10 space-y-2">
          <p className="text-[11px] font-bold text-[#A1A1AA] tracking-wide">
            القمة الملكية المطلقة · VIP 23
          </p>
          <h3
            className="font-display text-2xl sm:text-3xl font-black text-[#E4E4E7]"
            style={{ textWrap: 'balance' }}
          >
            {tierMeta.rankTitle}
          </h3>
          <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs text-[#A1A1AA]">
            <span className="tabular-nums">رصيدك: {formatNum(points)} نقطة</span>
            <span aria-hidden="true" className="text-[#52525B]">
              ·
            </span>
            <span className="tabular-nums">الصلاحية: 365 يوماً</span>
          </div>
        </div>

        {/* Hairline crown divider */}
        <div className="relative z-10 flex items-center justify-center gap-3 max-w-xs mx-auto">
          <span className="h-px flex-1 bg-gradient-to-l from-[#71717A]/60 to-transparent" />
          <Crown className="w-4 h-4 text-[#D4D4D8]" />
          <span className="h-px flex-1 bg-gradient-to-r from-[#71717A]/60 to-transparent" />
        </div>

        {/* Owner lockup + Ceremony trigger */}
        <div className="relative z-10 flex flex-col sm:flex-row items-center justify-center gap-4 pt-1">
          <div className="flex items-center gap-3">
            <GoldAvatar
              url={profile.avatarUrl}
              name={profile.displayName}
              size="sm"
              frameId={profile.activeFrameId}
              vipLevel={23}
              isSpeaking
              speakingIntensity={60}
            />
            <div className="text-right">
              <VipUsername
                name={profile.displayName}
                vipLevel={23}
                className="font-black text-sm"
              />
              <p className="text-[11px] text-[#8F8F99]">صاحب العرش الإمبراطوري</p>
            </div>
          </div>

          {onOpenCeremony && (
            <button
              type="button"
              onClick={onOpenCeremony}
              className="min-h-[42px] px-4 rounded-xl bg-[#E4E4E7] text-[#09090B] hover:bg-white font-black text-xs inline-flex items-center gap-2 shadow-[0_8px_24px_rgba(0,0,0,0.65)] active:scale-[0.97] transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>مشاهدة العرض الملكي</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export const Vip23FullscreenCeremonyModal: React.FC<{
  open: boolean;
  onClose: () => void;
  profile: UserProfile;
}> = ({ open, onClose, profile }) => {
  const [replayKey, setReplayKey] = useState(1);
  const [mode, setMode] = useState<EntranceMode>('doors');

  useBodyScrollLock(open);

  useEffect(() => {
    if (!open) return;
    setReplayKey((k) => k + 1);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const activeMode = ENTRANCE_MODES.find((m) => m.id === mode) || ENTRANCE_MODES[0];

  const triggerMode = (nextMode: EntranceMode) => {
    setMode(nextMode);
    setReplayKey((k) => k + 1);
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="العرض الملكي VIP 23"
      className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/95 backdrop-blur-md p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl rounded-3xl overflow-hidden border border-[#A1A1AA]/30 bg-[#050506] shadow-[0_32px_90px_rgba(0,0,0,0.98)]"
        onClick={(e) => e.stopPropagation()}
      >
        <AmbientRoyalLayer intensive />

        {/* Split matte black doors entrance */}
        {mode === 'doors' && (
          <SplitImperialDoors triggerKey={`ceremony-doors-${replayKey}`} />
        )}

        {/* Expanding soft-gray shockwave burst */}
        <span
          key={`shock-${mode}-${replayKey}`}
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-56 h-56 rounded-full border-2 border-[#A1A1AA]/55 vip23-shockwave z-10"
          style={{
            boxShadow: '0 0 26px rgba(161,161,170,0.32), inset 0 0 18px rgba(82,82,91,0.28)',
          }}
        />
        {mode === 'meteor' && (
          <span
            key={`shock2-${replayKey}`}
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-44 h-44 rounded-full border border-[#71717A]/65 vip23-shockwave z-10"
            style={{ animationDelay: '0.18s' }}
          />
        )}
        {mode === 'seal' && (
          <>
            <span
              key={`seal-outer-${replayKey}`}
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-1/2 w-52 h-52 rounded-2xl border border-[#D4D4D8]/60 vip23-seal-ring z-10"
              style={{ boxShadow: '0 0 28px rgba(161,161,170,0.3)' }}
            />
            <span
              key={`seal-inner-${replayKey}`}
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-1/2 w-40 h-40 rounded-full border-2 border-[#71717A]/70 border-dashed vip23-seal-ring z-10"
              style={{ animationDelay: '0.16s' }}
            />
          </>
        )}

        {/* Sweeping smoked-gray light curtain on replay */}
        <div
          key={`curtain-${mode}-${replayKey}`}
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 w-1/2 vip23-parade-sweep z-10"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(161,161,170,0.16) 45%, rgba(228,228,231,0.24) 52%, transparent 100%)',
          }}
        />

        {/* Top actions */}
        <div className="relative z-40 flex items-center justify-between px-5 pt-4">
          <button
            type="button"
            onClick={() => setReplayKey((k) => k + 1)}
            className="min-h-[40px] px-3.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] text-[#E4E4E7] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>إعادة العرض</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق العرض الملكي"
            className="min-h-[40px] min-w-[40px] rounded-xl bg-white/[0.08] hover:bg-white/[0.15] text-[#E4E4E7] flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Ceremony stage */}
        <div
          key={`stage-${mode}-${replayKey}`}
          className={`relative z-20 px-6 pb-6 pt-5 sm:px-10 sm:pb-8 text-center space-y-5 ${
            mode === 'meteor' ? 'vip23-banner-meteor' : 'vip23-parade-enter'
          }`}
        >
          <ImperialHaloCluster size="ceremony" animateEntry={mode !== 'doors'} />

          <div className="flex flex-col items-center gap-3">
            <GoldAvatar
              url={profile.avatarUrl}
              name={profile.displayName}
              size="lg"
              frameId={profile.activeFrameId}
              vipLevel={23}
              isSpeaking
              speakingIntensity={88}
            />
            <div className="space-y-1.5">
              <p className="text-xs font-bold text-[#A1A1AA]">
                موكب دخول العرش الإمبراطوري
              </p>
              <VipUsername
                name={profile.displayName}
                vipLevel={23}
                className="font-black text-xl sm:text-2xl"
              />
              <p className="text-xs text-[#A1A1AA] max-w-md mx-auto leading-relaxed">
                {activeMode.caption}
              </p>
            </div>
          </div>

          {/* Interactive legendary entrance choreography selector */}
          <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
            {ENTRANCE_MODES.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => triggerMode(item.id)}
                className={`min-h-[38px] px-3.5 rounded-xl text-xs font-extrabold whitespace-nowrap transition-all cursor-pointer ${
                  mode === item.id
                    ? 'bg-[#E4E4E7] text-[#09090B] shadow-[0_0_16px_rgba(161,161,170,0.3)]'
                    : 'bg-white/[0.06] text-[#A1A1AA] hover:bg-white/[0.12] hover:text-[#E4E4E7]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
};

export const Vip23ImperialShowcase: React.FC<{
  profile: UserProfile;
  userLevel: number;
  userPoints: number;
  onOpenCeremony: () => void;
}> = ({ profile, userLevel, userPoints, onOpenCeremony }) => {
  const [waveActive, setWaveActive] = useState(true);
  const [waveIntensity, setWaveIntensity] = useState(78);
  const [paradeKey, setParadeKey] = useState(1);
  const [paradeMode, setParadeMode] = useState<EntranceMode>('doors');
  const [decreeIdx, setDecreeIdx] = useState(0);

  const tier = VIP_LEVELS.find((v) => v.level === 23) || VIP_LEVELS[VIP_LEVELS.length - 1];
  const waveMeta = vipWaveMeta(23);
  const bubbleStyle = vipChatBubbleStyle(23);
  const bubbleTextStyle = vipChatTextStyle(23);
  const unlocked = userLevel >= 23;
  const pointsShort = Math.max(0, tier.totalPoints - userPoints);
  const activeDecree = ROYAL_DECREE_MESSAGES[decreeIdx];

  const selectParadeMode = (nextMode: EntranceMode) => {
    setParadeMode(nextMode);
    setParadeKey((k) => k + 1);
  };

  return (
    <div className="relative rounded-3xl p-[1px] overflow-hidden shadow-[0_24px_65px_rgba(0,0,0,0.92)]">
      {/* Rotating stealth black & soft gray metallic border */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-[-120%] vip23-border-gleam opacity-80"
        style={{
          background:
            'conic-gradient(from 0deg, rgba(82,82,91,0.12) 0deg, rgba(212,212,216,0.68) 60deg, rgba(113,113,122,0.46) 110deg, rgba(82,82,91,0.08) 190deg, rgba(161,161,170,0.42) 280deg, rgba(82,82,91,0.12) 360deg)',
        }}
      />

      <div className="relative rounded-[23px] bg-[#050506] overflow-hidden divide-y divide-white/[0.08]">
        {/* 1. Sovereign Hero Chamber Header */}
        <section className="relative px-5 py-7 sm:px-7 sm:py-8 overflow-hidden text-center space-y-5">
          <AmbientRoyalLayer intensive />

          <div className="relative z-10 flex items-center justify-between gap-3 text-right">
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-[#A1A1AA]">
                إصدار مطوّر · العرش الإمبراطوري
              </p>
              <h4 className="font-display text-lg sm:text-xl font-black text-[#E4E4E7] mt-0.5 truncate">
                VIP 23 · أوبسيديان أسود ورمادي
              </h4>
            </div>
            <button
              type="button"
              onClick={onOpenCeremony}
              className="min-h-[40px] px-3.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] text-[#E4E4E7] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors shrink-0 whitespace-nowrap"
            >
              <Maximize2 className="w-3.5 h-3.5 text-[#D4D4D8]" />
              <span>عرض كامل</span>
            </button>
          </div>

          {/* Multi-layer rotating imperial halos & winged crown centerpiece */}
          <div className="relative z-10">
            <ImperialHaloCluster size="hero" />
          </div>

          {/* Unboxed clean metadata strip */}
          <div className="relative z-10 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs text-[#A1A1AA]">
            <span className="tabular-nums">المطلوب: {formatNum(tier.totalPoints)} نقطة</span>
            <span aria-hidden="true" className="text-[#52525B]">
              ·
            </span>
            <span className="tabular-nums">الصلاحية: {tier.days} يوماً</span>
            <span aria-hidden="true" className="text-[#52525B]">
              ·
            </span>
            <span className={unlocked ? 'text-[#5EEAD4] font-bold' : 'text-[#D4D4D8] font-bold'}>
              {unlocked ? (
                <span className="inline-flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" />
                  مفعّل لديك
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Lock className="w-3 h-3" />
                  متبقي {formatNum(pointsShort)} نقطة
                </span>
              )}
            </span>
          </div>
        </section>

        {/* 2. Interactive Legendary Entry Parade Simulator */}
        <section className="px-5 py-5 sm:px-7 space-y-3.5 bg-[#08080A]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <h5 className="text-sm font-black text-[#E4E4E7]">حركات الدخول الأسطورية</h5>
              <p className="text-xs text-[#8F8F99] mt-0.5">
                اختر نوع الموكب وشاهد لحظة الوصول أمام جميع الحاضرين
              </p>
            </div>
            <button
              type="button"
              onClick={() => setParadeKey((k) => k + 1)}
              className="min-h-[40px] px-3.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] text-[#E4E4E7] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors shrink-0 whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5" />
              <span>إعادة الموكب</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {ENTRANCE_MODES.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => selectParadeMode(item.id)}
                className={`min-h-[36px] px-3 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  paradeMode === item.id
                    ? 'bg-[#E4E4E7] text-[#09090B]'
                    : 'bg-white/[0.05] text-[#A1A1AA] hover:bg-white/[0.1] hover:text-[#E4E4E7]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="relative rounded-2xl overflow-hidden bg-gradient-to-l from-[#09090B] via-[#16161A] to-[#040405] border border-[#71717A]/35 px-4 py-4">
            {paradeMode === 'doors' && (
              <SplitImperialDoors triggerKey={`parade-doors-${paradeKey}`} />
            )}

            {/* Shockwave burst / Dark Seal rings */}
            <span
              key={`parade-shock-${paradeMode}-${paradeKey}`}
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-28 h-28 rounded-full border border-[#A1A1AA]/55 vip23-shockwave"
            />
            {paradeMode === 'seal' && (
              <span
                key={`parade-seal-${paradeKey}`}
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-1/2 w-32 h-32 rounded-2xl border border-[#D4D4D8]/60 vip23-seal-ring"
              />
            )}

            <div
              key={`sweep-${paradeMode}-${paradeKey}`}
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 w-2/5 vip23-parade-sweep"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(161,161,170,0.16) 48%, rgba(228,228,231,0.22) 54%, transparent 100%)',
              }}
            />

            <div
              key={`banner-${paradeMode}-${paradeKey}`}
              className={`relative z-10 flex items-center justify-between gap-3 ${
                paradeMode === 'meteor'
                  ? 'vip23-banner-meteor'
                  : paradeMode === 'descent'
                    ? 'vip23-crest-descend'
                    : 'vip23-parade-enter'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <GoldAvatar
                  url={profile.avatarUrl}
                  name={profile.displayName}
                  size="sm"
                  frameId={profile.activeFrameId}
                  vipLevel={23}
                  isSpeaking
                  speakingIntensity={65}
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <VipUsername
                      name={profile.displayName}
                      vipLevel={23}
                      className="font-black text-sm truncate"
                    />
                  </div>
                  <p className="text-[11px] text-[#A1A1AA] mt-0.5 truncate">
                    دخل الغرفة بموكب العرش الإمبراطوري
                  </p>
                </div>
              </div>
              <div className="shrink-0">
                <VipBadge level={23} size="sm" />
              </div>
            </div>
          </div>
        </section>

        {/* 3. Voice Throne Seat (6-ring Aura) + Royal Decree Chat Bubble */}
        <section className="px-5 py-5 sm:px-7 grid grid-cols-1 md:grid-cols-2 gap-6 bg-[#050506]">
          {/* Voice Throne Aura */}
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h5 className="text-sm font-black text-[#E4E4E7]">{waveMeta.title}</h5>
                <p className="text-xs text-[#8F8F99] mt-0.5">6 حلقات ضوئية أثناء التحدث</p>
              </div>
              <button
                type="button"
                onClick={() => setWaveActive((v) => !v)}
                className="min-h-[40px] px-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-[#E4E4E7] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
              >
                {waveActive ? (
                  <>
                    <VolumeX className="w-3.5 h-3.5 text-[#8F8F99]" />
                    <span>إيقاف</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5 text-[#D4D4D8]" />
                    <span>تشغيل</span>
                  </>
                )}
              </button>
            </div>

            <div className="relative py-5 flex flex-col items-center justify-center gap-4">
              <div className="relative flex items-center justify-center">
                {waveActive && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute w-36 h-36 rounded-full border border-[#A1A1AA]/25 border-dashed vip23-orbit-cw"
                  />
                )}
                <GoldAvatar
                  url={profile.avatarUrl}
                  name={profile.displayName}
                  size="lg"
                  frameId={profile.activeFrameId}
                  vipLevel={23}
                  isSpeaking={waveActive}
                  speakingIntensity={waveIntensity}
                />
              </div>

              <label className="w-full max-w-xs space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-[#8F8F99]">
                  <span>شدة التموج الصوتي</span>
                  <span className="tabular-nums text-[#D4D4D8] font-bold">
                    {waveActive ? `${waveIntensity}%` : 'متوقف'}
                  </span>
                </div>
                <input
                  type="range"
                  min={25}
                  max={100}
                  value={waveIntensity}
                  disabled={!waveActive}
                  onChange={(e) => setWaveIntensity(Number(e.target.value))}
                  className="w-full accent-[#D4D4D8] cursor-pointer disabled:opacity-40"
                />
              </label>
            </div>
          </div>

          {/* Royal Decree Chat Bubble */}
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h5 className="text-sm font-black text-[#E4E4E7]">فقاعة المرسوم الملكي</h5>
                <p className="text-xs text-[#8F8F99] mt-0.5">تجربة رسائلك داخل الغرف</p>
              </div>
            </div>

            {/* Interactive phrase selector */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {ROYAL_DECREE_MESSAGES.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setDecreeIdx(idx)}
                  className={`min-h-[36px] px-3 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    idx === decreeIdx
                      ? 'bg-[#E4E4E7] text-[#09090B]'
                      : 'bg-white/[0.05] text-[#A1A1AA] hover:bg-white/[0.1] hover:text-[#E4E4E7]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div
              className="rounded-2xl px-4 py-3.5 space-y-1.5 transition-all"
              style={
                bubbleStyle || {
                  background: 'linear-gradient(135deg, rgba(5,5,6,0.98), rgba(20,20,24,0.96))',
                  border: '1px solid rgba(161,161,170,0.5)',
                }
              }
            >
              <div className="flex items-center gap-2 flex-wrap">
                <VipBadge level={23} size="xs" />
                <VipUsername
                  name={profile.displayName}
                  vipLevel={23}
                  className="font-extrabold text-xs"
                />
              </div>
              <p
                className="text-xs leading-relaxed font-semibold"
                style={bubbleTextStyle || { color: '#E4E4E7' }}
              >
                {activeDecree.text}
              </p>
            </div>

            {/* All badge sizes preview */}
            <div className="pt-2 border-t border-white/[0.08] flex items-center justify-between gap-2">
              <span className="text-[11px] text-[#8F8F99]">أحجام الشارة في التطبيق</span>
              <div className="flex items-center gap-2.5">
                <VipBadge level={23} size="xs" staticMode />
                <VipBadge level={23} size="sm" staticMode />
                <VipBadge level={23} size="md" />
              </div>
            </div>
          </div>
        </section>

        {/* 4. Sovereign Identity Strip (Live Profile & Room Snapshot) */}
        <section className="px-5 py-4 sm:px-7 bg-[#060608] flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <GoldAvatar
              url={profile.avatarUrl}
              name={profile.displayName}
              size="md"
              frameId={profile.activeFrameId}
              vipLevel={23}
              isSpeaking
              speakingIntensity={72}
            />
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <VipUsername name={profile.displayName} vipLevel={23} className="font-black text-sm" />
                <VipBadge level={23} size="xs" />
              </div>
              <p className="text-[11px] text-[#A1A1AA] truncate">
                هوية الأوبسيديان الأسود والرمادي كما تظهر في الغرف والملف الشخصي
              </p>
            </div>
          </div>
          <span className="text-[11px] font-bold text-[#D4D4D8] tabular-nums shrink-0">
            6 حلقات صوتية · 4 مواكب دخول
          </span>
        </section>

        {/* 5. Sovereign Privileges List (hairline editorial layout) */}
        <section className="px-5 py-5 sm:px-7 bg-[#08080A] space-y-3">
          <div className="space-y-0.5">
            <h5 className="text-sm font-black text-[#E4E4E7]">امتيازات VIP 23 الحصرية</h5>
            <p className="text-xs text-[#8F8F99]">
              حزمة ملكية كاملة بالأسود الفاحم والرمادي الهادئ لتميّزك في كل شاشة وغرفة
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 divide-y sm:divide-y-0 divide-white/[0.07]">
            {SOVEREIGN_PRIVILEGES.map((priv, idx) => {
              const Icon = priv.icon;
              return (
                <div
                  key={priv.title}
                  className={`py-3.5 flex items-start gap-3 ${
                    idx >= 2 ? 'sm:border-t sm:border-white/[0.07]' : ''
                  }`}
                >
                  <span className="w-9 h-9 rounded-xl bg-white/[0.06] flex items-center justify-center shrink-0 mt-0.5">
                    <Icon className="w-4 h-4 text-[#D4D4D8]" />
                  </span>
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-xs font-extrabold text-[#E4E4E7]">{priv.title}</p>
                    <p className="text-[11px] text-[#8F8F99] leading-relaxed">{priv.detail}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
