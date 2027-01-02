import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { collection, limit, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import {
  AudioLines,
  ChevronLeft,
  Filter,
  Lock,
  Plus,
  Radio,
  RotateCcw,
  Search,
  ShieldCheck,
  Trophy,
  X,
} from 'lucide-react';
import acousticBannerImg from '../../assets/images/rooms_acoustic_poetry_banner_1797281551066.jpg';
import diwaniyaBannerImg from '../../assets/images/rooms_diwaniya_challenge_banner_1797281551724.jpg';
import partyImg from '../../assets/images/toptop_party_stage_1796691410908.jpg';
import { OperationType, auth, db, handleListenerErrorGracefully } from '../../firebase';
import { getCachedValue, setCachedValue } from '../../services/clientCache';
import {
  STARTER_ROOM_IDS,
  createVoiceRoom,
  deleteStarterRoomsIfOwned,
  describeRoomJoinError,
  joinRoom,
} from '../../services/firestoreService';
import {
  UserProfile,
  VoiceRoom,
  formatNum,
  formatRoomDisplayTitle,
  formatShortRoomId,
  isAppAdmin,
  roomLevelFor,
  tsMillis,
} from '../../types/app';
import { QuickAdminControlsSheet } from '../admin/QuickAdminControlsSheet';
import { LeaderboardModal } from '../games/TopTopSocialModals';
import {
  BottomSheetModal,
  EmptyState,
  ErrorState,
  GoldButton,
  PickerSheet,
  SecondaryButton,
  SkeletonCard,
  useToast,
} from '../ui/LuxUI';
import { RoomCard } from './RoomCard';

type MainRoomMode = 'popular' | 'my_rooms';
type MySubTab = 'following' | 'joined' | 'recent';
type PopularSubTab = 'suggested' | 'events';

const ROOM_CATEGORIES = ['الكل', 'Room عام', 'موسيقى وطرب', 'شعر وأدب', 'فعاليات'];

interface RoomBannerSlide {
  id: 'stage' | 'challenges' | 'acoustic';
  kicker: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  image: string;
  accentHex: string;
}

const BANNER_SLIDES: RoomBannerSlide[] = [
  {
    id: 'stage',
    kicker: 'سهرات مباشرة',
    title: 'حفلات FFF الصوتية',
    subtitle: 'غرف حية ومسابقات أسبوعية مع نخبة المضيفين',
    ctaLabel: 'انضم لأقوى Room',
    image: partyImg,
    accentHex: '#F4F4F7',
  },
  {
    id: 'challenges',
    kicker: 'فعاليات الأسبوع',
    title: 'ديوانيات السوالف والمسابقات المباشرة',
    subtitle: 'فعاليات صوتية وتحديات PK فورية مع جوائز يومية',
    ctaLabel: 'تصفح الفعاليات',
    image: diwaniyaBannerImg,
    accentHex: '#E8D5A8',
  },
  {
    id: 'acoustic',
    kicker: 'طرب وشعر',
    title: 'أمسيات العود والشعر الخليجي',
    subtitle: 'مايكات مفتوحة وجودة صوت نقية على مدار الساعة',
    ctaLabel: 'جلسات الطرب',
    image: acousticBannerImg,
    accentHex: '#D4D7E2',
  },
];

export const RoomsHomeView: React.FC<{
  profile: UserProfile;
  activeRoomId: string | null;
  isActive?: boolean;
  onEnterRoom: (room: VoiceRoom) => void;
  onOpenUserProfile?: (uid: string) => void;
}> = ({ profile, activeRoomId, isActive = true, onEnterRoom, onOpenUserProfile }) => {
  const [mode, setMode] = useState<MainRoomMode>('popular');
  const [mySubTab, setMySubTab] = useState<MySubTab>('following');
  const [popSubTab, setPopSubTab] = useState<PopularSubTab>('suggested');

  const [selectedCategory, setSelectedCategory] = useState('الكل');
  const [categoryPickerOpen, setCategoryPickerOpen] = useState(false);

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [rooms, setRooms] = useState<VoiceRoom[]>(() => {
    return getCachedValue<VoiceRoom[]>('rooms_directory_v1', { allowStale: true }) ?? [];
  });
  const [loading, setLoading] = useState<boolean>(() => {
    const cached = getCachedValue<VoiceRoom[]>('rooms_directory_v1', { allowStale: true });
    return !cached || cached.length === 0;
  });
  const [error, setError] = useState(false);
  const [retryTick, setRetryTick] = useState(0);
  const [bannerIndex, setBannerIndex] = useState(0);

  const [recentIds, setRecentIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(`fff_recent_rooms_${profile.id}`);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState('Room عام');
  const [newAnnouncement, setNewAnnouncement] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newFeatured, setNewFeatured] = useState(true);
  const [creating, setCreating] = useState(false);

  const [passwordModalRoom, setPasswordModalRoom] = useState<VoiceRoom | null>(null);
  const [passwordInput, setPasswordInput] = useState('');
  const [joiningId, setJoiningId] = useState<string | null>(null);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [quickAdminOpen, setQuickAdminOpen] = useState(false);
  const canManageApp = isAppAdmin(profile, auth.currentUser?.email);
  const [personalCoverFailed, setPersonalCoverFailed] = useState(false);
  const [bannerPaused, setBannerPaused] = useState(false);
  const bannerTouchXRef = useRef<number | null>(null);

  const modeNavRef = useRef<HTMLDivElement | null>(null);
  const myRoomsBtnRef = useRef<HTMLButtonElement | null>(null);
  const popularBtnRef = useRef<HTMLButtonElement | null>(null);
  const [modeIndicator, setModeIndicator] = useState<{ left: number; width: number }>({
    left: 0,
    width: 0,
  });

  const { showToast } = useToast();

  useEffect(() => {
    if (bannerPaused || !isActive) return;
    const timer = window.setInterval(() => {
      setBannerIndex((prev) => (prev + 1) % BANNER_SLIDES.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [bannerPaused, isActive]);

  useLayoutEffect(() => {
    const syncIndicator = () => {
      const activeBtn = mode === 'my_rooms' ? myRoomsBtnRef.current : popularBtnRef.current;
      if (!activeBtn || !modeNavRef.current) return;
      const nextLeft = activeBtn.offsetLeft;
      const nextWidth = activeBtn.offsetWidth;
      setModeIndicator((prev) =>
        prev.left === nextLeft && prev.width === nextWidth
          ? prev
          : { left: nextLeft, width: nextWidth }
      );
    };
    syncIndicator();
    window.addEventListener('resize', syncIndicator);
    return () => window.removeEventListener('resize', syncIndicator);
  }, [mode]);

  useEffect(() => {
    if (!isActive) return;
    setLoading((prev) => (rooms.length > 0 ? false : prev));
    setError(false);
    const q = query(
      collection(db, 'voiceRooms'),
      where('isActive', '==', true),
      orderBy('memberCount', 'desc'),
      limit(25)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const rawList = snap.docs.map((d) => ({ ...(d.data() as VoiceRoom), id: d.id }));
        void deleteStarterRoomsIfOwned(rawList, profile.id);
        const list = rawList
          .filter((r) => !STARTER_ROOM_IDS.includes(r.id))
          .sort((a, b) => {
            const memberDiff = (b.memberCount || 0) - (a.memberCount || 0);
            if (memberDiff !== 0) return memberDiff;
            return tsMillis(b.createdAt) - tsMillis(a.createdAt);
          });
        setRooms(list);
        setCachedValue('rooms_directory_v1', list, 2 * 60 * 1000);
        setLoading(false);
      },
      (err) => {
        setError(true);
        setLoading(false);
        handleListenerErrorGracefully(err, OperationType.LIST, 'voiceRooms');
      }
    );
    return unsub;
  }, [profile.id, retryTick, isActive]);

  const myPersonalRoom = useMemo(
    () => rooms.find((r) => r.ownerId === profile.id) || null,
    [rooms, profile.id]
  );

  const personalCoverUrl = myPersonalRoom?.logoUrl || myPersonalRoom?.coverUrl || profile.avatarUrl;
  useEffect(() => {
    setPersonalCoverFailed(false);
  }, [personalCoverUrl]);

  const filteredRooms = useMemo(() => {
    let list = [...rooms];

    if (mode === 'my_rooms') {
      if (mySubTab === 'joined') {
        list = list.filter((r) => r.ownerId === profile.id || recentIds.includes(r.id));
      } else if (mySubTab === 'recent') {
        const orderMap = new Map(recentIds.map((id, i) => [id, i]));
        list = list
          .filter((r) => orderMap.has(r.id))
          .sort((a, b) => (orderMap.get(a.id) ?? 99) - (orderMap.get(b.id) ?? 99));
      }
    } else {
      list.sort((a, b) => {
        const diff = (b.memberCount || 0) - (a.memberCount || 0);
        if (diff !== 0) return diff;
        if (Boolean(b.isFeatured) !== Boolean(a.isFeatured)) return b.isFeatured ? 1 : -1;
        return tsMillis(b.createdAt) - tsMillis(a.createdAt);
      });
      if (popSubTab === 'events') {
        list = list.filter((r) => r.isFeatured || r.category.includes('فعال'));
      }
    }

    if (selectedCategory !== 'الكل') {
      list = list.filter((r) =>
        selectedCategory === 'Room عام'
          ? r.category === 'Room عام' || r.category === 'مجلس عام'
          : r.category === selectedCategory
      );
    }

    const q = searchText.trim().toLowerCase();
    if (q) {
      const idTerm = q.replace(/^id\s*:?\s*/i, '');
      list = list.filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          r.category.toLowerCase().includes(q) ||
          r.ownerName.toLowerCase().includes(q) ||
          r.announcement.toLowerCase().includes(q) ||
          (idTerm.length > 0 && formatShortRoomId(r.id).includes(idTerm))
      );
    }

    return list;
  }, [rooms, mode, mySubTab, popSubTab, selectedCategory, searchText, profile.id, recentIds]);

  const quickJoinTarget = useMemo(() => {
    const candidate =
      filteredRooms.find((r) => !r.isPrivate && (r.memberCount || 0) > 0 && r.id !== activeRoomId) ||
      filteredRooms.find((r) => !r.isPrivate && r.id !== activeRoomId) ||
      null;
    return candidate;
  }, [filteredRooms, activeRoomId]);

  const recordRecentRoom = (roomId: string) => {
    setRecentIds((prev) => {
      const next = [roomId, ...prev.filter((id) => id !== roomId)].slice(0, 15);
      try {
        localStorage.setItem(`fff_recent_rooms_${profile.id}`, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleOpenRoom = async (room: VoiceRoom, pw?: string) => {
    if (activeRoomId === room.id && !pw) {
      recordRecentRoom(room.id);
      onEnterRoom(room);
      return;
    }
    setJoiningId(room.id);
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
        recordRecentRoom(room.id);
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
      setJoiningId(null);
    }
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      showToast('أدخل اسم الغرفة أولاً.', 'error');
      return;
    }
    if (newPassword.trim() && (newPassword.trim().length < 4 || newPassword.trim().length > 12)) {
      showToast('كلمة مرور الغرفة يجب أن تكون بين 4 و 12 حرفاً.', 'error');
      return;
    }
    setCreating(true);
    try {
      const id = await createVoiceRoom({
        owner: profile,
        title: newTitle,
        category: newCategory,
        announcement: newAnnouncement,
        isFeatured: newFeatured,
        password: newPassword.trim() || undefined,
      });
      setCreateOpen(false);
      setNewTitle('');
      setNewAnnouncement('');
      setNewPassword('');
      showToast('تم إنشاء الغرفة بنجاح!', 'success');
      const created: VoiceRoom = {
        id,
        title: newTitle.trim(),
        category: newCategory,
        coverUrl: '',
        announcement: newAnnouncement.trim(),
        ownerId: profile.id,
        ownerName: profile.displayName,
        isActive: true,
        isFeatured: newFeatured,
        isPrivate: Boolean(newPassword.trim()),
        lockedSeats: [],
        memberCount: 0,
      };
      await handleOpenRoom(created);
    } catch (err) {
      showToast(describeRoomJoinError(err), 'error');
    } finally {
      setCreating(false);
    }
  };

  const hasActiveFilter = selectedCategory !== 'الكل' || searchText.trim().length > 0;

  const resetFilters = () => {
    setSelectedCategory('الكل');
    setSearchText('');
  };

  const sectionHeading = useMemo(() => {
    if (mode === 'my_rooms') {
      if (mySubTab === 'following') return 'غرفي والمتابعة';
      if (mySubTab === 'joined') return 'غرف انضممت إليها';
      return 'الغرف التي زرتها مؤخراً';
    }
    if (popSubTab === 'events') return 'الفعاليات المباشرة';
    return 'الغرف النشطة الآن';
  }, [mode, mySubTab, popSubTab]);

  const emptyStateCopy = useMemo(() => {
    if (searchText.trim() || selectedCategory !== 'الكل') {
      return {
        title: 'لا توجد غرف مطابقة للبحث أو التصنيف',
        hint: 'جرّب تغيير كلمات البحث أو إعادة ضبط الفلاتر لعرض جميع الغرف.',
      };
    }
    if (mode === 'my_rooms') {
      if (mySubTab === 'joined') {
        return {
          title: 'لم تنضم إلى أي غرفة بعد',
          hint: 'ادخل إلى إحدى الغرف أو أنشئ غرفتك الخاصة لتظهر هنا فوراً.',
        };
      }
      if (mySubTab === 'recent') {
        return {
          title: 'سجل الزيارات الأخيرة فارغ',
          hint: 'أي غرفة صوتية تزورها ستُحفظ هنا للوصول السريع لاحقاً.',
        };
      }
      return {
        title: 'لا توجد غرف نشطة في قائمة المتابعة',
        hint: 'تصفح تبويب «الأكثر» لاكتشاف غرف Room جديدة أو أنشئ غرفتك الآن.',
      };
    }
    if (popSubTab === 'events') {
      return {
        title: 'لا توجد فعاليات مباشرة حالياً',
        hint: 'تابع جدول الفعاليات أو أنشئ فعالية صوتية جديدة.',
      };
    }
    return {
      title: 'لا توجد غرف نشطة حالياً',
      hint: 'أنشئ غرفتك الصوتية الأولى وابدأ البث المباشر.',
    };
  }, [mode, mySubTab, popSubTab, searchText, selectedCategory]);

  const activeSlide = BANNER_SLIDES[bannerIndex] || BANNER_SLIDES[0];

  const handleBannerAction = (slide: RoomBannerSlide) => {
    if (slide.id === 'stage') {
      const hottest = [...rooms].sort((a, b) => (b.memberCount || 0) - (a.memberCount || 0))[0];
      if (hottest) {
        void handleOpenRoom(hottest);
      } else {
        setCreateOpen(true);
      }
      return;
    }
    if (slide.id === 'challenges') {
      setMode('popular');
      setPopSubTab('events');
      setSelectedCategory('الكل');
      return;
    }
    setMode('popular');
    setPopSubTab('suggested');
    setSelectedCategory('موسيقى وطرب');
  };

  const leadRooms = !searchText.trim() && filteredRooms.length > 4 ? filteredRooms.slice(0, 4) : filteredRooms;
  const restRooms = !searchText.trim() && filteredRooms.length > 4 ? filteredRooms.slice(4) : [];

  const renderShowcaseBanner = () => (
    <section
      onMouseEnter={() => setBannerPaused(true)}
      onMouseLeave={() => setBannerPaused(false)}
      onTouchStart={(e) => {
        setBannerPaused(true);
        bannerTouchXRef.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        const startX = bannerTouchXRef.current;
        bannerTouchXRef.current = null;
        setBannerPaused(false);
        if (startX === null) return;
        const dx = e.changedTouches[0].clientX - startX;
        if (Math.abs(dx) < 36) return;
        if (dx < 0) {
          setBannerIndex((prev) => (prev + 1) % BANNER_SLIDES.length);
        } else {
          setBannerIndex((prev) => (prev - 1 + BANNER_SLIDES.length) % BANNER_SLIDES.length);
        }
      }}
      className="relative rounded-[22px] overflow-hidden border border-white/[0.1] h-[132px] sm:h-[150px] bg-[#0B0C11] select-none shadow-[0_14px_34px_rgba(0,0,0,0.56),inset_0_1px_0_rgba(255,255,255,0.12)]"
    >
      {BANNER_SLIDES.map((slide, idx) => (
        <img
          key={slide.id}
          src={slide.image}
          alt={slide.title}
          loading={idx === 0 ? 'eager' : 'lazy'}
          decoding="async"
          referrerPolicy="no-referrer"
          className={`absolute inset-0 w-full h-full object-cover transition-all duration-700 ease-out ${
            bannerIndex === idx ? 'opacity-100 scale-[1.01]' : 'opacity-0 scale-105 pointer-events-none'
          }`}
        />
      ))}

      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-l from-[#09090D]/96 via-[#0C0D13]/82 to-[#09090D]/36"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-8 right-8 h-px bg-gradient-to-r from-transparent via-white/35 to-transparent"
      />

      <div className="relative z-10 h-full flex flex-col justify-between p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <span
              className="text-[11px] font-bold tracking-wide block"
              style={{ color: activeSlide.accentHex }}
            >
              {activeSlide.kicker}
            </span>
            <h2 className="font-display text-base sm:text-xl font-black text-white leading-snug text-balance truncate mt-0.5">
              {activeSlide.title}
            </h2>
            <p className="text-[11.5px] sm:text-xs text-[#AEB3C4] line-clamp-1 mt-0.5">
              {activeSlide.subtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => handleBannerAction(activeSlide)}
            className="min-h-[36px] sm:min-h-[38px] px-3.5 rounded-xl bg-white/12 hover:bg-white/20 backdrop-blur-md border border-white/18 text-xs font-extrabold text-white inline-flex items-center gap-1.5 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
          >
            <span>{activeSlide.ctaLabel}</span>
            <ChevronLeft className="w-3.5 h-3.5" style={{ color: activeSlide.accentHex }} />
          </button>

          <div className="flex items-center gap-1" role="tablist" aria-label="شرائح العروض">
            {BANNER_SLIDES.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setBannerIndex(idx)}
                aria-label={s.kicker}
                aria-selected={bannerIndex === idx}
                role="tab"
                className="min-w-[24px] min-h-[28px] flex items-center justify-center cursor-pointer"
              >
                <span
                  className="h-1.5 rounded-full transition-all duration-300"
                  style={{
                    width: bannerIndex === idx ? '20px' : '6px',
                    backgroundColor:
                      bannerIndex === idx ? activeSlide.accentHex : 'rgba(255,255,255,0.32)',
                  }}
                />
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );

  const subTabs =
    mode === 'popular'
      ? ([
          { id: 'suggested', label: 'الكل' },
          { id: 'events', label: 'فعاليات' },
        ] as const)
      : ([
          { id: 'following', label: 'المتابعة' },
          { id: 'joined', label: 'انضممت' },
          { id: 'recent', label: 'مؤخراً' },
        ] as const);

  return (
    <div className="min-h-screen bg-[#09090D] pb-[calc(7rem+env(safe-area-inset-bottom))] lg:pb-12">
      {/* 1. Compact Single-Row Sticky Header (<= 56px, Flagship Obsidian Glass) */}
      <header className="sticky top-0 z-30 bg-[#09090D]/90 backdrop-blur-xl border-b border-white/[0.07] pt-[env(safe-area-inset-top)]">
        <div className="max-w-6xl mx-auto px-4 h-[56px] flex items-center justify-between gap-3">
          <div ref={modeNavRef} className="relative flex items-center gap-6 h-full">
            <button
              ref={popularBtnRef}
              type="button"
              onClick={() => setMode('popular')}
              className={`min-h-[44px] px-1 font-display transition-colors cursor-pointer whitespace-nowrap flex items-center ${
                mode === 'popular'
                  ? 'text-[20px] font-black text-white'
                  : 'text-[16.5px] font-bold text-[#7A7E90] hover:text-white/85'
              }`}
            >
              الأكثر
            </button>
            <button
              ref={myRoomsBtnRef}
              type="button"
              onClick={() => setMode('my_rooms')}
              className={`min-h-[44px] px-1 font-display transition-colors cursor-pointer whitespace-nowrap flex items-center ${
                mode === 'my_rooms'
                  ? 'text-[20px] font-black text-white'
                  : 'text-[16.5px] font-bold text-[#7A7E90] hover:text-white/85'
              }`}
            >
              غرفي
            </button>
            <span
              aria-hidden="true"
              className="absolute bottom-0 left-0 h-[2.5px] rounded-full bg-white transition-all duration-300 ease-out pointer-events-none"
              style={{
                width: `${modeIndicator.width}px`,
                transform: `translateX(${modeIndicator.left}px)`,
              }}
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {canManageApp && (
              <button
                type="button"
                onClick={() => setQuickAdminOpen(true)}
                aria-label="أدوات الإدارة السريعة"
                title="أدوات الإدارة السريعة"
                className="w-[42px] h-[42px] rounded-2xl border border-[#E8D5A8]/28 bg-[#E8D5A8]/[0.08] text-[#E8D5A8] hover:bg-[#E8D5A8]/[0.15] flex items-center justify-center active:scale-95 transition-all cursor-pointer"
              >
                <ShieldCheck className="w-[18px] h-[18px]" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="بحث عن غرفة"
              className={`w-[42px] h-[42px] rounded-2xl border flex items-center justify-center active:scale-95 transition-all cursor-pointer ${
                searchOpen
                  ? 'bg-white/[0.14] border-white/[0.28] text-white'
                  : 'bg-white/[0.05] border-white/[0.09] text-white/85 hover:bg-white/[0.1]'
              }`}
            >
              <Search className="w-[18px] h-[18px]" />
            </button>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              aria-label="إنشاء غرفة"
              className="min-h-[42px] px-3.5 rounded-2xl bg-[#F4F4F7] hover:bg-white text-[#09090D] inline-flex items-center gap-1.5 text-xs font-black active:scale-95 transition-all cursor-pointer whitespace-nowrap shadow-[0_6px_18px_rgba(0,0,0,0.4)]"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">غرفة جديدة</span>
            </button>
          </div>
        </div>

        {/* Collapsible Animated Search Bar */}
        <div
          className={`grid transition-all duration-300 ease-out ${
            searchOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 pointer-events-none'
          }`}
        >
          <div className="overflow-hidden">
            <div className="max-w-6xl mx-auto px-4 pt-1 pb-3 space-y-2">
              <div className="relative">
                <Search className="w-4 h-4 text-[#8E92A4] absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="ابحث باسم الغرفة أو رقم الـ ID أو المضيف..."
                  className="w-full h-[46px] bg-[#12131A] border border-white/[0.1] focus:border-white/[0.3] rounded-2xl pr-11 pl-12 text-sm text-white placeholder:text-[#7A7E90] outline-none transition-all"
                />
                {searchText && (
                  <button
                    type="button"
                    onClick={() => setSearchText('')}
                    aria-label="مسح البحث"
                    className="absolute left-0.5 top-1/2 -translate-y-1/2 w-[44px] h-[44px] rounded-full text-[#8E92A4] hover:text-white flex items-center justify-center cursor-pointer"
                  >
                    <span className="w-6 h-6 rounded-full bg-white/[0.08] flex items-center justify-center">
                      <X className="w-3.5 h-3.5" />
                    </span>
                  </button>
                )}
              </div>
              <div className="flex items-center justify-between px-1 text-[11px] font-bold text-[#8E92A4] tabular-nums">
                <span>{formatNum(filteredRooms.length)} غرفة</span>
                {searchText.trim() && (
                  <span className="text-white">نتائج البحث الفوري</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 pt-4 space-y-4">
        {/* 2. Single Lightweight Filter & Category Strip */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          <div className="inline-flex items-center gap-1 p-1 rounded-2xl bg-[#111218] border border-white/[0.08] shrink-0">
            {subTabs.map((item) => {
              const active = mode === 'popular' ? popSubTab === item.id : mySubTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (mode === 'popular') {
                      setPopSubTab(item.id as PopularSubTab);
                    } else {
                      setMySubTab(item.id as MySubTab);
                    }
                  }}
                  className={`min-h-[36px] px-3.5 rounded-xl text-xs font-extrabold whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-white/[0.12] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]'
                      : 'text-[#8E92A4] hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setCategoryPickerOpen(true)}
            className={`min-h-[44px] px-3.5 rounded-2xl border inline-flex items-center gap-1.5 text-xs font-extrabold shrink-0 whitespace-nowrap active:scale-[0.98] transition-colors cursor-pointer ${
              selectedCategory !== 'الكل'
                ? 'bg-white/[0.12] border-white/[0.26] text-white'
                : 'bg-[#111218] border-white/[0.08] text-white/85 hover:border-white/[0.2]'
            }`}
          >
            <Filter className="w-3.5 h-3.5 shrink-0" />
            <span>{selectedCategory === 'الكل' ? 'التصنيف' : selectedCategory}</span>
          </button>

          <button
            type="button"
            onClick={() => setLeaderboardOpen(true)}
            aria-label="المتصدرين"
            className="min-h-[44px] px-3.5 rounded-2xl bg-[#111218] border border-[#E8D5A8]/[0.22] hover:border-[#E8D5A8]/[0.42] text-[#E8D5A8] inline-flex items-center gap-1.5 text-xs font-extrabold shrink-0 whitespace-nowrap active:scale-[0.98] transition-colors cursor-pointer"
          >
            <Trophy className="w-3.5 h-3.5 shrink-0" />
            <span>المتصدرين</span>
          </button>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="min-h-[44px] px-3 rounded-2xl bg-white/[0.06] border border-white/[0.11] hover:bg-white/[0.1] text-[#E4E4EC] inline-flex items-center gap-1.5 text-xs font-bold shrink-0 whitespace-nowrap active:scale-[0.98] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-white" />
              <span>مسح</span>
            </button>
          )}
        </div>

        {/* 3. Personal Room Quick Broadcast Card — Flagship Obsidian & Platinum */}
        {myPersonalRoom && (
          <button
            type="button"
            onClick={() => void handleOpenRoom(myPersonalRoom)}
            className="group relative overflow-hidden w-full rounded-[22px] p-3.5 sm:px-4 sm:py-4 bg-gradient-to-l from-[#171822] via-[#12131A] to-[#0E0F15] border border-white/[0.11] hover:border-white/[0.24] flex items-center justify-between gap-3 sm:gap-4 text-right shadow-[0_14px_32px_rgba(0,0,0,0.52),inset_0_1px_0_rgba(255,255,255,0.12)] active:scale-[0.988] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 transition-all duration-200 cursor-pointer"
          >
            {/* Subtle Ambient Cover Texture Faded Into Obsidian */}
            {personalCoverUrl && !personalCoverFailed && (
              <img
                src={personalCoverUrl}
                alt=""
                aria-hidden="true"
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => setPersonalCoverFailed(true)}
                className="pointer-events-none absolute inset-y-0 right-0 w-3/5 h-full object-cover opacity-[0.18] [mask-image:linear-gradient(to_left,black_15%,transparent_100%)] group-hover:opacity-[0.26] group-hover:scale-105 transition-all duration-300"
              />
            )}

            {/* Refined Top Champagne-Silver Hairline */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-6 right-6 h-px bg-gradient-to-r from-transparent via-[#E8D5A8]/55 to-transparent opacity-75 group-hover:opacity-100 transition-opacity"
            />

            {/* Room Identity Cluster */}
            <div className="relative z-10 flex items-center gap-3 sm:gap-3.5 min-w-0 flex-1">
              <div className="relative w-[54px] h-[54px] sm:w-[58px] sm:h-[58px] rounded-[18px] p-[1.5px] bg-gradient-to-b from-white/65 via-[#E8D5A8]/45 to-white/15 shadow-[0_8px_20px_rgba(0,0,0,0.52)] shrink-0 transition-transform duration-200 group-hover:scale-[1.03]">
                <div className="w-full h-full rounded-[16.5px] overflow-hidden bg-gradient-to-b from-[#1D1F2A] to-[#0B0C11] flex items-center justify-center">
                  {personalCoverUrl && !personalCoverFailed ? (
                    <img
                      src={personalCoverUrl}
                      alt={myPersonalRoom.title}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={() => setPersonalCoverFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <AudioLines className="w-6 h-6 text-[#F4F4F7]" />
                  )}
                </div>
                <span
                  aria-hidden="true"
                  className="absolute -bottom-1 -left-1 w-5 h-5 rounded-lg bg-[#09090D] border border-white/[0.22] text-[#E8D5A8] flex items-center justify-center shadow-[0_2px_8px_rgba(0,0,0,0.65)]"
                >
                  <Radio className="w-2.5 h-2.5" />
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#E8D5A8] tracking-wide leading-none">
                  <AudioLines className="w-3 h-3 shrink-0" />
                  <span>غرفتك الشخصية</span>
                </span>
                <p className="font-display font-black text-[15px] sm:text-base text-white truncate leading-snug mt-1">
                  {formatRoomDisplayTitle(myPersonalRoom.title)}
                </p>
                <p className="text-[11.5px] font-semibold text-[#9499AC] mt-0.5 truncate tabular-nums">
                  <span>ID {formatShortRoomId(myPersonalRoom.id)}</span>
                  <span className="mx-1.5 text-white/25" aria-hidden="true">·</span>
                  <span>{formatNum(myPersonalRoom.memberCount || 0)} متواجد</span>
                </p>
              </div>
            </div>

            {/* Primary Broadcast Action */}
            <span className="relative z-10 min-h-[42px] px-3.5 sm:px-4 rounded-[14px] bg-[#F4F4F7] group-hover:bg-white text-[#09090D] text-xs font-black inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap shadow-[0_8px_20px_rgba(0,0,0,0.42)] transition-all">
              <Radio className="w-3.5 h-3.5 shrink-0" />
              <span>ابدأ البث</span>
              <ChevronLeft className="w-3.5 h-3.5 shrink-0 transition-transform duration-200 group-hover:-translate-x-0.5" />
            </span>
          </button>
        )}

        {/* 4. Active Rooms Section — Clean Editorial Rhythm */}
        <section className="space-y-3.5 pt-1">
          <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-white/[0.07]">
            <div className="flex items-baseline gap-2 min-w-0">
              <h2 className="font-display text-[15px] sm:text-base font-black text-white truncate">
                {sectionHeading}
              </h2>
              <span className="text-xs font-bold text-[#8E93A6] tabular-nums shrink-0">
                <span aria-hidden="true" className="ml-1.5 opacity-45">·</span>
                {formatNum(filteredRooms.length)} غرفة
              </span>
            </div>

            {quickJoinTarget ? (
              <button
                type="button"
                disabled={joiningId !== null}
                onClick={() => void handleOpenRoom(quickJoinTarget)}
                className="min-h-[38px] px-3.5 rounded-xl bg-white/[0.06] border border-white/[0.12] text-[#F4F4F7] hover:border-white/[0.26] hover:bg-white/[0.1] text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all active:scale-[0.98] cursor-pointer disabled:opacity-60"
              >
                <Radio className="w-3.5 h-3.5 shrink-0 text-[#E8D5A8]" />
                <span>دخول سريع</span>
              </button>
            ) : !loading && !error ? (
              <span className="text-[11px] font-semibold text-[#7E859A] shrink-0">
                {mode === 'popular' ? 'مرتبة حسب التفاعل' : 'تحديث مباشر'}
              </span>
            ) : null}
          </div>

          {loading ? (
            <div
              role="status"
              aria-label="جاري تحميل الغرف"
              className="grid grid-cols-1 md:grid-cols-2 gap-3"
            >
              {Array.from({ length: 6 }).map((_, i) => (
                <SkeletonCard key={i} variant="room" />
              ))}
            </div>
          ) : error ? (
            <ErrorState
              title="تعذّر تحميل الغرف الصوتية"
              description="تحقق من اتصالك بالإنترنت ثم حاول مرة أخرى."
              onRetry={() => {
                setLoading(true);
                setRetryTick((t) => t + 1);
              }}
            />
          ) : filteredRooms.length === 0 ? (
            <div className="space-y-4">
              <div className="fff-tab-enter space-y-2.5">
                <EmptyState
                  icon={<AudioLines className="w-6 h-6" />}
                  title={emptyStateCopy.title}
                  description={emptyStateCopy.hint}
                  actionLabel="إنشاء غرفة جديدة"
                  onAction={() => setCreateOpen(true)}
                />
                {hasActiveFilter && (
                  <div className="flex justify-center">
                    <SecondaryButton variant="neutral" size="md" onClick={resetFilters}>
                      <RotateCcw className="w-4 h-4" />
                      <span>إعادة ضبط الفلاتر</span>
                    </SecondaryButton>
                  </div>
                )}
              </div>
              {renderShowcaseBanner()}
            </div>
          ) : (
            <div className="space-y-4 sm:space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-3.5">
                {leadRooms.map((room, idx) => (
                  <div
                    key={room.id}
                    className="fff-stagger"
                    style={{ animationDelay: `${Math.min(idx * 18, 90)}ms` }}
                  >
                    <RoomCard
                      room={room}
                      levelNum={roomLevelFor(room.roomXp, room.memberCount)}
                      isCurrent={activeRoomId === room.id}
                      disabled={joiningId === room.id}
                      onClick={() => void handleOpenRoom(room)}
                    />
                  </div>
                ))}
              </div>

              {!searchText.trim() && renderShowcaseBanner()}

              {restRooms.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-3.5">
                  {restRooms.map((room) => (
                    <RoomCard
                      key={room.id}
                      room={room}
                      levelNum={roomLevelFor(room.roomXp, room.memberCount)}
                      isCurrent={activeRoomId === room.id}
                      disabled={joiningId === room.id}
                      onClick={() => void handleOpenRoom(room)}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      </main>

      <PickerSheet
        open={categoryPickerOpen}
        onClose={() => setCategoryPickerOpen(false)}
        title="التصنيفات"
        subtitle="اختر تصنيف الغرف الصوتية"
        options={ROOM_CATEGORIES}
        selected={selectedCategory}
        onSelect={setSelectedCategory}
      />

      {/* 8. Create Room Modal with Live Simple Preview */}
      <BottomSheetModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="إنشاء غرفة صوتية جديدة"
        subtitle="جهّز غرفتك وادعُ الأصدقاء للبث المباشر"
      >
        <form onSubmit={handleCreateRoom} className="space-y-4">
          {/* Simple Live Preview Card */}
          <div className="rounded-2xl bg-[#12131A] border border-white/[0.1] p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-white/[0.06] border border-white/[0.12] flex items-center justify-center shrink-0 text-[#F4F4F7]">
                <AudioLines className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-white truncate">
                  {newTitle.trim() || 'اسم غرفتك سيظهر هنا'}
                </p>
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#9A9CAE] mt-0.5">
                  <span>{newCategory}</span>
                  {newPassword.trim() && (
                    <>
                      <span className="text-white/25">·</span>
                      <span className="inline-flex items-center gap-1 text-[#E8D5A8]">
                        <Lock className="w-3 h-3" />
                        <span>مقفلة</span>
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>
            <span className="text-[10px] font-bold text-[#7A7E90] shrink-0">
              معاينة
            </span>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#9A9CAE] mb-1.5">
              اسم الغرفة
            </label>
            <input
              type="text"
              maxLength={60}
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="مثال: رويال الرياض"
              className="w-full min-h-[48px] bg-[#13141C] border border-white/[0.1] focus:border-white/[0.32] rounded-2xl px-4 text-sm text-white placeholder:text-[#7E8094] outline-none transition-colors"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#9A9CAE] mb-2">
              التصنيف
            </label>
            <div className="flex flex-wrap gap-2">
              {ROOM_CATEGORIES.filter((c) => c !== 'الكل').map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setNewCategory(cat)}
                  className={`min-h-[44px] px-4 rounded-2xl text-xs font-extrabold transition-all active:scale-[0.98] cursor-pointer ${
                    newCategory === cat
                      ? 'bg-[#F4F4F7] text-[#09090D] shadow-[0_6px_16px_rgba(0,0,0,0.4)]'
                      : 'bg-[#13141C] border border-white/[0.08] text-[#9A9CAE] hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#9A9CAE] mb-1.5">
              وصف الغرفة
            </label>
            <textarea
              maxLength={300}
              rows={2}
              value={newAnnouncement}
              onChange={(e) => setNewAnnouncement(e.target.value)}
              placeholder="مرحباً بالجميع..."
              className="w-full bg-[#13141C] border border-white/[0.1] focus:border-white/[0.32] rounded-2xl p-3.5 text-sm text-white placeholder:text-[#7E8094] outline-none resize-none transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#9A9CAE] mb-1.5">
              كلمة مرور الغرفة (اختياري — 4 إلى 12 حرفاً)
            </label>
            <input
              type="password"
              maxLength={12}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="اتركه فارغاً لغرفة عامة"
              className="w-full min-h-[48px] bg-[#13141C] border border-white/[0.1] focus:border-white/[0.32] rounded-2xl px-4 text-sm text-white placeholder:text-[#7E8094] outline-none transition-colors"
            />
          </div>

          <label className="min-h-[48px] flex items-center justify-between bg-[#13141C] border border-white/[0.08] rounded-2xl px-4 py-3 cursor-pointer">
            <span className="text-sm font-bold text-white">
              إبراز في تبويب «الأكثر»
            </span>
            <input
              type="checkbox"
              checked={newFeatured}
              onChange={(e) => setNewFeatured(e.target.checked)}
              className="w-5 h-5 accent-[#E8D5A8]"
            />
          </label>

          <div className="grid grid-cols-3 gap-3 pt-1">
            <SecondaryButton variant="neutral" className="min-h-[48px]" onClick={() => setCreateOpen(false)}>
              إلغاء
            </SecondaryButton>
            <GoldButton type="submit" size="lg" disabled={creating} className="col-span-2 min-h-[48px]">
              {creating ? 'جاري الإنشاء...' : 'إنشاء ودخول الغرفة'}
            </GoldButton>
          </div>
        </form>
      </BottomSheetModal>

      {/* Private Room Password Modal */}
      <BottomSheetModal
        open={Boolean(passwordModalRoom)}
        onClose={() => {
          setPasswordModalRoom(null);
          setPasswordInput('');
        }}
        title="غرفة مقفلة بكلمة مرور"
        footer={
          <div className="grid grid-cols-2 gap-3">
            <SecondaryButton
              variant="neutral"
              className="min-h-[48px]"
              onClick={() => {
                setPasswordModalRoom(null);
                setPasswordInput('');
              }}
            >
              إلغاء
            </SecondaryButton>
            <GoldButton
              className="min-h-[48px]"
              disabled={!passwordInput.trim() || joiningId !== null}
              onClick={() => {
                if (passwordModalRoom) void handleOpenRoom(passwordModalRoom, passwordInput);
              }}
            >
              {joiningId ? 'جاري التحقق...' : 'دخول الغرفة'}
            </GoldButton>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="rounded-2xl bg-[#13141C] border border-white/[0.08] p-3.5 flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-[#E8D5A8]/14 text-[#E8D5A8] flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" />
            </span>
            <p className="text-sm text-[#A1A3B4]">
              أدخل كلمة مرور غرفة{' '}
              <strong className="text-white">{passwordModalRoom?.title}</strong>
            </p>
          </div>
          <input
            type="password"
            maxLength={12}
            value={passwordInput}
            onChange={(e) => setPasswordInput(e.target.value)}
            placeholder="أدخل كلمة المرور..."
            className="w-full min-h-[48px] bg-[#13141C] border border-white/[0.1] focus:border-white/[0.32] rounded-2xl px-4 text-sm text-white placeholder:text-[#7E8094] outline-none transition-colors"
          />
        </div>
      </BottomSheetModal>

      <LeaderboardModal
        open={leaderboardOpen}
        onClose={() => setLeaderboardOpen(false)}
        onSelectUser={onOpenUserProfile}
        onSelectRoom={(r) => void handleOpenRoom(r)}
      />

      {canManageApp && (
        <QuickAdminControlsSheet
          open={quickAdminOpen}
          onClose={() => setQuickAdminOpen(false)}
          actor={profile}
          initialMode="rooms"
        />
      )}
    </div>
  );
};
