import React from 'react';
import { AudioLines, Crown, Flame, Gamepad2, Lock, Music2, Radio, Users } from 'lucide-react';
import { VoiceRoom, formatNum, formatRoomDisplayTitle, formatShortRoomId } from '../../types/app';

function getRoomActivityMeta(room: VoiceRoom, isOccupied: boolean, isHot: boolean): {
  label: string;
  textClass: string;
  kind: 'hot' | 'challenge' | 'music' | 'featured' | 'live' | 'idle';
} {
  const cat = room.category || '';
  if (cat.includes('ألعاب') || cat.includes('تحدي')) {
    return {
      label: isOccupied ? 'تحدي PK' : 'تحدي',
      textClass: 'text-[#92580A] dark:text-[#FDE68A]',
      kind: 'challenge',
    };
  }
  if (isHot) {
    return {
      label: 'ساخن الآن',
      textClass: 'text-[#BE123C] dark:text-[#FDA4AF]',
      kind: 'hot',
    };
  }
  if (cat.includes('موسيقى') || cat.includes('طرب') || cat.includes('شعر')) {
    return {
      label: isOccupied ? 'طرب مباشر' : 'طرب وشعر',
      textClass: 'text-[#6D28D9] dark:text-[#DDD6FE]',
      kind: 'music',
    };
  }
  if (room.isFeatured || cat.includes('فعال')) {
    return {
      label: isOccupied ? 'فعالية مميزة' : 'فعالية',
      textClass: 'text-[#92580A] dark:text-[#FDE68A]',
      kind: 'featured',
    };
  }
  if (isOccupied) {
    return {
      label: 'مباشر',
      textClass: 'text-[#0F766E] dark:text-[#5EEAD4]',
      kind: 'live',
    };
  }
  const normalizedCat = cat === 'مجلس عام' ? 'Room عام' : cat === 'مجلس' ? 'Room' : cat;
  return {
    label: normalizedCat || 'Room',
    textClass: 'text-[#5C6070] dark:text-[#8E96AB]',
    kind: 'idle',
  };
}

