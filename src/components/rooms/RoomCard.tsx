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
      textClass: 'text-[#E8D5A8]',
      kind: 'challenge',
    };
  }
  if (isHot) {
    return {
      label: 'الأكثر تفاعلاً',
      textClass: 'text-[#FDA4AF]',
      kind: 'hot',
    };
  }
  if (cat.includes('موسيقى') || cat.includes('طرب') || cat.includes('شعر')) {
    return {
      label: isOccupied ? 'طرب مباشر' : 'طرب وشعر',
      textClass: 'text-[#D4D6E4]',
      kind: 'music',
    };
  }
  if (room.isFeatured || cat.includes('فعال')) {
    return {
      label: isOccupied ? 'فعالية مميزة' : 'فعالية',
      textClass: 'text-[#E8D5A8]',
      kind: 'featured',
    };
  }
  if (isOccupied) {
    return {
      label: 'بث مباشر',
      textClass: 'text-[#E8E8F0]',
      kind: 'live',
    };
  }
  const normalizedCat = cat === 'مجلس عام' ? 'Room عام' : cat === 'مجلس' ? 'Room' : cat;
  return {
    label: normalizedCat || 'Room',
    textClass: 'text-[#7E8294]',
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
      className={`group relative overflow-hidden w-full rounded-[20px] p-3.5 min-h-[86px] flex items-center justify-between gap-3.5 text-right focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/45 hover:-translate-y-[1px] active:scale-[0.988] active:translate-y-0 transition-all duration-150 cursor-pointer disabled:opacity-60 ${
        isCurrent
          ? 'bg-[#171820] border border-white/[0.28] shadow-[0_12px_28px_rgba(0,0,0,0.52),inset_0_1px_0_rgba(255,255,255,0.16)]'
          : room.isFeatured
            ? 'bg-[#121319] hover:bg-[#161720] border border-[#E8D5A8]/[0.2] hover:border-[#E8D5A8]/[0.36] shadow-[0_8px_22px_rgba(0,0,0,0.42)]'
            : isHot
              ? 'bg-[#131218] hover:bg-[#18151E] border border-[#FB7185]/[0.22] hover:border-[#FB7185]/[0.4] shadow-[0_8px_22px_rgba(0,0,0,0.44)]'
              : 'bg-[#101117] hover:bg-[#15161E] border border-white/[0.07] hover:border-white/[0.16] shadow-[0_8px_20px_rgba(0,0,0,0.36)]'
      }`}
    >
      {/* Subtle Top Specular Hairline */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-0 inset-x-5 h-px ${
          isCurrent
            ? 'bg-gradient-to-r from-transparent via-white/45 to-transparent'
            : room.isFeatured
              ? 'bg-gradient-to-r from-transparent via-[#E8D5A8]/40 to-transparent'
              : 'bg-gradient-to-r from-transparent via-white/[0.12] to-transparent'
        }`}
      />

      {/* Soft Cover Wash Faded Into Obsidian */}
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
            className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-[0.16] group-hover:opacity-[0.22] group-hover:scale-[1.03] transition-all duration-500"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-l from-[#101117] via-[#101117]/92 to-[#101117]/65"
          />
        </>
      )}

      {/* Room Thumbnail & Metadata */}
      <div className="relative z-10 flex items-center gap-3 min-w-0 flex-1">
        <div
          className={`relative w-[56px] h-[56px] sm:w-[60px] sm:h-[60px] rounded-[16px] overflow-hidden bg-gradient-to-b from-[#1E202B] to-[#0D0E14] border shrink-0 flex items-center justify-center ${
            isCurrent
              ? 'border-white/40'
              : room.isFeatured
                ? 'border-[#E8D5A8]/35'
                : isHot
                  ? 'border-[#FB7185]/35'
                  : 'border-white/[0.1]'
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
            <AudioLines className="w-5 h-5 text-[#D8DAE6]" />
          )}

          {/* Crisp Level Stamp */}
          <span className="absolute bottom-1 right-1 px-1.5 py-[1px] rounded-md bg-[#09090D]/85 border border-white/[0.14] text-[8.5px] font-black text-[#E8D5A8] leading-tight tabular-nums">
            Lv.{levelNum}
          </span>

          {/* Private Lock Indicator */}
          {room.isPrivate && (
            <span
              title="غرفة خاصة"
              aria-label="غرفة خاصة"
              className="absolute top-1 left-1 w-4 h-4 rounded-md bg-[#09090D]/85 border border-[#E8D5A8]/35 text-[#E8D5A8] flex items-center justify-center"
            >
              <Lock className="w-2.5 h-2.5" />
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          {/* Clean Unboxed Kicker Line */}
          <div className="flex items-center gap-1.5 min-w-0 text-[10.5px] font-bold leading-none">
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
                <span aria-hidden="true" className="text-white/25">·</span>
                <span className="text-white font-extrabold shrink-0 whitespace-nowrap">
                  متواجد الآن
                </span>
              </>
            )}
          </div>

          {/* Room Title */}
          <h3 className="font-display font-black text-[14.5px] sm:text-[15px] text-white truncate leading-snug">
            {formatRoomDisplayTitle(room.title)}
          </h3>

          {/* Subtle Unboxed Announcement & Short ID */}
          <div className="flex items-center gap-1.5 text-[11px] text-[#8E93A6] truncate tabular-nums">
            <span className="truncate font-medium">
              {room.announcement?.trim() ? room.announcement : `بإدارة ${room.ownerName}`}
            </span>
            <span className="text-white/20 shrink-0" aria-hidden="true">·</span>
            <span className="text-[10.5px] font-semibold text-[#6F7488] shrink-0">
              ID {formatShortRoomId(room.id)}
            </span>
          </div>
        </div>
      </div>

      {/* Right-Side Audio Activity & Member Count */}
      <div className="relative z-10 flex items-center shrink-0">
        {isOccupied ? (
          <div
            className={`inline-flex items-center gap-1.5 px-2.5 h-7 rounded-xl border ${
              isHot
                ? 'bg-[#FB7185]/[0.1] border-[#FB7185]/[0.24]'
                : 'bg-white/[0.06] border-white/[0.11]'
            }`}
          >
            <span className="inline-flex items-end gap-[2px] h-2.5" aria-hidden="true">
              <span
                className={`w-[2px] h-full rounded-full origin-bottom ${
                  isHot ? 'bg-[#FB7185]' : 'bg-[#F4F4F7]'
                }`}
                style={{ animation: 'vipAudioBar 0.78s ease-in-out infinite' }}
              />
              <span
                className={`w-[2px] h-full rounded-full origin-bottom ${
                  isHot ? 'bg-[#FB7185]' : 'bg-[#E8D5A8]'
                }`}
                style={{ animation: 'vipAudioBar 0.96s ease-in-out 0.18s infinite' }}
              />
              <span
                className={`w-[2px] h-full rounded-full origin-bottom ${
                  isHot ? 'bg-[#FB7185]' : 'bg-[#F4F4F7]'
                }`}
                style={{ animation: 'vipAudioBar 0.68s ease-in-out 0.34s infinite' }}
              />
            </span>
            <span
              className={`text-[11px] font-black tabular-nums ${
                isHot ? 'text-[#FDA4AF]' : 'text-[#F4F4F7]'
              }`}
            >
              {formatNum(memberCount)}
            </span>
          </div>
        ) : (
          <div className="inline-flex items-center gap-1 text-[#707589] px-2 h-7">
            <Users className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="text-[11px] font-bold tabular-nums">{formatNum(memberCount)}</span>
          </div>
        )}
      </div>
    </button>
  );
});
