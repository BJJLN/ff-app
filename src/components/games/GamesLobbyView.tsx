import React, { useEffect, useMemo, useState } from 'react';
import { collection, limit, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import {
  Coins,
  Crown,
  Flame,
  Headphones,
  Lock,
  Play,
  Radio,
  Shield,
  Sparkles,
  Star,
  Trophy,
} from 'lucide-react';
import candyBackdropImg from '../../assets/images/candy_boom_backdrop_1798413640159.jpg';
import partyImg from '../../assets/images/toptop_party_stage_1796691410908.jpg';
import { CandyBoomGame } from './CandyBoomGame';
import { loadCandyBoomSave } from './candyBoomEngine';
import { OperationType, db, handleFirestoreError } from '../../firebase';
import {
  STARTER_ROOM_IDS,
  describeRoomJoinError,
  joinRoom,
} from '../../services/firestoreService';
import {
  UserProfile,
  VoiceRoom,
  WalletData,
  formatNum,
} from '../../types/app';
import {
  BottomSheetModal,
  EmptyState,
  ErrorState,
  GoldButton,
  SecondaryButton,
  SkeletonList,
  useToast,
} from '../ui/LuxUI';
import { ClubsModal, LeaderboardModal } from './TopTopSocialModals';

export const GamesLobbyView: React.FC<{
  profile: UserProfile;
  wallet: WalletData | null;
  embedded?: boolean;
  isActive?: boolean;
  onEnterRoom: (room: VoiceRoom) => void;
  onOpenExplore: () => void;
  onCreatePrivateRoom?: () => void;
  onOpenUserProfile: (uid: string) => void;
}> = ({
  profile,
  wallet,
  embedded = false,
  isActive = true,
  onEnterRoom,
  onCreatePrivateRoom,
  onOpenUserProfile,
}) => {
  const [liveRooms, setLiveRooms] = useState<VoiceRoom[]>([]);
  const [roomsLoading, setRoomsLoading] = useState(true);
  const [roomsError, setRoomsError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [clubsOpen, setClubsOpen] = useState(false);
  const [candyBoomOpen, setCandyBoomOpen] = useState(false);
  const [passwordModalRoom, setPasswordModalRoom] = useState<VoiceRoom | null>(null);
  const [passwordInput, setPasswordInput] = useState('');
  const [joiningRoomId, setJoiningRoomId] = useState<string | null>(null);

  const candySave = useMemo(() => loadCandyBoomSave(), [candyBoomOpen]);
  const candyTotalStars = useMemo(
    () => Object.values(candySave.levelStars).reduce((a, b) => a + (b || 0), 0),
    [candySave.levelStars]
  );
  const totalOnline = useMemo(
    () => liveRooms.reduce((sum, r) => sum + (r.memberCount || 0), 0),
    [liveRooms]
  );
  const { showToast } = useToast();

  useEffect(() => {
    if (!isActive) return;
    setRoomsError(null);
    const unsubRooms = onSnapshot(
      query(
        collection(db, 'voiceRooms'),
        where('isActive', '==', true),
        orderBy('memberCount', 'desc'),
        limit(24)
      ),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ ...(d.data() as VoiceRoom), id: d.id }))
          .filter((r) => !STARTER_ROOM_IDS.includes(r.id))
          .sort((a, b) => (b.memberCount || 0) - (a.memberCount || 0));
        setLiveRooms(list);
        setRoomsLoading(false);
        setRoomsError(null);
      },
      (err) => {
        setRoomsLoading(false);
        setRoomsError('تعذر تحميل قائمة الغرف المباشرة حالياً.');
        handleFirestoreError(err, OperationType.LIST, 'voiceRooms');
      }
    );

    return () => {
      unsubRooms();
    };
  }, [isActive, retryKey]);

  const handleQuickJoinRoom = async (room: VoiceRoom, pw?: string) => {
    if (joiningRoomId) return;
    setJoiningRoomId(room.id);
    try {
      const status = await joinRoom({
        roomId: room.id,
        profile,
        password: pw,
        isPrivate: room.isPrivate,
        ownerId: room.ownerId,
      });
      if (status === 'ok') {
        setPasswordModalRoom(null);
        setPasswordInput('');
        onEnterRoom(room);
      } else if (status === 'password_required') {
        setPasswordModalRoom(room);
      } else if (status === 'wrong_password') {
        showToast('كلمة المرور غير صحيحة.', 'error');
      } else if (status === 'too_many_attempts') {
        showToast('تجاوزت عدد المحاولات المسموحة. انتظر 10 دقائق.', 'error');
      } else if (status === 'banned') {
        showToast('أنت محظور من دخول هذه الغرفة.', 'error');
      }
    } catch (err) {
      showToast(describeRoomJoinError(err), 'error');
    } finally {
      setJoiningRoomId(null);
    }
  };

  const handleEnterTopRoom = () => {
    const target = liveRooms.find((r) => !r.isPrivate) || liveRooms[0];
    if (!target) {
      showToast('لا توجد غرف نشطة حالياً، يمكنك فتح غرفة من تبويب الرومات.', 'gold');
      return;
    }
    void handleQuickJoinRoom(target);
  };

  return (
    <div className={embedded ? '' : 'pb-28 lg:pb-10'}>
      {!embedded && (
        <header className="sticky top-0 z-30 lux-glass border-b border-black/[0.06] dark:border-white/[0.08] pt-[env(safe-area-inset-top)]">
          <div className="max-w-7xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl lux-gold-gradient flex items-center justify-center shadow-[0_0_18px_rgba(245,184,46,0.35),inset_0_1px_0_rgba(255,255,255,0.5)] shrink-0">
                <Crown className="w-5 h-5 text-black" />
              </div>
              <div className="min-w-0">
                <h1 className="font-display text-lg md:text-2xl font-black tracking-wider lux-gold-text leading-none">
                  FFF KSA
                </h1>
                <p className="text-[11px] text-[#5C6070] dark:text-[#9A9CAE] hidden sm:block mt-0.5">
                  ساحة الغرف الصوتية والحفلات المباشرة
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="min-h-[40px] px-3 rounded-2xl lux-surface-elevated border-[#F5B82E]/30 flex items-center gap-1.5">
                <Coins className="w-4 h-4 text-[#B47709] dark:text-[#F5B82E]" />
                <span className="text-xs font-black text-[#15161D] dark:text-[#FDE68A] tabular-nums">
                  {formatNum(wallet?.balance ?? 0)}
                </span>
              </div>
            </div>
          </div>
        </header>
      )}

      <main className="max-w-7xl mx-auto px-3.5 sm:px-6 pt-4 space-y-5">
        {/* Quick-Action Dock */}
        <section aria-label="اختصارات سريعة" className="grid grid-cols-2 gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => setLeaderboardOpen(true)}
            className="lux-surface lux-card-interactive rounded-2xl p-2.5 sm:p-3.5 min-h-[82px] sm:min-h-[92px] flex flex-col items-center justify-center gap-2 text-center cursor-pointer"
          >
            <span className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br from-[#FB7185] via-[#F43F5E] to-[#E11D48] text-white flex items-center justify-center shadow-[0_6px_16px_rgba(244,63,94,0.32),inset_0_1px_0_rgba(255,255,255,0.35)]">
              <Trophy className="w-5 h-5" />
            </span>
            <span className="text-[11px] sm:text-xs font-extrabold text-[#15161D] dark:text-white leading-tight truncate max-w-full">
              المتصدرون
            </span>
          </button>

          <button
            type="button"
            onClick={() => setClubsOpen(true)}
            className="lux-surface lux-card-interactive rounded-2xl p-2.5 sm:p-3.5 min-h-[82px] sm:min-h-[92px] flex flex-col items-center justify-center gap-2 text-center cursor-pointer"
          >
            <span className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br from-[#5EEAD4] via-[#2DD4BF] to-[#0D9488] text-black flex items-center justify-center shadow-[0_6px_16px_rgba(45,212,191,0.32),inset_0_1px_0_rgba(255,255,255,0.55)]">
              <Shield className="w-5 h-5" />
            </span>
            <span className="text-[11px] sm:text-xs font-extrabold text-[#15161D] dark:text-white leading-tight truncate max-w-full">
              الأندية
            </span>
          </button>
        </section>

        {/* Focused Hero Quick-Join Banner */}
        <section className="relative rounded-3xl overflow-hidden border border-[#F5B82E]/30 min-h-[188px] flex flex-col justify-between shadow-[0_16px_40px_rgba(0,0,0,0.35)] dark:shadow-[0_16px_44px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.12)]">
          <img
            src={partyImg}
            alt="ساحة حفلات FFF KSA الصوتية"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-l from-[#08080D]/95 via-[#0C0B16]/82 to-[#08080D]/45" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 -left-16 w-48 h-48 rounded-full bg-[#F5B82E]/18 blur-3xl"
          />

          <div className="relative z-10 p-4 sm:p-6 flex flex-col gap-4">
            {/* Top telemetry strip: Live room badge + wallet balance */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/45 backdrop-blur-md border border-white/15">
                <span className="w-2 h-2 rounded-full bg-[#3DD68C] animate-pulse" />
                <span className="text-[11px] font-extrabold text-white tabular-nums">
                  {roomsLoading ? 'جاري التحديث...' : `${formatNum(liveRooms.length)} غرفة مباشرة`}
                </span>
                {totalOnline > 0 && (
                  <>
                    <span className="text-white/30">•</span>
                    <span className="text-[11px] font-bold text-[#5EEAD4] tabular-nums">
                      {formatNum(totalOnline)} متواجد
                    </span>
                  </>
                )}
              </div>

              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/50 backdrop-blur-md border border-[#F5B82E]/35">
                <Coins className="w-3.5 h-3.5 text-[#F5B82E]" />
                <span className="text-xs font-black text-[#FDE68A] tabular-nums">
                  {formatNum(wallet?.balance ?? 0)}
                </span>
              </div>
            </div>

            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="max-w-lg space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#FDE68A]">
                  <Flame className="w-4 h-4 text-[#F5B82E]" />
                  <span>حفلات الصوت والتفاعل المباشر</span>
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-black text-white leading-tight">
                  تواصل، دردش، واكتشف غرف VIP يومياً
                </h2>
                <p className="text-xs sm:text-sm text-[#D6D2E0] leading-relaxed">
                  انضم لأقوى الحفلات الصوتية المباشرة وشارك الهدايا والتحديات مع أصدقائك.
                </p>
              </div>

              <GoldButton
                size="lg"
                onClick={handleEnterTopRoom}
                disabled={joiningRoomId !== null}
                className="w-full md:w-auto shrink-0"
              >
                <Radio className="w-4 h-4" />
                <span>{joiningRoomId ? 'جاري الدخول...' : 'دخول أسرع غرفة الآن'}</span>
              </GoldButton>
            </div>
          </div>
        </section>

        {/* Featured Candy Boom Showcase Card */}
        <section className="relative rounded-3xl overflow-hidden border border-[#FB7185]/35 bg-[#120A1E] shadow-[0_14px_38px_rgba(0,0,0,0.38)] dark:shadow-[0_14px_40px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.12)]">
          <img
            src={candyBackdropImg}
            alt="لعبة كاندي بوم"
            className="absolute inset-0 w-full h-full object-cover opacity-50"
          />
          <div className="absolute inset-0 bg-gradient-to-l from-[#120A1E]/96 via-[#160D28]/82 to-[#120A1E]/45" />
          <div className="relative z-10 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-black text-[#FDA4AF]">
                <Sparkles className="w-4 h-4 text-[#F5B82E]" />
                <span>لعبة الألغاز والانفجار السكري</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-black text-[#FEF08A] leading-none">
                كاندي بوم
              </h2>
              <p className="text-xs sm:text-sm text-[#E9D5FF]/90 max-w-md leading-relaxed">
                طابق الحلوى المضيئة، اصنع القنابل المخططة وجوهرة الطيف، وافتح المراحل المتتالية!
              </p>
              <div className="pt-1 flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-1 rounded-xl bg-white/10 border border-white/15 text-[11px] font-extrabold text-[#FDE68A] tabular-nums">
                  المرحلة {candySave.currentLevel}
                </span>
                <span className="px-2.5 py-1 rounded-xl bg-white/10 border border-white/15 text-[11px] font-extrabold text-[#FEF08A] inline-flex items-center gap-1 tabular-nums">
                  <Star className="w-3 h-3 fill-[#F5B82E] text-[#F5B82E]" />
                  {formatNum(candyTotalStars)}
                </span>
                <span className="px-2.5 py-1 rounded-xl bg-white/10 border border-white/15 text-[11px] font-extrabold text-[#E9D5FF] tabular-nums">
                  الأعلى: {candySave.bestScore.toLocaleString('en-US')}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setCandyBoomOpen(true)}
              className="w-full sm:w-auto min-h-[50px] px-6 rounded-2xl lux-gold-gradient text-black font-display text-base font-black shadow-[0_8px_24px_rgba(245,184,46,0.42)] hover:brightness-105 active:scale-[0.97] transition-all inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
            >
              <Play className="w-5 h-5 fill-black" />
              <span>ابدأ اللعب</span>
            </button>
          </div>
        </section>

        {/* Live Voice Party Rooms Grid */}
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-[#0D9488]/12 dark:bg-[#2DD4BF]/14 border border-[#0D9488]/20 dark:border-[#2DD4BF]/25 flex items-center justify-center">
                <Headphones className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF]" />
              </span>
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#15161D] dark:text-white">
                غرف الحفلات المباشرة
              </h2>
            </div>
            {!roomsLoading && !roomsError && (
              <span className="text-xs font-bold text-[#5C6070] dark:text-[#9A9CAE] tabular-nums">
                {formatNum(liveRooms.length)} غرفة نشطة
              </span>
            )}
          </div>

          {roomsLoading ? (
            <SkeletonList count={3} variant="room" />
          ) : roomsError ? (
            <ErrorState
              compact
              title="تعذر تحميل الغرف المباشرة"
              description={roomsError}
              onRetry={() => {
                setRoomsLoading(true);
                setRetryKey((k) => k + 1);
              }}
            />
          ) : liveRooms.length === 0 ? (
            <EmptyState
              compact
              icon={<Headphones className="w-6 h-6" />}
              title="لا توجد غرف مباشرة حالياً"
              description="كن أول من يشعل الأجواء وافتح غرفتك الصوتية الخاصة الآن."
              actionLabel={onCreatePrivateRoom ? 'إنشاء غرفة خاصة' : undefined}
              onAction={onCreatePrivateRoom}
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {liveRooms.slice(0, 9).map((room) => {
                const isJoiningThis = joiningRoomId === room.id;
                return (
                  <button
                    key={room.id}
                    type="button"
                    disabled={joiningRoomId !== null}
                    onClick={() => void handleQuickJoinRoom(room)}
                    className="lux-surface lux-card-interactive hover:border-[#0D9488]/45 dark:hover:border-[#2DD4BF]/45 rounded-2xl p-3.5 min-h-[76px] flex items-center justify-between gap-3 text-right cursor-pointer disabled:opacity-60"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative w-12 h-12 rounded-2xl overflow-hidden bg-gradient-to-bl from-[#F5B82E]/25 via-[#2DD4BF]/12 to-[#1C1C28] border border-[#F5B82E]/30 flex items-center justify-center shrink-0">
                        {room.coverUrl ? (
                          <img
                            src={room.coverUrl}
                            alt={room.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Headphones className="w-5 h-5 text-[#B47709] dark:text-[#F5B82E]" />
                        )}
                        {room.isPrivate && (
                          <span
                            title="غرفة مقفلة"
                            className="absolute bottom-1 left-1 w-4 h-4 rounded-md bg-black/75 text-[#F5B82E] flex items-center justify-center"
                          >
                            <Lock className="w-2.5 h-2.5" />
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 space-y-0.5">
                        <p className="font-extrabold text-sm text-[#15161D] dark:text-white truncate">
                          {room.title}
                        </p>
                        <p className="text-xs text-[#5C6070] dark:text-[#9A9CAE] truncate">
                          {room.category} • {room.ownerName}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 flex flex-col items-end gap-1">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#0D9488]/12 dark:bg-[#2DD4BF]/15 text-[#0F766E] dark:text-[#2DD4BF] text-xs font-extrabold tabular-nums">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] dark:bg-[#3DD68C] animate-pulse" />
                        {isJoiningThis ? '...' : formatNum(room.memberCount)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* Modals */}
      <LeaderboardModal
        open={leaderboardOpen}
        onClose={() => setLeaderboardOpen(false)}
        onSelectUser={onOpenUserProfile}
        onSelectRoom={(r) => void handleQuickJoinRoom(r)}
      />
      <ClubsModal
        open={clubsOpen}
        onClose={() => setClubsOpen(false)}
        profile={profile}
      />
      <BottomSheetModal
        open={Boolean(passwordModalRoom)}
        onClose={() => {
          setPasswordModalRoom(null);
          setPasswordInput('');
        }}
        title="غرفة مقفلة بكلمة مرور"
        footer={
          <div className="grid grid-cols-2 gap-2.5">
            <SecondaryButton
              variant="neutral"
              onClick={() => {
                setPasswordModalRoom(null);
                setPasswordInput('');
              }}
            >
              إلغاء
            </SecondaryButton>
            <GoldButton
              disabled={!passwordInput.trim() || joiningRoomId !== null}
              onClick={() => {
                if (passwordModalRoom) void handleQuickJoinRoom(passwordModalRoom, passwordInput);
              }}
            >
              {joiningRoomId ? 'جاري التحقق...' : 'دخول الغرفة'}
            </GoldButton>
          </div>
        }
      >
        <div className="space-y-3">
          <p className="text-sm text-[#5C6070] dark:text-[#9A9CAE]">
            أدخل كلمة مرور غرفة{' '}
            <strong className="text-[#15161D] dark:text-white">{passwordModalRoom?.title}</strong>
          </p>
          <input
            type="password"
            maxLength={12}
            value={passwordInput}
            onChange={(e) => setPasswordInput(e.target.value)}
            placeholder="أدخل كلمة المرور..."
            className="w-full min-h-[46px] bg-black/[0.04] dark:bg-[#1C1C28] border border-black/[0.1] dark:border-white/[0.1] focus:border-[#0D9488] dark:focus:border-[#2DD4BF] rounded-2xl px-4 text-sm text-[#15161D] dark:text-white placeholder:text-[#8C90A0] dark:placeholder:text-[#7E8094] outline-none transition-colors"
          />
        </div>
      </BottomSheetModal>

      <CandyBoomGame
        open={candyBoomOpen}
        onClose={() => setCandyBoomOpen(false)}
      />
    </div>
  );
};
