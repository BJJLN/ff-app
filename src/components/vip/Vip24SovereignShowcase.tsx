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
import vip24BackdropImg from '../../assets/images/vip24_sovereign_gold_backdrop_1798874645548.jpg';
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
    label: 'بوابة الذهب',
    caption: 'انفتاح بوابتي الأوبسيديان المطعّمتين بذهب الشامبين العتيق أمام الحاضرين',
  },
  {
    id: 'descent',
    label: 'هبوط التاج الأسمى',
    caption: 'هبوط التاج الأحد عشري الذهبي مع هالات فلكية متتابعة وبريق عاجي دافئ',
  },
  {
    id: 'meteor',
    label: 'الشهاب الذهبي',
    caption: 'عبور شهاب ذهبي مصقول يعلن قدوم صاحب العرش الأسمى إلى الغرفة',
  },
  {
    id: 'seal',
    label: 'ختم السيادة',
    caption: 'انتشار ختمين ذهبيين متعاكسين يثبّتان هيبة الحضور الملكي المطلقة',
  },
];

const STARLIGHT_POINTS = [
  { top: '12%', left: '14%', size: 9, delay: '0s', duration: '3.2s' },
  { top: '20%', left: '84%', size: 11, delay: '0.7s', duration: '2.8s' },
  { top: '34%', left: '9%', size: 6, delay: '1.3s', duration: '3.6s' },
  { top: '28%', left: '91%', size: 8, delay: '0.4s', duration: '3s' },
  { top: '62%', left: '18%', size: 6, delay: '1.8s', duration: '3.9s' },
  { top: '58%', left: '82%', size: 7, delay: '1s', duration: '3.3s' },
  { top: '76%', left: '28%', size: 5, delay: '2.1s', duration: '3.5s' },
  { top: '74%', left: '72%', size: 8, delay: '0.5s', duration: '3s' },
];

const DUST_MOTES = [
  { bottom: '6%', left: '20%', size: 3, delay: '0s', duration: '4s' },
  { bottom: '10%', left: '36%', size: 2, delay: '1s', duration: '4.9s' },
  { bottom: '8%', left: '50%', size: 3, delay: '0.4s', duration: '4.5s' },
  { bottom: '12%', left: '64%', size: 2, delay: '1.6s', duration: '4.2s' },
  { bottom: '7%', left: '78%', size: 3, delay: '2.2s', duration: '5.1s' },
  { bottom: '14%', left: '29%', size: 2, delay: '2.7s', duration: '4.7s' },
  { bottom: '9%', left: '60%', size: 3, delay: '0.8s', duration: '5.2s' },
];

const SOVEREIGN_DECREES = [
  {
    id: 'welcome',
    label: 'تحية السيادة',
    text: 'أهلاً بالجميع — الليلة لها بريقها الخاص بوجودكم.',
  },
  {
    id: 'decree',
    label: 'مرسوم العرش',
    text: 'حضورٌ يليق بالقمّة... لنبدأ الأمسية معاً.',
  },
  {
    id: 'honor',
    label: 'إهداء ملكي',
    text: 'شكراً لتقديركم الدائم، دمتم في أرقى حال.',
  },
];

const SOVEREIGN_PRIVILEGES = [
  {
    title: 'تاج VIP 24 الأحد عشري المجنّح',
    detail: 'أوبسيديان فاحم مطعّم بذهب الشامبين العتيق مع جوهرة عاجية مركزية ولمعة مائلة مستمرة.',
    icon: Crown,
  },
  {
    title: '4 حركات دخول ملكية استثنائية',
    detail: 'بوابة الذهب، هبوط التاج الأسمى، الشهاب الذهبي، وختم السيادة أمام جميع أعضاء الغرفة.',
    icon: Sparkles,
  },
  {
    title: 'هالة سباعية الحلقات أثناء التحدث',
    detail: 'أوسع هالة صوتية في التطبيق بـ 7 حلقات ذهبية متناغمة مع قرص فلكي دوّار.',
    icon: Volume2,
  },
  {
    title: 'فقاعة السيادة المطلقة في الدردشة',
    detail: 'خلفية أوبسيديان داكنة بإطار ذهب شامبين وتوقيع اسم ذهبي متوهج يفصلك عن الجميع.',
    icon: MessageSquare,
  },
  {
    title: 'صدارة مطلقة في الغرف والقوائم',
    detail: 'أولوية قصوى في ترتيب المتحدثين والمشاهدين وحجز مقاعد VIP 24 الحصرية.',
    icon: Shield,
  },
  {
    title: 'صلاحية سنوية كاملة 365 يوماً',
    detail: 'أعلى قمة هيبة واستمرارية في التطبيق بكامل المزايا والهالات طوال العام.',
    icon: Check,
  },
];

