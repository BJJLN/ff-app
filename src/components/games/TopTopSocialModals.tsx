import React, { useEffect, useMemo, useState } from 'react';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import {
  Check,
  ChevronRight,
  Coins,
  Crown,
  Edit3,
  Gift,
  Headphones,
  Plus,
  Search,
  Shield,
  Sparkles,
  Trash2,
  Trophy,
  UserMinus,
  UserPlus,
  Users,
} from 'lucide-react';
import { OperationType, db, handleFirestoreError } from '../../firebase';
import {
  STARTER_ROOM_IDS,
  claimDailyCheckIn,
  createClub,
  deleteClub,
  joinClub,
  kickClubMember,
  leaveClub,
  updateClub,
} from '../../services/firestoreService';
import {
  Club,
  ClubMember,
  DAILY_CHECKIN_REWARDS,
  DailyCheckIn,
  UserProfile,
  VoiceRoom,
  clubLevelFor,
  effectiveWeeklyScore,
  formatNum,
  formatPublicId,
  setSavedClubId,
  vipLevelFor,
  warWeekCountdownLabel,
} from '../../types/app';
import {
  BottomSheetModal,
  ConfirmDialogModal,
  EmptyState,
  GoldAvatar,
  GoldButton,
  SecondaryButton,
  SegmentedTabs,
  SkeletonList,
  VipBadge,
  VipUsername,
  useToast,
} from '../ui/LuxUI';