export const RoomCard: React.FC<{
  room: VoiceRoom;
  levelNum: number;
  isCurrent?: boolean;
  disabled?: boolean;
  onClick: () => void;
}> = React.memo(({ room, levelNum, isCurrent = false, disabled = false, onClick }) => {
  const [logoFailed, setLogoFailed] = React.useState(false);
  const [coverFailed, setCoverFailed] = React.useState(false);

  const logoSrc = room.logoUrl || room.coverUrl || '';

  React.useEffect(() => {
    setLogoFailed(false);
  }, [logoSrc]);

  React.useEffect(() => {
    setCoverFailed(false);
  }, [room.coverUrl]);

  const memberCount = room.memberCount || 0;
  const isOccupied = memberCount > 0;
  const isHot = memberCount >= 8;
  const activity = getRoomActivityMeta(room, isOccupied, isHot);

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`group relative overflow-hidden w-full rounded-[20px] p-3 min-h-[82px] flex items-center justify-between gap-3 text-right focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488]/60 dark:focus-visible:ring-[#2DD4BF]/70 hover:-translate-y-[1px] active:scale-[0.988] active:translate-y-0 transition-all duration-150 cursor-pointer disabled:opacity-60 ${
        isCurrent
          ? 'bg-gradient-to-l from-[#E6F7F4] via-white to-white border border-[#0D9488]/50 shadow-[0_6px_18px_rgba(13,148,136,0.12)] dark:from-[#0C2024] dark:via-[#0E111B] dark:to-[#0A0B12] dark:border-[#2DD4BF]/55 dark:shadow-[0_10px_28px_rgba(0,0,0,0.55),0_0_20px_rgba(45,212,191,0.12)]'
          : isHot
            ? 'bg-gradient-to-l from-[#FFF1F3] via-white to-white border border-[#E11D48]/22 hover:border-[#E11D48]/42 shadow-[0_4px_14px_rgba(225,29,72,0.05)] dark:from-[#1E1019] dark:via-[#0F0F19] dark:to-[#0A0A11] dark:border-[#FB7185]/28 dark:hover:border-[#FB7185]/50 dark:shadow-[0_8px_24px_rgba(0,0,0,0.5)]'
            : room.isFeatured
              ? 'bg-gradient-to-l from-[#FFF8EA] via-white to-white border border-[#B47709]/22 hover:border-[#B47709]/42 shadow-[0_3px_12px_rgba(180,119,9,0.05)] dark:from-[#1A150E] dark:via-[#0F0F19] dark:to-[#0A0A11] dark:border-[#F5B82E]/26 dark:hover:border-[#F5B82E]/48 dark:shadow-[0_8px_24px_rgba(0,0,0,0.48)]'
              : 'bg-white border border-black/[0.07] hover:border-black/[0.16] shadow-[0_2px_8px_rgba(15,23,42,0.03)] hover:shadow-[0_6px_16px_rgba(15,23,42,0.06)] dark:bg-[#0D0E17] dark:border-white/[0.07] dark:hover:border-[#2DD4BF]/35 dark:shadow-[0_8px_22px_rgba(0,0,0,0.42)]'
      }`}
    >
      {/* Subtle room cover wash */}
      {room.coverUrl && !coverFailed && (
        <>
          <img
            src={room.coverUrl}
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setCoverFailed(true)}
            className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-[0.14] dark:opacity-[0.22] group-hover:scale-[1.03] transition-transform duration-500"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-l from-white via-white/92 to-white/75 dark:from-[#101018] dark:via-[#13131C]/90 dark:to-[#13131C]/62"
          />
        </>
      )}

      {/* Room Thumbnail & Main Info */}
      <div className="relative z-10 flex items-center gap-2.5 min-w-0 flex-1">
        <div
          className={`relative w-[52px] h-[52px] sm:w-[56px] sm:h-[56px] rounded-[14px] overflow-hidden bg-gradient-to-bl from-[#0D9488]/18 via-[#ECE9E1] to-[#E2DFD6] dark:from-[#2DD4BF]/20 dark:via-[#1C1C2A] dark:to-[#0E0E15] border shrink-0 flex items-center justify-center shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] ${
            isCurrent
              ? 'border-[#0D9488]/55 dark:border-[#2DD4BF]/65'
              : isHot
                ? 'border-[#E11D48]/35 dark:border-[#FB7185]/50'
                : room.isFeatured
                  ? 'border-[#B47709]/35 dark:border-[#F5B82E]/45'
                  : 'border-black/[0.08] dark:border-white/[0.1]'
          }`}
        >
          {logoSrc && !logoFailed ? (
            <img
              src={logoSrc}
              alt={room.title}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setLogoFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <AudioLines className="w-5 h-5 text-[#0D9488] dark:text-[#2DD4BF]" />
          )}

          {/* Room Level Corner Badge */}
          <span className="absolute bottom-0.5 right-0.5 px-1 py-[0.5px] rounded bg-black/72 backdrop-blur-sm border border-white/15 text-[8.5px] font-black text-[#FDE68A] leading-tight tabular-nums">
            Lv.{levelNum}
          </span>

          {/* Private Room Lock Corner Badge */}
          {room.isPrivate && (
            <span
              title="غرفة خاصة"
              aria-label="غرفة خاصة"
              className="absolute top-0.5 left-0.5 w-4 h-4 rounded-md bg-black/72 backdrop-blur-sm border border-[#F5B82E]/35 text-[#F5B82E] flex items-center justify-center"
            >
              <Lock className="w-2.5 h-2.5" />
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-0.5">
          {/* Quiet Unboxed Kicker Row */}
          <div className="flex items-center gap-1.5 min-w-0 text-[10.5px] font-bold leading-tight">
            <span className={`inline-flex items-center gap-1 shrink-0 ${activity.textClass}`}>
              {activity.kind === 'hot' ? (
                <Flame className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
              ) : activity.kind === 'challenge' ? (
                <Gamepad2 className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
              ) : activity.kind === 'music' ? (
                <Music2 className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
              ) : activity.kind === 'featured' ? (
                <Crown className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
              ) : activity.kind === 'live' ? (
                <Radio className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
              ) : null}
              <span>{activity.label}</span>
            </span>

            {isCurrent && (
              <>
                <span aria-hidden="true" className="text-black/20 dark:text-white/20">·</span>
                <span className="inline-flex items-center gap-1 text-[#0F766E] dark:text-[#5EEAD4] font-extrabold shrink-0 whitespace-nowrap">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] dark:bg-[#2DD4BF] animate-pulse" />
                  متصل الآن
                </span>
              </>
            )}
          </div>

          {/* Room Title */}
          <h3 className="font-display font-black text-[14px] sm:text-[14.5px] text-[#15161D] dark:text-white truncate leading-snug">
            {formatRoomDisplayTitle(room.title)}
          </h3>

          {/* Concise Host / Announcement & ID Row */}
          <div className="flex items-center gap-1.5 text-[11px] text-[#5C6070] dark:text-[#969CB2] truncate tabular-nums">
            <span className="truncate font-medium">
              {room.announcement?.trim() ? room.announcement : `بإدارة ${room.ownerName}`}
            </span>
            <span className="text-black/15 dark:text-white/20 shrink-0" aria-hidden="true">·</span>
            <span className="text-[10.5px] font-semibold text-[#6E7282] dark:text-[#7D849A] shrink-0">
              ID {formatShortRoomId(room.id)}
            </span>
          </div>
        </div>
      </div>

      {/* Live Audio Waves & Member Count */}
      <div className="relative z-10 flex items-center shrink-0">
        {isOccupied ? (
          <div
            className={`inline-flex items-center gap-1.5 px-2.5 h-7 rounded-xl border ${
              isHot
                ? 'bg-[#FB7185]/10 border-[#E11D48]/22 dark:bg-[#FB7185]/12 dark:border-[#FB7185]/28'
                : 'bg-[#0D9488]/8 border-[#0D9488]/20 dark:bg-[#2DD4BF]/10 dark:border-[#2DD4BF]/25'
            }`}
          >
            <span className="inline-flex items-end gap-[2px] h-2.5" aria-hidden="true">
              <span
                className={`w-[2px] h-full rounded-full origin-bottom ${
                  isHot ? 'bg-[#E11D48] dark:bg-[#FB7185]' : 'bg-[#0D9488] dark:bg-[#2DD4BF]'
                }`}
                style={{ animation: 'vipAudioBar 0.75s ease-in-out infinite' }}
              />
              <span
                className={`w-[2px] h-full rounded-full origin-bottom ${
                  isHot ? 'bg-[#E11D48] dark:bg-[#FB7185]' : 'bg-[#0D9488] dark:bg-[#2DD4BF]'
                }`}
                style={{ animation: 'vipAudioBar 0.95s ease-in-out 0.18s infinite' }}
              />
              <span
                className={`w-[2px] h-full rounded-full origin-bottom ${
                  isHot ? 'bg-[#E11D48] dark:bg-[#FB7185]' : 'bg-[#0D9488] dark:bg-[#2DD4BF]'
                }`}
                style={{ animation: 'vipAudioBar 0.65s ease-in-out 0.34s infinite' }}
              />
            </span>
            <span
              className={`text-[11px] font-black tabular-nums ${
                isHot ? 'text-[#BE123C] dark:text-[#FDA4AF]' : 'text-[#0F766E] dark:text-[#5EEAD4]'
              }`}
            >
              {formatNum(memberCount)}
            </span>
          </div>
        ) : (
          <div className="inline-flex items-center gap-1 text-[#6B7080] dark:text-[#7A8298] px-2 h-7">
            <Users className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="text-[11px] font-bold tabular-nums">{formatNum(memberCount)}</span>
          </div>
        )}
      </div>
    </button>
  );
});