const SovereignHaloCluster: React.FC<{
  size?: 'hero' | 'ceremony';
  animateEntry?: boolean;
}> = ({ size = 'hero', animateEntry = false }) => {
  const boxClass =
    size === 'ceremony'
      ? 'w-72 h-48 sm:w-88 sm:h-52'
      : 'w-60 h-40 sm:w-72 sm:h-44';
  const sunburstClass = size === 'ceremony' ? 'w-60 h-60 sm:w-72 sm:h-72' : 'w-52 h-52 sm:w-56 sm:h-56';
  const outerRingClass = size === 'ceremony' ? 'w-52 h-52 sm:w-60 sm:h-60' : 'w-44 h-44 sm:w-52 sm:h-52';
  const innerRingClass = size === 'ceremony' ? 'w-40 h-40 sm:w-48 sm:h-48' : 'w-34 h-34 sm:w-40 sm:h-40';
  const equatorClass = size === 'ceremony' ? 'w-60 h-60 sm:w-72 sm:h-72' : 'w-52 h-52 sm:w-60 sm:h-60';

  return (
    <div
      className={`relative mx-auto flex items-center justify-center ${boxClass}`}
      style={{ perspective: '800px' }}
    >
      {/* Antique champagne-gold sunburst halo */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute rounded-full opacity-35 vip24-sunburst ${sunburstClass}`}
        style={{
          background:
            'repeating-conic-gradient(from 0deg, rgba(243,210,122,0.42) 0deg 5deg, transparent 5deg 24deg)',
          maskImage: 'radial-gradient(circle, rgba(0,0,0,0.95) 16%, rgba(0,0,0,0.34) 55%, transparent 72%)',
          WebkitMaskImage:
            'radial-gradient(circle, rgba(0,0,0,0.95) 16%, rgba(0,0,0,0.34) 55%, transparent 72%)',
        }}
      />

      {/* Sovereign horology tick dial */}
      <svg
        aria-hidden="true"
        viewBox="0 0 220 220"
        className={`pointer-events-none absolute opacity-65 vip24-dial-spin ${sunburstClass}`}
      >
        <circle cx="110" cy="110" r="103" fill="none" stroke="rgba(243,210,122,0.45)" strokeWidth="0.9" />
        <circle cx="110" cy="110" r="95" fill="none" stroke="rgba(212,162,76,0.35)" strokeWidth="0.7" strokeDasharray="3 6" />
        {Array.from({ length: 24 }).map((_, i) => {
          const deg = i * 15;
          const isMajor = i % 3 === 0;
          return (
            <line
              key={deg}
              x1="110"
              y1={isMajor ? '6' : '11'}
              x2="110"
              y2={isMajor ? '19' : '16'}
              stroke={isMajor ? '#FFF6DA' : '#D4A24C'}
              strokeWidth={isMajor ? '1.7' : '1'}
              transform={`rotate(${deg} 110 110)`}
            />
          );
        })}
      </svg>

      {/* Expanding golden halo pulses */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute rounded-full border border-[#F3D27A]/45 vip23-halo-pulse ${innerRingClass}`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute rounded-full border border-[#9E7428]/50 vip23-halo-pulse ${innerRingClass}`}
        style={{ animationDelay: '1.5s' }}
      />

      {/* Counter-rotating orbital rings with warm ivory & gold pearls */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute rounded-full border border-[#F3D27A]/28 vip23-orbit-cw ${outerRingClass}`}
      >
        <span className="absolute -top-1 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-[#FFF6DA] shadow-[0_0_12px_rgba(243,210,122,0.95)]" />
        <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-[#D4A24C] shadow-[0_0_8px_#9E7428]" />
      </span>
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute rounded-full border border-[#D4A24C]/35 border-dashed vip23-orbit-ccw ${innerRingClass}`}
      >
        <span className="absolute top-1/2 -left-1 -translate-y-1/2 w-2 h-2 rounded-full bg-[#F3D27A] shadow-[0_0_10px_#D4A24C]" />
      </span>

      {/* Twin 3D tilted equatorial gold orbits */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute rounded-full border border-[#F3D27A]/40 vip23-equator-a ${equatorClass}`}
        style={{ transformStyle: 'preserve-3d' }}
      >
        <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-[#FFF6DA] shadow-[0_0_14px_rgba(255,246,218,0.9),0_0_24px_rgba(212,162,76,0.72)]" />
      </span>
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute rounded-full border border-[#9E7428]/45 vip23-equator-b ${innerRingClass}`}
        style={{ transformStyle: 'preserve-3d' }}
      >
        <span className="absolute top-1/2 -right-1 -translate-y-1/2 w-2 h-2 rounded-full bg-[#F3D27A] shadow-[0_0_10px_#D4A24C]" />
      </span>

      <div className={`relative z-10 ${animateEntry ? 'vip23-crest-descend' : ''}`}>
        <div className="vip23-crest-breathe">
          <VipBadge level={24} size="xl" />
        </div>
      </div>
    </div>
  );
};

const AmbientSovereignLayer: React.FC<{ intensive?: boolean }> = ({ intensive = false }) => (
  <>
    <img
      src={vip24BackdropImg}
      alt=""
      aria-hidden="true"
      referrerPolicy="no-referrer"
      className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center opacity-60"
    />
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0"
      style={{
        background:
          'linear-gradient(180deg, rgba(6,5,3,0.78) 0%, rgba(14,11,6,0.46) 40%, rgba(8,6,4,0.84) 78%, rgba(3,2,1,0.98) 100%)',
      }}
    />
    {/* Volumetric champagne-gold top beam */}
    <div
      aria-hidden="true"
      className="pointer-events-none absolute top-0 left-1/2 w-[90%] h-[84%] vip23-chamber-ray"
      style={{
        background:
          'radial-gradient(ellipse at 50% 0%, rgba(243,210,122,0.28) 0%, rgba(158,116,40,0.14) 38%, transparent 74%)',
      }}
    />
    {/* Diagonal golden meteor streak */}
    <span
      aria-hidden="true"
      className="pointer-events-none absolute top-[18%] right-[12%] h-[2px] w-48 rounded-full vip23-meteor"
      style={{
        background:
          'linear-gradient(90deg, rgba(255,246,218,0.94) 0%, rgba(243,210,122,0.68) 28%, transparent 100%)',
        boxShadow: '0 0 12px rgba(243,210,122,0.65)',
      }}
    />
    {/* Champagne starlight glints */}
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
            fill={idx % 2 === 0 ? '#FFF6DA' : '#D4A24C'}
          />
        </svg>
      </span>
    ))}
    {/* Floating warm gold dust motes */}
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
          backgroundColor: idx % 2 === 0 ? '#FFF6DA' : '#F3D27A',
          boxShadow: idx % 2 === 0 ? '0 0 8px rgba(255,246,218,0.8)' : '0 0 7px rgba(212,162,76,0.75)',
          animationDelay: mote.delay,
          animationDuration: mote.duration,
        }}
      />
    ))}
  </>
);

const SplitGoldDoors: React.FC<{ triggerKey: string }> = ({ triggerKey }) => (
  <div
    key={triggerKey}
    aria-hidden="true"
    className="pointer-events-none absolute inset-0 z-30 flex overflow-hidden"
  >
    <div
      className="h-full w-1/2 vip23-door-left border-l border-[#F3D27A]/60 shadow-[12px_0_44px_rgba(0,0,0,0.96)]"
      style={{
        background: 'linear-gradient(90deg, #040302 0%, #120E07 78%, #2A1F0E 100%)',
      }}
    />
    <div
      className="h-full w-1/2 vip23-door-right border-r border-[#F3D27A]/60 shadow-[-12px_0_44px_rgba(0,0,0,0.96)]"
      style={{
        background: 'linear-gradient(270deg, #040302 0%, #120E07 78%, #2A1F0E 100%)',
      }}
    />
  </div>
);

export const Vip24HeroChamber: React.FC<{
  profile: UserProfile;
  points: number;
  onOpenCeremony?: () => void;
}> = ({ profile, points, onOpenCeremony }) => {
  const tierMeta = vipTierPerksFor(24);

  return (
    <div className="relative rounded-3xl p-[1px] overflow-hidden shadow-[0_26px_78px_rgba(0,0,0,0.95)]">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-[-120%] vip23-border-gleam"
        style={{
          background:
            'conic-gradient(from 0deg, rgba(158,116,40,0.16) 0deg, rgba(255,246,218,0.88) 55deg, rgba(212,162,76,0.62) 100deg, rgba(92,65,21,0.12) 185deg, rgba(243,210,122,0.58) 265deg, rgba(158,116,40,0.16) 360deg)',
        }}
      />
      <div className="relative rounded-[23px] bg-[#060503] overflow-hidden px-5 py-7 sm:px-8 sm:py-9 text-center space-y-5">
        <AmbientSovereignLayer intensive />

        <div className="relative z-10">
          <SovereignHaloCluster size="hero" />
        </div>

        <div className="relative z-10 space-y-2">
          <p className="text-[11px] font-bold text-[#F3D27A] tracking-wide">
            القمّة المطلقة · VIP 24
          </p>
          <h3
            className="font-display text-2xl sm:text-3xl font-black text-[#FFF6DA]"
            style={{ textWrap: 'balance' }}
          >
            {tierMeta.rankTitle}
          </h3>
          <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs text-[#D6C296]">
            <span className="tabular-nums">رصيدك: {formatNum(points)} نقطة</span>
            <span aria-hidden="true" className="text-[#9E7428]">
              ·
            </span>
            <span className="tabular-nums">الصلاحية: 365 يوماً</span>
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-center gap-3 max-w-xs mx-auto">
          <span className="h-px flex-1 bg-gradient-to-l from-[#D4A24C]/70 to-transparent" />
          <Crown className="w-4 h-4 text-[#F3D27A]" />
          <span className="h-px flex-1 bg-gradient-to-r from-[#D4A24C]/70 to-transparent" />
        </div>

        <div className="relative z-10 flex flex-col sm:flex-row items-center justify-center gap-4 pt-1">
          <div className="flex items-center gap-3">
            <GoldAvatar
              url={profile.avatarUrl}
              name={profile.displayName}
              size="sm"
              frameId={profile.activeFrameId}
              vipLevel={24}
              isSpeaking
              speakingIntensity={72}
            />
            <div className="text-right">
              <VipUsername name={profile.displayName} vipLevel={24} className="font-black text-sm" />
              <p className="text-[11px] text-[#C8B280]">صاحب العرش الأسمى</p>
            </div>
          </div>

          {onOpenCeremony && (
            <button
              type="button"
              onClick={onOpenCeremony}
              className="min-h-[42px] px-4 rounded-xl bg-gradient-to-l from-[#F3D27A] to-[#D4A24C] text-[#110C04] hover:brightness-105 font-black text-xs inline-flex items-center gap-2 shadow-[0_8px_26px_rgba(212,162,76,0.34)] active:scale-[0.97] transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>مشاهدة عرض التتويج</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export const Vip24FullscreenCeremonyModal: React.FC<{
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
      aria-label="عرض تتويج VIP 24"
      className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/95 backdrop-blur-md p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl rounded-3xl overflow-hidden border border-[#F3D27A]/40 bg-[#060503] shadow-[0_36px_96px_rgba(0,0,0,0.98)]"
        onClick={(e) => e.stopPropagation()}
      >
        <AmbientSovereignLayer intensive />

        {mode === 'doors' && <SplitGoldDoors triggerKey={`v24-ceremony-doors-${replayKey}`} />}

        <span
          key={`v24-shock-${mode}-${replayKey}`}
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-56 h-56 rounded-full border-2 border-[#F3D27A]/65 vip23-shockwave z-10"
          style={{
            boxShadow: '0 0 30px rgba(243,210,122,0.4), inset 0 0 20px rgba(158,116,40,0.32)',
          }}
        />
        {mode === 'meteor' && (
          <span
            key={`v24-shock2-${replayKey}`}
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-44 h-44 rounded-full border border-[#FFF6DA]/70 vip23-shockwave z-10"
            style={{ animationDelay: '0.18s' }}
          />
        )}
        {mode === 'seal' && (
          <>
            <span
              key={`v24-seal-outer-${replayKey}`}
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-1/2 w-56 h-56 rounded-2xl border border-[#FFF6DA]/70 vip24-seal-ring z-10"
              style={{ boxShadow: '0 0 32px rgba(243,210,122,0.42)' }}
            />
            <span
              key={`v24-seal-inner-${replayKey}`}
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-1/2 w-40 h-40 rounded-full border-2 border-[#D4A24C]/75 border-dashed vip24-seal-ring z-10"
              style={{ animationDelay: '0.16s' }}
            />
          </>
        )}

        <div
          key={`v24-curtain-${mode}-${replayKey}`}
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 w-1/2 vip23-parade-sweep z-10"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(212,162,76,0.18) 45%, rgba(255,246,218,0.3) 52%, transparent 100%)',
          }}
        />

        <div className="relative z-40 flex items-center justify-between px-5 pt-4">
          <button
            type="button"
            onClick={() => setReplayKey((k) => k + 1)}
            className="min-h-[40px] px-3.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] text-[#FFF6DA] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#F3D27A]" />
            <span>إعادة العرض</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق عرض التتويج"
            className="min-h-[40px] min-w-[40px] rounded-xl bg-white/[0.08] hover:bg-white/[0.15] text-[#FFF6DA] flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div
          key={`v24-stage-${mode}-${replayKey}`}
          className={`relative z-20 px-6 pb-6 pt-5 sm:px-10 sm:pb-8 text-center space-y-5 ${
            mode === 'meteor' ? 'vip23-banner-meteor' : 'vip23-parade-enter'
          }`}
        >
          <SovereignHaloCluster size="ceremony" animateEntry={mode !== 'doors'} />

          <div className="flex flex-col items-center gap-3">
            <GoldAvatar
              url={profile.avatarUrl}
              name={profile.displayName}
              size="lg"
              frameId={profile.activeFrameId}
              vipLevel={24}
              isSpeaking
              speakingIntensity={92}
            />
            <div className="space-y-1.5">
              <p className="text-xs font-bold text-[#F3D27A]">موكب تتويج العرش الأسمى</p>
              <VipUsername
                name={profile.displayName}
                vipLevel={24}
                className="font-black text-xl sm:text-2xl"
              />
              <p className="text-xs text-[#D6C296] max-w-md mx-auto leading-relaxed">
                {activeMode.caption}
              </p>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
            {ENTRANCE_MODES.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => triggerMode(item.id)}
                className={`min-h-[38px] px-3.5 rounded-xl text-xs font-extrabold whitespace-nowrap transition-all cursor-pointer ${
                  mode === item.id
                    ? 'bg-gradient-to-l from-[#F3D27A] to-[#D4A24C] text-[#110C04] shadow-[0_0_18px_rgba(243,210,122,0.36)]'
                    : 'bg-white/[0.06] text-[#D6C296] hover:bg-white/[0.12] hover:text-[#FFF6DA]'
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

export const Vip24ImperialShowcase: React.FC<{
  profile: UserProfile;
  userLevel: number;
  userPoints: number;
  onOpenCeremony: () => void;
}> = ({ profile, userLevel, userPoints, onOpenCeremony }) => {
  const [waveActive, setWaveActive] = useState(true);
  const [waveIntensity, setWaveIntensity] = useState(85);
  const [paradeKey, setParadeKey] = useState(1);
  const [paradeMode, setParadeMode] = useState<EntranceMode>('doors');
  const [decreeIdx, setDecreeIdx] = useState(0);

  const tier = VIP_LEVELS.find((v) => v.level === 24) || VIP_LEVELS[VIP_LEVELS.length - 1];
  const waveMeta = vipWaveMeta(24);
  const bubbleStyle = vipChatBubbleStyle(24);
  const bubbleTextStyle = vipChatTextStyle(24);
  const unlocked = userLevel >= 24;
  const pointsShort = Math.max(0, tier.totalPoints - userPoints);
  const activeDecree = SOVEREIGN_DECREES[decreeIdx];

  const selectParadeMode = (nextMode: EntranceMode) => {
    setParadeMode(nextMode);
    setParadeKey((k) => k + 1);
  };

  return (
    <div className="relative rounded-3xl p-[1px] overflow-hidden shadow-[0_26px_72px_rgba(0,0,0,0.95)]">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-[-120%] vip23-border-gleam opacity-90"
        style={{
          background:
            'conic-gradient(from 0deg, rgba(158,116,40,0.14) 0deg, rgba(255,246,218,0.85) 58deg, rgba(212,162,76,0.58) 108deg, rgba(92,65,21,0.1) 190deg, rgba(243,210,122,0.52) 275deg, rgba(158,116,40,0.14) 360deg)',
        }}
      />

      <div className="relative rounded-[23px] bg-[#060503] overflow-hidden divide-y divide-[#F3D27A]/12">
        {/* 1. Sovereign Hero Chamber */}
        <section className="relative px-5 py-7 sm:px-7 sm:py-8 overflow-hidden text-center space-y-5">
          <AmbientSovereignLayer intensive />

          <div className="relative z-10 flex items-center justify-between gap-3 text-right">
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-[#F3D27A]">القمّة المطلقة · العرش الأسمى</p>
              <h4 className="font-display text-lg sm:text-xl font-black text-[#FFF6DA] mt-0.5 truncate">
                VIP 24 · ذهب شامبين إمبراطوري
              </h4>
            </div>
            <button
              type="button"
              onClick={onOpenCeremony}
              className="min-h-[40px] px-3.5 rounded-xl bg-[#F3D27A]/15 hover:bg-[#F3D27A]/25 border border-[#F3D27A]/40 text-[#FFF6DA] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors shrink-0 whitespace-nowrap"
            >
              <Maximize2 className="w-3.5 h-3.5 text-[#F3D27A]" />
              <span>عرض التتويج</span>
            </button>
          </div>

          <div className="relative z-10">
            <SovereignHaloCluster size="hero" />
          </div>

          <div className="relative z-10 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs text-[#D6C296]">
            <span className="tabular-nums">المطلوب: {formatNum(tier.totalPoints)} نقطة</span>
            <span aria-hidden="true" className="text-[#9E7428]">
              ·
            </span>
            <span className="tabular-nums">الصلاحية: {tier.days} يوماً</span>
            <span aria-hidden="true" className="text-[#9E7428]">
              ·
            </span>
            <span className={unlocked ? 'text-[#5EEAD4] font-bold' : 'text-[#F3D27A] font-bold'}>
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

        {/* 2. Interactive Entrance Simulator (4 modes) */}
        <section className="px-5 py-5 sm:px-7 space-y-3.5 bg-[#090704]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <h5 className="text-sm font-black text-[#FFF6DA]">حركات الدخول الملكية الأسطورية</h5>
              <p className="text-xs text-[#B5A178] mt-0.5">
                اختر نوع الموكب وشاهد لحظة دخول صاحب العرش الأسمى
              </p>
            </div>
            <button
              type="button"
              onClick={() => setParadeKey((k) => k + 1)}
              className="min-h-[40px] px-3.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] text-[#FFF6DA] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors shrink-0 whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5 text-[#F3D27A]" />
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
                    ? 'bg-gradient-to-l from-[#F3D27A] to-[#D4A24C] text-[#110C04]'
                    : 'bg-white/[0.05] text-[#D6C296] hover:bg-white/[0.1] hover:text-[#FFF6DA]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="relative rounded-2xl overflow-hidden bg-gradient-to-l from-[#0B0804] via-[#1C1509] to-[#060503] border border-[#F3D27A]/40 px-4 py-4">
            {paradeMode === 'doors' && <SplitGoldDoors triggerKey={`v24-parade-doors-${paradeKey}`} />}

            <span
              key={`v24-parade-shock-${paradeMode}-${paradeKey}`}
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-28 h-28 rounded-full border border-[#F3D27A]/60 vip23-shockwave"
            />
            {paradeMode === 'seal' && (
              <span
                key={`v24-parade-seal-${paradeKey}`}
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-1/2 w-32 h-32 rounded-2xl border border-[#FFF6DA]/70 vip24-seal-ring"
              />
            )}

            <div
              key={`v24-sweep-${paradeMode}-${paradeKey}`}
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 w-2/5 vip23-parade-sweep"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(212,162,76,0.2) 48%, rgba(255,246,218,0.28) 54%, transparent 100%)',
              }}
            />

            <div
              key={`v24-banner-${paradeMode}-${paradeKey}`}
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
                  vipLevel={24}
                  isSpeaking
                  speakingIntensity={78}
                />
                <div className="min-w-0">
                  <VipUsername
                    name={profile.displayName}
                    vipLevel={24}
                    className="font-black text-sm truncate"
                  />
                  <p className="text-[11px] text-[#D6C296] mt-0.5 truncate">
                    دخل الغرفة بموكب العرش الأسمى VIP 24
                  </p>
                </div>
              </div>
              <div className="shrink-0">
                <VipBadge level={24} size="sm" />
              </div>
            </div>
          </div>
        </section>

        {/* 3. Voice Aura (7-ring) + Sovereign Decree Chat Bubble */}
        <section className="px-5 py-5 sm:px-7 grid grid-cols-1 md:grid-cols-2 gap-6 bg-[#060503]">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h5 className="text-sm font-black text-[#FFF6DA]">{waveMeta.title}</h5>
                <p className="text-xs text-[#B5A178] mt-0.5">7 حلقات ذهبية متناغمة أثناء التحدث</p>
              </div>
              <button
                type="button"
                onClick={() => setWaveActive((v) => !v)}
                className="min-h-[40px] px-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-[#FFF6DA] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
              >
                {waveActive ? (
                  <>
                    <VolumeX className="w-3.5 h-3.5 text-[#B5A178]" />
                    <span>إيقاف</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5 text-[#F3D27A]" />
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
                    className="pointer-events-none absolute w-40 h-40 rounded-full border border-[#F3D27A]/35 border-dashed vip23-orbit-cw"
                  />
                )}
                <GoldAvatar
                  url={profile.avatarUrl}
                  name={profile.displayName}
                  size="lg"
                  frameId={profile.activeFrameId}
                  vipLevel={24}
                  isSpeaking={waveActive}
                  speakingIntensity={waveIntensity}
                />
              </div>

              <label className="w-full max-w-xs space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-[#B5A178]">
                  <span>شدة التموج الصوتي</span>
                  <span className="tabular-nums text-[#F3D27A] font-bold">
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
                  className="w-full accent-[#F3D27A] cursor-pointer disabled:opacity-40"
                />
              </label>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <h5 className="text-sm font-black text-[#FFF6DA]">فقاعة السيادة المطلقة</h5>
              <p className="text-xs text-[#B5A178] mt-0.5">تجربة رسائلك داخل الغرف الصوتية</p>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {SOVEREIGN_DECREES.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setDecreeIdx(idx)}
                  className={`min-h-[36px] px-3 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    idx === decreeIdx
                      ? 'bg-gradient-to-l from-[#F3D27A] to-[#D4A24C] text-[#110C04]'
                      : 'bg-white/[0.05] text-[#D6C296] hover:bg-white/[0.1] hover:text-[#FFF6DA]'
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
                  background: 'linear-gradient(126deg, rgba(8,6,4,0.99), rgba(28,21,10,0.96))',
                  border: '1px solid rgba(243,210,122,0.56)',
                }
              }
            >
              <div className="flex items-center gap-2 flex-wrap">
                <VipBadge level={24} size="xs" />
                <VipUsername name={profile.displayName} vipLevel={24} className="font-extrabold text-xs" />
              </div>
              <p
                className="text-xs leading-relaxed font-semibold"
                style={bubbleTextStyle || { color: '#FFF6DA' }}
              >
                {activeDecree.text}
              </p>
            </div>

            <div className="pt-2 border-t border-[#F3D27A]/12 flex items-center justify-between gap-2">
              <span className="text-[11px] text-[#B5A178]">أحجام الشارة في التطبيق</span>
              <div className="flex items-center gap-2.5">
                <VipBadge level={24} size="xs" staticMode />
                <VipBadge level={24} size="sm" staticMode />
                <VipBadge level={24} size="md" />
              </div>
            </div>
          </div>
        </section>

        {/* 4. Sovereign Identity Strip */}
        <section className="px-5 py-4 sm:px-7 bg-[#080604] flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <GoldAvatar
              url={profile.avatarUrl}
              name={profile.displayName}
              size="md"
              frameId={profile.activeFrameId}
              vipLevel={24}
              isSpeaking
              speakingIntensity={82}
            />
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <VipUsername name={profile.displayName} vipLevel={24} className="font-black text-sm" />
                <VipBadge level={24} size="xs" />
              </div>
              <p className="text-[11px] text-[#D6C296] truncate">
                هوية العرش الأسمى بالذهب الشامبين كما تظهر في الغرف والملف الشخصي
              </p>
            </div>
          </div>
          <span className="text-[11px] font-bold text-[#F3D27A] tabular-nums shrink-0">
            7 حلقات صوتية · 4 مواكب دخول
          </span>
        </section>

        {/* 5. Exclusive Privileges */}
        <section className="px-5 py-5 sm:px-7 bg-[#090704] space-y-3">
          <div className="space-y-0.5">
            <h5 className="text-sm font-black text-[#FFF6DA]">امتيازات VIP 24 الحصرية</h5>
            <p className="text-xs text-[#B5A178]">
              أرقى حزمة سيادية على الإطلاق — أوبسيديان فاحم مطعّم بذهب الشامبين العتيق
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 divide-y sm:divide-y-0 divide-[#F3D27A]/10">
            {SOVEREIGN_PRIVILEGES.map((priv, idx) => {
              const Icon = priv.icon;
              return (
                <div
                  key={priv.title}
                  className={`py-3.5 flex items-start gap-3 ${
                    idx >= 2 ? 'sm:border-t sm:border-[#F3D27A]/10' : ''
                  }`}
                >
                  <span className="w-9 h-9 rounded-xl bg-[#F3D27A]/12 flex items-center justify-center shrink-0 mt-0.5">
                    <Icon className="w-4 h-4 text-[#F3D27A]" />
                  </span>
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-xs font-extrabold text-[#FFF6DA]">{priv.title}</p>
                    <p className="text-[11px] text-[#B5A178] leading-relaxed">{priv.detail}</p>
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