/* =========================================================
   1. Daily Check-In Rewards Modal (المكافآت اليومية 7 أيام)
========================================================= */
export const DailyCheckInModal: React.FC<{
  open: boolean;
  onClose: () => void;
  profile: UserProfile;
}> = ({ open, onClose, profile }) => {
  const [checkIn, setCheckIn] = useState<DailyCheckIn | null>(null);
  const [claiming, setClaiming] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    if (!open) return;
    const unsub = onSnapshot(
      doc(db, 'dailyCheckIns', profile.id),
      (snap) => {
        if (snap.exists()) {
          setCheckIn(snap.data() as DailyCheckIn);
        } else {
          setCheckIn(null);
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, `dailyCheckIns/${profile.id}`)
    );
    return unsub;
  }, [open, profile.id]);

  const today = new Date().toISOString().slice(0, 10);
  const claimedToday = checkIn?.lastClaimDate === today;
  const currentStreak = checkIn?.streak ?? 0;

  const handleClaim = async () => {
    setClaiming(true);
    try {
      const res = await claimDailyCheckIn(profile.id);
      if (res.claimed) {
        showToast(`حصلت على ${formatNum(res.coins)} عملة لمكافأة اليوم ${res.streak}!`, 'success');
      } else {
        showToast('تم استلام مكافأة اليوم مسبقاً، عد غداً!', 'gold');
      }
    } catch {
      showToast('تعذر استلام المكافأة اليومية.', 'error');
    } finally {
      setClaiming(false);
    }
  };

  return (
    <BottomSheetModal
      open={open}
      onClose={onClose}
      title="المكافآت اليومية"
      footer={
        <SecondaryButton variant="neutral" className="w-full" onClick={onClose}>
          إغلاق
        </SecondaryButton>
      }
    >
      <div className="space-y-4">
        {/* Hero Streak Summary Banner */}
        <div className="relative overflow-hidden bg-gradient-to-l from-[#2B200F] via-[#171523] to-[#13131C] border border-[#F5B82E]/35 rounded-3xl p-4 space-y-3 shadow-[0_10px_28px_rgba(0,0,0,0.3)]">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-12 h-12 rounded-2xl lux-gold-gradient flex items-center justify-center shrink-0 shadow-[0_6px_18px_rgba(245,184,46,0.35)]">
                <Gift className="w-6 h-6 text-black" />
              </div>
              <div className="min-w-0">
                <p className="font-display font-extrabold text-base text-[#FEF08A]">
                  سلسلة الحضور الأسبوعية
                </p>
                <p className="text-xs text-[#C6C4D4] mt-0.5 leading-relaxed">
                  سجّل حضورك يومياً واحصل على جوائز متصاعدة حتى 2,500 عملة في اليوم السابع.
                </p>
              </div>
            </div>
            <div className="text-center shrink-0 bg-black/35 border border-[#F5B82E]/30 rounded-2xl px-3.5 py-2">
              <span className="block text-lg font-black text-[#F5B82E] tabular-nums leading-none">
                {currentStreak}/7
              </span>
              <span className="text-[10px] text-[#B6B4C6] font-bold block mt-1">أيام</span>
            </div>
          </div>

          {/* 7-step visual streak bar */}
          <div className="grid grid-cols-7 gap-1.5" aria-hidden="true">
            {DAILY_CHECKIN_REWARDS.map((_, idx) => {
              const filled = idx + 1 <= currentStreak;
              return (
                <div
                  key={idx}
                  className={`h-1.5 rounded-full transition-colors ${
                    filled
                      ? 'bg-gradient-to-l from-[#F5B82E] to-[#3DD68C]'
                      : 'bg-white/12'
                  }`}
                />
              );
            })}
          </div>
        </div>

        {/* 7-Day Reward Grid */}
        <div className="grid grid-cols-4 gap-2.5">
          {DAILY_CHECKIN_REWARDS.map((reward, idx) => {
            const dayNum = idx + 1;
            const isCompleted = dayNum <= currentStreak;
            const isNext = !claimedToday && dayNum === (currentStreak >= 7 ? 1 : currentStreak + 1);
            const isGrandDay = dayNum === 7;

            return (
              <div
                key={dayNum}
                className={`relative rounded-2xl p-3 border text-center flex flex-col items-center justify-between gap-1.5 transition-all ${
                  isGrandDay ? 'col-span-2' : ''
                } ${
                  isNext
                    ? 'bg-gradient-to-b from-[#F5B82E]/22 to-[#F5B82E]/8 border-[#F5B82E] shadow-[0_0_22px_rgba(245,184,46,0.28)]'
                    : isCompleted
                      ? 'bg-[#10B981]/10 dark:bg-[#3DD68C]/10 border-[#10B981]/35 dark:border-[#3DD68C]/40'
                      : isGrandDay
                        ? 'bg-gradient-to-l from-[#331B29]/95 via-[#25182E]/95 to-[#2D2111]/95 border-[#FB7185]/45'
                        : 'lux-surface'
                }`}
              >
                {isNext && (
                  <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full lux-gold-gradient text-black text-[9px] font-black shadow whitespace-nowrap">
                    اليوم
                  </span>
                )}
                {isGrandDay && !isNext && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FB7185]/20 border border-[#FB7185]/40 text-[#FDA4AF] text-[9px] font-black">
                    <Sparkles className="w-2.5 h-2.5" />
                    الجائزة الكبرى
                  </span>
                )}

                <span
                  className={`text-[11px] font-extrabold ${
                    isGrandDay && !isCompleted && !isNext
                      ? 'text-[#FDE68A]'
                      : 'text-[#5C6070] dark:text-[#9A9CAE]'
                  }`}
                >
                  اليوم {dayNum}
                </span>

                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center ${
                    isCompleted
                      ? 'bg-[#10B981]/20 dark:bg-[#3DD68C]/20'
                      : isGrandDay
                        ? 'lux-gold-gradient shadow-[0_4px_14px_rgba(245,184,46,0.4)]'
                        : isNext
                          ? 'bg-[#F5B82E]/25'
                          : 'bg-black/[0.05] dark:bg-white/[0.06]'
                  }`}
                >
                  {isCompleted ? (
                    <Check className="w-4 h-4 text-[#059669] dark:text-[#3DD68C]" />
                  ) : isGrandDay ? (
                    <Crown className="w-4 h-4 text-black" />
                  ) : (
                    <Coins className="w-4 h-4 text-[#B47709] dark:text-[#F5B82E]" />
                  )}
                </div>

                <span
                  className={`font-black tabular-nums ${
                    isGrandDay ? 'text-sm text-[#FEF08A]' : 'text-xs'
                  } ${
                    isCompleted
                      ? 'text-[#059669] dark:text-[#3DD68C]'
                      : isNext
                        ? 'text-[#B47709] dark:text-[#FEF08A]'
                        : isGrandDay
                          ? 'text-[#FEF08A]'
                          : 'text-[#15161D] dark:text-[#F5DE9A]'
                  }`}
                >
                  +{formatNum(reward)}
                </span>
              </div>
            );
          })}
        </div>

        <GoldButton
          size="lg"
          className="w-full"
          disabled={claiming || claimedToday}
          onClick={() => void handleClaim()}
        >
          {claiming
            ? 'جاري الاستلام...'
            : claimedToday
              ? 'تم استلام مكافأة اليوم ✓'
              : 'استلام مكافأة اليوم الآن'}
        </GoldButton>
      </div>
    </BottomSheetModal>
  );
};

/* =========================================================
   2. TopTop Leaderboard Modal (المتصدرين + حرب القبائل)
========================================================= */
export const LeaderboardModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onSelectUser?: (uid: string) => void;
  onSelectRoom?: (room: VoiceRoom) => void;
}> = ({ open, onClose, onSelectUser, onSelectRoom }) => {
  const [tab, setTab] = useState<'players' | 'rooms' | 'clubs'>('players');
  const [warScope, setWarScope] = useState<'weekly' | 'all'>('weekly');
  const [players, setPlayers] = useState<UserProfile[]>([]);
  const [rooms, setRooms] = useState<VoiceRoom[]>([]);
  const [clubs, setClubs] = useState<Club[]>([]);
  const [loadedTabs, setLoadedTabs] = useState<{
    players: boolean;
    rooms: boolean;
    clubs: boolean;
  }>({ players: false, rooms: false, clubs: false });

  useEffect(() => {
    if (!open) return;

    if (tab === 'players') {
      return onSnapshot(
        query(
          collection(db, 'profiles'),
          where('isBanned', '==', false),
          orderBy('vipPoints', 'desc'),
          limit(20)
        ),
        (snap) => {
          setPlayers(snap.docs.map((d) => d.data() as UserProfile));
          setLoadedTabs((prev) => (prev.players ? prev : { ...prev, players: true }));
        },
        (err) => {
          setLoadedTabs((prev) => (prev.players ? prev : { ...prev, players: true }));
          handleFirestoreError(err, OperationType.LIST, 'profiles');
        }
      );
    }

    if (tab === 'rooms') {
      return onSnapshot(
        query(
          collection(db, 'voiceRooms'),
          where('isActive', '==', true),
          orderBy('memberCount', 'desc'),
          limit(25)
        ),
        (snap) => {
          const list = snap.docs
            .map((d) => ({ ...(d.data() as VoiceRoom), id: d.id }))
            .filter((r) => !STARTER_ROOM_IDS.includes(r.id))
            .slice(0, 20);
          setRooms(list);
          setLoadedTabs((prev) => (prev.rooms ? prev : { ...prev, rooms: true }));
        },
        (err) => {
          setLoadedTabs((prev) => (prev.rooms ? prev : { ...prev, rooms: true }));
          handleFirestoreError(err, OperationType.LIST, 'voiceRooms');
        }
      );
    }

    return onSnapshot(
      query(collection(db, 'clubs'), orderBy('totalScore', 'desc'), limit(40)),
      (snap) => {
        setClubs(snap.docs.map((d) => ({ ...(d.data() as Club), id: d.id })));
        setLoadedTabs((prev) => (prev.clubs ? prev : { ...prev, clubs: true }));
      },
      (err) => {
        setLoadedTabs((prev) => (prev.clubs ? prev : { ...prev, clubs: true }));
        handleFirestoreError(err, OperationType.LIST, 'clubs');
      }
    );
  }, [open, tab]);

  const rankedClubs = useMemo(() => {
    const copy = [...clubs];
    copy.sort((a, b) =>
      warScope === 'weekly'
        ? effectiveWeeklyScore(b) - effectiveWeeklyScore(a) || b.totalScore - a.totalScore
        : b.totalScore - a.totalScore
    );
    return copy.slice(0, 20);
  }, [clubs, warScope]);

  const topThreePlayers = players.slice(0, 3);
  const restPlayers = players.slice(3);

  return (
    <BottomSheetModal
      open={open}
      onClose={onClose}
      title="لوحة المتصدرين"
      footer={
        <SecondaryButton variant="neutral" className="w-full" onClick={onClose}>
          إغلاق
        </SecondaryButton>
      }
    >
      <div className="space-y-4">
        <SegmentedTabs
          fullWidth
          accent="gold"
          value={tab}
          onChange={setTab}
          options={[
            { id: 'players', label: 'نجوم VIP' },
            { id: 'rooms', label: 'أقوى الغرف' },
            { id: 'clubs', label: 'حرب القبائل' },
          ]}
        />

        {tab === 'players' && (
          <div className="space-y-3">
            {!loadedTabs.players ? (
              <SkeletonList count={4} variant="row" />
            ) : players.length === 0 ? (
              <EmptyState
                compact
                icon={<Trophy className="w-6 h-6" />}
                title="لا يوجد متصدرون بعد"
                description="شارك بالهدايا والنشاط داخل الغرف لتتصدر قائمة نجوم VIP."
              />
            ) : (
              <>
                {/* Top-3 VIP Stars Podium */}
                <div className="grid grid-cols-3 gap-2 items-end pt-2">
                  {[topThreePlayers[1], topThreePlayers[0], topThreePlayers[2]].map((p, slot) => {
                    if (!p) return <div key={slot} />;
                    const rank = slot === 1 ? 1 : slot === 0 ? 2 : 3;
                    const lvl = vipLevelFor(p.vipPoints);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          if (onSelectUser) {
                            onClose();
                            onSelectUser(p.id);
                          }
                        }}
                        className={`relative rounded-2xl border p-2.5 text-center flex flex-col items-center gap-1.5 cursor-pointer transition-transform active:scale-[0.97] ${
                          rank === 1
                            ? 'bg-gradient-to-b from-[#3A280E] via-[#1C1928] to-[#13131C] border-[#F5B82E]/60 py-4 shadow-[0_10px_28px_rgba(245,184,46,0.18)]'
                            : rank === 2
                              ? 'lux-surface border-[#C4C9D4]/45 py-3'
                              : 'lux-surface border-[#C97B4B]/45 py-3'
                        }`}
                      >
                        {rank === 1 && (
                          <span className="absolute -top-3 left-1/2 -translate-x-1/2 w-6 h-6 rounded-full lux-gold-gradient flex items-center justify-center shadow-[0_4px_12px_rgba(245,184,46,0.45)]">
                            <Crown className="w-3.5 h-3.5 text-black" />
                          </span>
                        )}
                        <span
                          className={`text-[10px] font-black px-2 py-0.5 rounded-full text-black tabular-nums ${
                            rank === 1
                              ? 'bg-[#F5B82E]'
                              : rank === 2
                                ? 'bg-[#C4C9D4]'
                                : 'bg-[#C97B4B]'
                          }`}
                        >
                          #{rank}
                        </span>
                        <GoldAvatar
                          url={p.avatarUrl}
                          name={p.displayName}
                          size={rank === 1 ? 'md' : 'sm'}
                          frameId={p.activeFrameId}
                          vipLevel={lvl}
                        />
                        <div className="w-full min-w-0 flex flex-col items-center gap-0.5">
                          <VipUsername
                            name={p.displayName}
                            vipLevel={lvl}
                            className={`font-extrabold text-xs max-w-full ${
                              rank === 1 ? 'text-white' : ''
                            }`}
                          />
                          <VipBadge level={lvl} size="xs" />
                        </div>
                        <span className="text-[11px] font-black text-[#B47709] dark:text-[#F5B82E] tabular-nums">
                          {formatNum(p.vipPoints)}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Ranks #4+ */}
                {restPlayers.length > 0 && (
                  <div className="space-y-2">
                    {restPlayers.map((p, idx) => {
                      const rank = idx + 4;
                      const lvl = vipLevelFor(p.vipPoints);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            if (onSelectUser) {
                              onClose();
                              onSelectUser(p.id);
                            }
                          }}
                          className="w-full lux-surface lux-card-interactive hover:border-[#F5B82E]/45 rounded-2xl p-3 min-h-[62px] flex items-center justify-between gap-3 text-right cursor-pointer"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-7 h-7 rounded-xl bg-black/[0.05] dark:bg-white/[0.06] text-[#5C6070] dark:text-[#9A9CAE] flex items-center justify-center text-xs font-black shrink-0 tabular-nums">
                              {rank}
                            </span>
                            <GoldAvatar
                              url={p.avatarUrl}
                              name={p.displayName}
                              size="sm"
                              frameId={p.activeFrameId}
                              vipLevel={lvl}
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <VipUsername
                                  name={p.displayName}
                                  vipLevel={lvl}
                                  className="font-bold text-sm"
                                />
                                <VipBadge level={lvl} size="sm" />
                              </div>
                              <span className="text-[11px] text-[#5C6070] dark:text-[#9A9CAE] tabular-nums">
                                ID: {formatPublicId(p.publicId)}
                              </span>
                            </div>
                          </div>
                          <div className="text-left shrink-0">
                            <span className="text-xs font-black text-[#B47709] dark:text-[#F5B82E] tabular-nums block">
                              {formatNum(p.vipPoints)}
                            </span>
                            <span className="text-[10px] text-[#5C6070] dark:text-[#9A9CAE]">
                              نقطة VIP
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {tab === 'rooms' && (
          <div className="space-y-2">
            {!loadedTabs.rooms ? (
              <SkeletonList count={4} variant="row" />
            ) : rooms.length === 0 ? (
              <EmptyState
                compact
                icon={<Headphones className="w-6 h-6" />}
                title="لا توجد غرف نشطة بعد"
                description="عد بعد قليل أو افتح غرفتك الصوتية لتتصدر القائمة."
              />
            ) : (
              rooms.map((r, idx) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    if (onSelectRoom) {
                      onClose();
                      onSelectRoom(r);
                    }
                  }}
                  className="w-full lux-surface lux-card-interactive hover:border-[#0D9488]/45 dark:hover:border-[#2DD4BF]/45 rounded-2xl p-3 min-h-[62px] flex items-center justify-between gap-3 text-right cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs font-black shrink-0 tabular-nums ${
                        idx === 0
                          ? 'lux-gold-gradient text-black'
                          : idx === 1
                            ? 'bg-[#C4C9D4] text-black'
                            : idx === 2
                              ? 'bg-[#C97B4B] text-black'
                              : 'bg-black/[0.05] dark:bg-white/[0.06] text-[#5C6070] dark:text-[#9A9CAE]'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <div className="w-10 h-10 rounded-xl overflow-hidden bg-gradient-to-bl from-[#F5B82E]/20 to-[#1C1C28] border border-black/[0.08] dark:border-white/[0.08] flex items-center justify-center shrink-0">
                      {r.coverUrl ? (
                        <img
                          src={r.coverUrl}
                          alt={r.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Headphones className="w-4 h-4 text-[#B47709] dark:text-[#F5B82E]" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-extrabold text-sm text-[#15161D] dark:text-white truncate">
                        {r.title}
                      </p>
                      <p className="text-xs text-[#5C6070] dark:text-[#9A9CAE] truncate">
                        المضيف: {r.ownerName}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#0D9488]/12 dark:bg-[#2DD4BF]/15 text-[#0F766E] dark:text-[#2DD4BF] text-xs font-black tabular-nums shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] dark:bg-[#3DD68C] animate-pulse" />
                    {formatNum(r.memberCount)}
                  </span>
                </button>
              ))
            )}
          </div>
        )}

        {tab === 'clubs' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 bg-gradient-to-l from-[#2A1F10] via-[#171523] to-[#13131C] border border-[#F5B82E]/30 rounded-2xl px-3.5 py-2.5">
              <div className="flex items-center gap-2 min-w-0">
                <Trophy className="w-4 h-4 text-[#F5B82E] shrink-0" />
                <span className="text-xs font-black text-[#F5DE9A] truncate">
                  موسم الحرب الأسبوعي · {warWeekCountdownLabel()}
                </span>
              </div>
              <div className="flex items-center gap-1 bg-black/35 rounded-xl p-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setWarScope('weekly')}
                  className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-black cursor-pointer transition-colors ${
                    warScope === 'weekly' ? 'bg-[#F5B82E] text-black' : 'text-[#A2A4B8]'
                  }`}
                >
                  أسبوعي
                </button>
                <button
                  type="button"
                  onClick={() => setWarScope('all')}
                  className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-black cursor-pointer transition-colors ${
                    warScope === 'all' ? 'bg-[#F5B82E] text-black' : 'text-[#A2A4B8]'
                  }`}
                >
                  عام
                </button>
              </div>
            </div>

            {!loadedTabs.clubs ? (
              <SkeletonList count={4} variant="row" />
            ) : rankedClubs.length === 0 ? (
              <EmptyState
                compact
                icon={<Shield className="w-6 h-6" />}
                title="لا توجد قبائل بعد"
                description="أنشئ أول قبيلة وابدأ المنافسة في حرب الأسبوع!"
              />
            ) : (
              <div className="space-y-2">
                {rankedClubs.map((c, idx) => {
                  const lvl = clubLevelFor(c.totalScore);
                  const shownScore = warScope === 'weekly' ? effectiveWeeklyScore(c) : c.totalScore;
                  return (
                    <div
                      key={c.id}
                      className={`rounded-2xl p-3 flex items-center justify-between gap-3 border ${
                        idx === 0
                          ? 'bg-gradient-to-l from-[#F5B82E]/15 via-transparent to-transparent dark:from-[#2E2210] dark:to-[#13131C] border-[#F5B82E]/50'
                          : idx === 1
                            ? 'lux-surface border-[#C4C9D4]/40'
                            : idx === 2
                              ? 'lux-surface border-[#C97B4B]/40'
                              : 'lux-surface'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs font-black shrink-0 tabular-nums ${
                            idx === 0
                              ? 'lux-gold-gradient text-black'
                              : idx === 1
                                ? 'bg-[#C4C9D4] text-black'
                                : idx === 2
                                  ? 'bg-[#C97B4B] text-black'
                                  : 'bg-black/[0.05] dark:bg-white/[0.06] text-[#5C6070] dark:text-[#9A9CAE]'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center text-black font-black text-xs shrink-0 shadow-sm"
                          style={{ backgroundColor: c.accentHex || '#F5B82E' }}
                        >
                          {c.tag}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="font-extrabold text-sm text-[#15161D] dark:text-white truncate">
                              {c.name}
                            </p>
                            <span
                              className="px-1.5 py-0.5 rounded-md text-[10px] font-black text-black shrink-0"
                              style={{ backgroundColor: lvl.colorHex }}
                            >
                              Lv.{lvl.level}
                            </span>
                          </div>
                          <p className="text-xs text-[#5C6070] dark:text-[#9A9CAE] truncate">
                            {formatNum(c.memberCount)} عضو • {c.ownerName}
                          </p>
                        </div>
                      </div>
                      <div className="text-left shrink-0">
                        <span className="text-xs font-black text-[#B47709] dark:text-[#F5B82E] tabular-nums block">
                          {formatNum(shownScore)}
                        </span>
                        <span className="text-[10px] text-[#5C6070] dark:text-[#9A9CAE]">
                          {warScope === 'weekly' ? 'نقطة حرب' : 'إجمالي'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </BottomSheetModal>
  );
};

/* =========================================================
   3. Tribe Wars & Clubs Modal (القبائل وحرب القبائل)
========================================================= */
const CLUB_COLORS = ['#F5B82E', '#2DD4BF', '#38BDF8', '#A78BFA', '#FB7185'];

export const ClubsModal: React.FC<{
  open: boolean;
  onClose: () => void;
  profile: UserProfile;
}> = ({ open, onClose, profile }) => {
  const [clubs, setClubs] = useState<Club[]>([]);
  const [clubsLoading, setClubsLoading] = useState(true);
  const [selectedClubId, setSelectedClubId] = useState<string | null>(null);
  const [members, setMembers] = useState<ClubMember[]>([]);
  const [createMode, setCreateMode] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [warScope, setWarScope] = useState<'weekly' | 'all'>('weekly');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const [name, setName] = useState('');
  const [tag, setTag] = useState('');
  const [desc, setDesc] = useState('');
  const [accentHex, setAccentHex] = useState(CLUB_COLORS[0]);
  const [busy, setBusy] = useState(false);

  const { showToast } = useToast();

  useEffect(() => {
    if (!open) return;
    const unsub = onSnapshot(
      query(collection(db, 'clubs'), orderBy('totalScore', 'desc'), limit(40)),
      (snap) => {
        const list = snap.docs.map((d) => ({ ...(d.data() as Club), id: d.id }));
        setClubs(list);
        setClubsLoading(false);
      },
      (err) => {
        setClubsLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'clubs');
      }
    );
    return unsub;
  }, [open]);

  const selectedClub = useMemo(
    () => (selectedClubId ? clubs.find((c) => c.id === selectedClubId) || null : null),
    [clubs, selectedClubId]
  );

  useEffect(() => {
    if (!selectedClub) {
      setMembers([]);
      return;
    }
    const unsub = onSnapshot(
      query(collection(db, 'clubs', selectedClub.id, 'members'), limit(50)),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as ClubMember);
        setMembers(list);
        if (list.some((m) => m.userId === profile.id)) {
          setSavedClubId(profile.id, selectedClub.id);
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `clubs/${selectedClub.id}/members`)
    );
    return unsub;
  }, [selectedClub, profile.id]);

  const amMember = useMemo(
    () => members.some((m) => m.userId === profile.id),
    [members, profile.id]
  );
  const isOwner = Boolean(selectedClub && selectedClub.ownerId === profile.id);

  const sortedClubs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = q
      ? clubs.filter(
          (c) =>
            c.name.toLowerCase().includes(q) ||
            c.tag.toLowerCase().includes(q) ||
            c.ownerName.toLowerCase().includes(q)
        )
      : clubs;
    return [...filtered].sort((a, b) =>
      warScope === 'weekly'
        ? effectiveWeeklyScore(b) - effectiveWeeklyScore(a) || b.totalScore - a.totalScore
        : b.totalScore - a.totalScore
    );
  }, [clubs, warScope, searchQuery]);

  const podium = !searchQuery.trim() ? sortedClubs.slice(0, 3) : [];

  const handleCreateClub = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !tag.trim()) {
      showToast('أدخل اسم القبيلة والوسم المختصر.', 'error');
      return;
    }
    setBusy(true);
    try {
      const clubId = await createClub({
        owner: profile,
        name,
        tag: tag.toUpperCase(),
        description: desc,
        accentHex,
      });
      if (clubId) setSavedClubId(profile.id, clubId);
      setCreateMode(false);
      setName('');
      setTag('');
      setDesc('');
      showToast('تم تأسيس القبيلة بنجاح ودخلت حرب الأسبوع!', 'success');
    } catch {
      showToast('تعذر تأسيس القبيلة.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateClub = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClub || !name.trim() || !tag.trim()) return;
    setBusy(true);
    try {
      await updateClub({
        clubId: selectedClub.id,
        name,
        tag: tag.toUpperCase(),
        description: desc,
        accentHex,
      });
      setEditMode(false);
      showToast('تم تحديث بيانات القبيلة.', 'success');
    } catch {
      showToast('تعذر تحديث القبيلة.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteClub = async () => {
    if (!selectedClub) return;
    setBusy(true);
    try {
      await deleteClub(selectedClub.id);
      setSavedClubId(profile.id, '');
      setConfirmDeleteOpen(false);
      setSelectedClubId(null);
      setEditMode(false);
      showToast('تم حذف القبيلة.', 'gold');
    } catch {
      showToast('تعذر حذف القبيلة.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const inputBaseClass =
    'w-full min-h-[46px] bg-black/[0.04] dark:bg-[#1C1C28] border border-black/[0.1] dark:border-white/[0.1] focus:border-[#0D9488] dark:focus:border-[#2DD4BF] rounded-2xl px-4 text-sm text-[#15161D] dark:text-white placeholder:text-[#8C90A0] dark:placeholder:text-[#7E8094] outline-none transition-colors';

  return (
    <BottomSheetModal
      open={open}
      onClose={onClose}
      title="القبائل وحرب الأسبوع"
      footer={
        <SecondaryButton variant="neutral" className="w-full" onClick={onClose}>
          إغلاق
        </SecondaryButton>
      }
    >
      {selectedClub ? (
        editMode ? (
          <form onSubmit={handleUpdateClub} className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-black text-[#B47709] dark:text-[#F5DE9A]">
                تعديل بيانات القبيلة
              </p>
              <button
                type="button"
                onClick={() => setEditMode(false)}
                className="min-h-[40px] px-3 rounded-xl text-xs font-bold text-[#5C6070] dark:text-[#9A9CAE] hover:bg-black/[0.04] dark:hover:bg-white/[0.05] cursor-pointer"
              >
                إلغاء
              </button>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#5C6070] dark:text-[#9A9CAE] mb-1.5">
                اسم القبيلة
              </label>
              <input
                type="text"
                maxLength={40}
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={inputBaseClass}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#5C6070] dark:text-[#9A9CAE] mb-1.5">
                الوسم (حتى 8 أحرف)
              </label>
              <input
                type="text"
                maxLength={8}
                required
                value={tag}
                onChange={(e) => setTag(e.target.value)}
                className={`${inputBaseClass} uppercase`}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#5C6070] dark:text-[#9A9CAE] mb-1.5">
                وصف القبيلة
              </label>
              <textarea
                rows={2}
                maxLength={200}
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                className="w-full bg-black/[0.04] dark:bg-[#1C1C28] border border-black/[0.1] dark:border-white/[0.1] focus:border-[#0D9488] dark:focus:border-[#2DD4BF] rounded-2xl p-3.5 text-sm text-[#15161D] dark:text-white outline-none resize-none transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#5C6070] dark:text-[#9A9CAE] mb-2">
                لون الشعار
              </label>
              <div className="flex items-center gap-3">
                {CLUB_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`اختيار اللون ${hex}`}
                    onClick={() => setAccentHex(hex)}
                    style={{ backgroundColor: hex }}
                    className={`w-10 h-10 rounded-full cursor-pointer transition-transform ${
                      accentHex === hex
                        ? 'ring-2 ring-offset-2 ring-offset-[#F5F3EE] dark:ring-offset-[#13131C] ring-[#15161D] dark:ring-white scale-110'
                        : 'opacity-70 hover:opacity-100'
                    }`}
                  />
                ))}
              </div>
            </div>
            <div className="flex items-center gap-2.5 pt-1">
              <GoldButton type="submit" size="lg" disabled={busy} className="flex-1">
                {busy ? 'جاري الحفظ...' : 'حفظ التعديلات'}
              </GoldButton>
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(true)}
                className="min-h-[50px] px-4 rounded-2xl bg-[#E5484D]/12 dark:bg-[#E5484D]/15 text-[#DC2626] dark:text-[#FF8C90] border border-[#E5484D]/35 font-extrabold text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>حذف</span>
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => setSelectedClubId(null)}
              className="min-h-[40px] px-2 -mr-2 rounded-xl text-xs font-extrabold text-[#B47709] dark:text-[#F5B82E] hover:bg-black/[0.04] dark:hover:bg-white/[0.05] inline-flex items-center gap-1 cursor-pointer transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
              <span>العودة إلى حرب القبائل</span>
            </button>

            {(() => {
              const lvl = clubLevelFor(selectedClub.totalScore);
              const wkScore = effectiveWeeklyScore(selectedClub);
              return (
                <div className="bg-gradient-to-l from-[#2A1F10] via-[#171523] to-[#13131C] border border-[#F5B82E]/35 rounded-3xl p-4 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-12 h-12 rounded-2xl flex items-center justify-center text-black font-black text-sm shrink-0 shadow"
                        style={{ backgroundColor: selectedClub.accentHex || '#F5B82E' }}
                      >
                        {selectedClub.tag}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h3 className="font-display font-extrabold text-base text-white truncate">
                            {selectedClub.name}
                          </h3>
                          <span
                            className="px-2 py-0.5 rounded-md text-[10px] font-black text-black shrink-0"
                            style={{ backgroundColor: lvl.colorHex }}
                          >
                            Lv.{lvl.level}
                          </span>
                        </div>
                        <p className="text-xs text-[#C6C4D4] line-clamp-2 mt-0.5">
                          {selectedClub.description}
                        </p>
                      </div>
                    </div>

                    {isOwner ? (
                      <button
                        type="button"
                        onClick={() => {
                          setName(selectedClub.name);
                          setTag(selectedClub.tag);
                          setDesc(selectedClub.description || '');
                          setAccentHex(selectedClub.accentHex || CLUB_COLORS[0]);
                          setEditMode(true);
                        }}
                        className="min-w-[44px] min-h-[44px] rounded-xl bg-white/10 hover:bg-white/20 text-[#F5DE9A] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                        aria-label="تعديل القبيلة"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                    ) : amMember ? (
                      <button
                        type="button"
                        onClick={async () => {
                          await leaveClub(selectedClub.id, profile.id);
                          setSavedClubId(profile.id, '');
                          showToast('غادرت القبيلة.', 'gold');
                        }}
                        className="min-h-[40px] px-3.5 rounded-xl bg-[#E5484D]/18 border border-[#E5484D]/35 text-[#FF8C90] text-xs font-extrabold shrink-0 cursor-pointer"
                      >
                        مغادرة
                      </button>
                    ) : (
                      <GoldButton
                        size="sm"
                        onClick={async () => {
                          await joinClub(selectedClub.id, profile);
                          setSavedClubId(profile.id, selectedClub.id);
                          showToast(`انضممت إلى ${selectedClub.name}! (+25 نقطة حرب)`, 'success');
                        }}
                      >
                        <UserPlus className="w-4 h-4" />
                        <span>انضمام</span>
                      </GoldButton>
                    )}
                  </div>

                  {/* Tribe Level XP & War Points */}
                  <div className="bg-black/30 rounded-2xl p-3 space-y-2 border border-white/[0.08]">
                    <div className="flex items-center justify-between text-[11px] font-black gap-2">
                      <span style={{ color: lvl.colorHex }}>{lvl.title}</span>
                      <span className="text-[#F5DE9A] tabular-nums">
                        {formatNum(wkScore)} أسبوعي • {formatNum(selectedClub.totalScore)} عام
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${lvl.progressPct}%`, backgroundColor: lvl.colorHex }}
                      />
                    </div>
                    <p className="text-[11px] text-[#B6B4C6] leading-relaxed">
                      كل هدية ترسلها داخل الغرف الصوتية تضيف نقاطها تلقائياً لقوة قبيلتك في حرب الأسبوع!
                    </p>
                  </div>
                </div>
              );
            })()}

            <div className="space-y-2">
              <p className="text-xs font-extrabold text-[#5C6070] dark:text-[#9A9CAE] tabular-nums">
                أعضاء القبيلة ({members.length})
              </p>
              {members.map((m) => (
                <div
                  key={m.userId}
                  className="lux-surface rounded-2xl p-3 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <GoldAvatar url={m.avatarUrl} name={m.displayName} vipLevel={m.vipLevel} size="sm" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <VipUsername name={m.displayName} vipLevel={m.vipLevel} className="font-bold text-sm" />
                        <VipBadge level={m.vipLevel} size="sm" />
                      </div>
                      <span className="text-[11px] text-[#5C6070] dark:text-[#9A9CAE]">
                        {m.role === 'leader' ? 'قائد القبيلة' : 'عضو محارب'}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {m.role === 'leader' ? (
                      <Crown className="w-4 h-4 text-[#F5B82E]" />
                    ) : isOwner ? (
                      <button
                        type="button"
                        onClick={async () => {
                          await kickClubMember(selectedClub.id, m.userId);
                          showToast(`تم إخراج ${m.displayName} من القبيلة.`, 'gold');
                        }}
                        className="min-w-[40px] min-h-[40px] rounded-xl bg-[#E5484D]/12 dark:bg-[#E5484D]/16 text-[#DC2626] dark:text-[#FF8C90] flex items-center justify-center cursor-pointer"
                        aria-label="إخراج العضو"
                      >
                        <UserMinus className="w-4 h-4" />
                      </button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )
      ) : createMode ? (
        <form onSubmit={handleCreateClub} className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-black text-[#B47709] dark:text-[#F5DE9A]">
              تأسيس قبيلة جديدة
            </p>
            <button
              type="button"
              onClick={() => setCreateMode(false)}
              className="min-h-[40px] px-3 rounded-xl text-xs font-bold text-[#5C6070] dark:text-[#9A9CAE] hover:bg-black/[0.04] dark:hover:bg-white/[0.05] cursor-pointer"
            >
              إلغاء
            </button>
          </div>
          <div>
            <label className="block text-xs font-bold text-[#5C6070] dark:text-[#9A9CAE] mb-1.5">
              اسم القبيلة
            </label>
            <input
              type="text"
              maxLength={40}
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثال: صقور الرياض"
              className={inputBaseClass}
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#5C6070] dark:text-[#9A9CAE] mb-1.5">
              الوسم (حتى 8 أحرف)
            </label>
            <input
              type="text"
              maxLength={8}
              required
              value={tag}
              onChange={(e) => setTag(e.target.value)}
              placeholder="KSA"
              className={`${inputBaseClass} uppercase`}
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#5C6070] dark:text-[#9A9CAE] mb-1.5">
              وصف القبيلة
            </label>
            <textarea
              rows={2}
              maxLength={200}
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="قبيلة دعم الغرف والتحديات الأسبوعية..."
              className="w-full bg-black/[0.04] dark:bg-[#1C1C28] border border-black/[0.1] dark:border-white/[0.1] focus:border-[#0D9488] dark:focus:border-[#2DD4BF] rounded-2xl p-3.5 text-sm text-[#15161D] dark:text-white placeholder:text-[#8C90A0] dark:placeholder:text-[#7E8094] outline-none resize-none transition-colors"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#5C6070] dark:text-[#9A9CAE] mb-2">
              لون الشعار
            </label>
            <div className="flex items-center gap-3">
              {CLUB_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  aria-label={`اختيار اللون ${hex}`}
                  onClick={() => setAccentHex(hex)}
                  style={{ backgroundColor: hex }}
                  className={`w-10 h-10 rounded-full cursor-pointer transition-transform ${
                    accentHex === hex
                      ? 'ring-2 ring-offset-2 ring-offset-[#F5F3EE] dark:ring-offset-[#13131C] ring-[#15161D] dark:ring-white scale-110'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                />
              ))}
            </div>
          </div>
          <GoldButton type="submit" size="lg" disabled={busy} className="w-full">
            {busy ? 'جاري التأسيس...' : 'تأسيس القبيلة الآن'}
          </GoldButton>
        </form>
      ) : (
        <div className="space-y-4">
          {/* Tribe War Season Banner */}
          <div className="bg-gradient-to-l from-[#33220D] via-[#1B1728] to-[#112226] border border-[#F5B82E]/35 rounded-3xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 rounded-2xl lux-gold-gradient flex items-center justify-center shrink-0 shadow-[0_4px_14px_rgba(245,184,46,0.3)]">
                  <Trophy className="w-5 h-5 text-black" />
                </div>
                <div className="min-w-0">
                  <p className="font-display font-black text-sm text-[#FEF08A]">
                    حرب القبائل الأسبوعية
                  </p>
                  <p className="text-[11px] text-[#C8C3D6] truncate">
                    {warWeekCountdownLabel()} · دعم الهدايا يرفع ترتيب قبيلتك
                  </p>
                </div>
              </div>
              <GoldButton
                size="sm"
                onClick={() => {
                  setName('');
                  setTag('');
                  setDesc('');
                  setAccentHex(CLUB_COLORS[0]);
                  setCreateMode(true);
                }}
              >
                <Plus className="w-4 h-4" />
                <span>تأسيس</span>
              </GoldButton>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#9A9CAE] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ابحث باسم أو وسم القبيلة..."
                  className="w-full min-h-[42px] bg-black/35 border border-white/12 focus:border-[#F5B82E]/60 rounded-xl pr-10 pl-3 text-xs text-white placeholder:text-[#8E90A4] outline-none transition-colors"
                />
              </div>
              <div className="flex items-center gap-1 bg-black/40 rounded-xl p-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setWarScope('weekly')}
                  className={`min-h-[38px] px-3 rounded-lg text-[11px] font-black cursor-pointer transition-colors ${
                    warScope === 'weekly' ? 'bg-[#F5B82E] text-black' : 'text-[#A2A4B8]'
                  }`}
                >
                  أسبوعي
                </button>
                <button
                  type="button"
                  onClick={() => setWarScope('all')}
                  className={`min-h-[38px] px-3 rounded-lg text-[11px] font-black cursor-pointer transition-colors ${
                    warScope === 'all' ? 'bg-[#F5B82E] text-black' : 'text-[#A2A4B8]'
                  }`}
                >
                  عام
                </button>
              </div>
            </div>
          </div>

          {/* Top 3 War Podium */}
          {!clubsLoading && podium.length > 0 && (
            <div className="grid grid-cols-3 gap-2 items-end pt-1">
              {[podium[1], podium[0], podium[2]].map((c, slot) => {
                if (!c) return <div key={slot} />;
                const rank = slot === 1 ? 1 : slot === 0 ? 2 : 3;
                const score = warScope === 'weekly' ? effectiveWeeklyScore(c) : c.totalScore;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedClubId(c.id)}
                    className={`rounded-2xl border p-2.5 text-center flex flex-col items-center gap-1.5 cursor-pointer transition-transform active:scale-[0.97] ${
                      rank === 1
                        ? 'bg-gradient-to-b from-[#3A2910] via-[#1C1928] to-[#13131C] border-[#F5B82E]/60 py-3.5 shadow-[0_8px_22px_rgba(245,184,46,0.16)]'
                        : rank === 2
                          ? 'lux-surface border-[#C4C9D4]/45'
                          : 'lux-surface border-[#C97B4B]/45'
                    }`}
                  >
                    <span
                      className={`text-[10px] font-black px-2 py-0.5 rounded-full text-black tabular-nums ${
                        rank === 1
                          ? 'bg-[#F5B82E]'
                          : rank === 2
                            ? 'bg-[#C4C9D4]'
                            : 'bg-[#C97B4B]'
                      }`}
                    >
                      #{rank}
                    </span>
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-black font-black text-xs shadow"
                      style={{ backgroundColor: c.accentHex || '#F5B82E' }}
                    >
                      {c.tag}
                    </div>
                    <p
                      className={`text-xs font-black truncate w-full ${
                        rank === 1 ? 'text-white' : 'text-[#15161D] dark:text-white'
                      }`}
                    >
                      {c.name}
                    </p>
                    <span className="text-[11px] font-black text-[#B47709] dark:text-[#F5B82E] tabular-nums">
                      {formatNum(score)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {clubsLoading ? (
            <SkeletonList count={3} variant="row" />
          ) : sortedClubs.length === 0 ? (
            <EmptyState
              compact
              icon={<Users className="w-6 h-6" />}
              title={searchQuery.trim() ? 'لا توجد قبيلة مطابقة للبحث' : 'لا توجد قبائل منشأة بعد'}
              description={
                searchQuery.trim()
                  ? 'جرّب اسماً أو وسماً آخر للعثور على القبيلة.'
                  : 'كن أول من يؤسس قبيلة وينافس على صدارة حرب الأسبوع!'
              }
              actionLabel={searchQuery.trim() ? undefined : 'تأسيس قبيلة الآن'}
              onAction={
                searchQuery.trim()
                  ? undefined
                  : () => {
                      setName('');
                      setTag('');
                      setDesc('');
                      setAccentHex(CLUB_COLORS[0]);
                      setCreateMode(true);
                    }
              }
            />
          ) : (
            <div className="space-y-2.5">
              {sortedClubs.map((c, idx) => {
                const lvl = clubLevelFor(c.totalScore);
                const shownScore = warScope === 'weekly' ? effectiveWeeklyScore(c) : c.totalScore;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedClubId(c.id)}
                    className="w-full lux-surface lux-card-interactive hover:border-[#F5B82E]/45 rounded-2xl p-3.5 min-h-[68px] flex items-center justify-between gap-3 text-right cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-6 text-center text-xs font-black text-[#5C6070] dark:text-[#9A9CAE] tabular-nums shrink-0">
                        {idx + 1}
                      </span>
                      <div
                        className="w-11 h-11 rounded-2xl flex items-center justify-center text-black font-black text-xs shrink-0 shadow-sm"
                        style={{ backgroundColor: c.accentHex || '#F5B82E' }}
                      >
                        {c.tag}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="font-extrabold text-sm text-[#15161D] dark:text-white truncate">
                            {c.name}
                          </p>
                          <span
                            className="px-1.5 py-0.5 rounded-md text-[10px] font-black text-black shrink-0"
                            style={{ backgroundColor: lvl.colorHex }}
                          >
                            Lv.{lvl.level}
                          </span>
                        </div>
                        <p className="text-xs text-[#5C6070] dark:text-[#9A9CAE] truncate">
                          القائد: {c.ownerName} • {formatNum(c.memberCount)} عضو
                        </p>
                      </div>
                    </div>
                    <div className="text-left shrink-0">
                      <span className="text-xs font-black text-[#B47709] dark:text-[#F5B82E] tabular-nums block">
                        {formatNum(shownScore)}
                      </span>
                      <span className="text-[10px] text-[#5C6070] dark:text-[#9A9CAE]">
                        {warScope === 'weekly' ? 'نقطة حرب' : 'إجمالي'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      <ConfirmDialogModal
        open={confirmDeleteOpen}
        title="حذف القبيلة"
        message={`هل أنت متأكد من حذف قبيلة «${selectedClub?.name || ''}» نهائياً؟ لا يمكن التراجع عن هذا الإجراء.`}
        confirmLabel="نعم، حذف"
        onConfirm={() => void handleDeleteClub()}
        onClose={() => setConfirmDeleteOpen(false)}
      />
    </BottomSheetModal>
  );
};
