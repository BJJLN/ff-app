import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import {
  AlertTriangle,
  AudioLines,
  Bell,
  Castle,
  Compass,
  Crown,
  MessageCircle,
  Radio,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
  X,
} from 'lucide-react';
import {
  OperationType,
  auth,
  db,
  handleListenerErrorGracefully,
  isQuotaExceededError,
  notifyQuotaExceeded,
} from './firebase';
import { hapticSelection } from './utils/haptics';
import {
  claimAllGiftsToWallet,
  describeRoomJoinError,
  ensurePersonalRoom,
  ensureUserInitialized,
  joinRoom,
  leaveRoom,
  markNotificationRead,
} from './services/firestoreService';
import {
  AppNotification,
  Conversation,
  UserBlock,
  UserProfile,
  VoiceRoom,
  WalletData,
  formatNum,
  isAppAdmin,
  tsMillis,
  vipLevelFor,
} from './types/app';
import { StudioBassIntro } from './components/ui/StudioBassIntro';
import { AuthGate } from './components/auth/AuthGate';
import { ExploreView } from './components/explore/ExploreView';
import { MomentsView } from './components/explore/MomentsView';
import {
  BottomSheetModal,
  ErrorBoundary,
  GoldAvatar,
  GoldButton,
  SecondaryButton,
  ToastProvider,
  VipBadge,
  VipUsername,
  useToast,
} from './components/ui/LuxUI';
import { GlobalTapFeedback } from './components/ui/GlobalTapFeedback';
import { OfflineIndicator, PWAInstallBanner, PWAInstallButton } from './components/ui/PWAInstallButton';
import {
  AccountSuspendedScreen,
  ActiveWarningAlertOverlay,
} from './components/safety/AccountSafetyOverlays';
import { ThemeProvider } from './context/ThemeContext';

const CHUNK_RELOAD_KEY = 'fff_chunk_reload_v1';

function isDynamicImportFailure(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  return /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Loading chunk \d+ failed|Unable to preload CSS/i.test(
    msg
  );
}

function lazyWithRetry<T extends React.ComponentType<any>>(
  factory: () => Promise<{ default: T }>
): React.LazyExoticComponent<T> {
  return lazy(async () => {
    const delays = [350, 900];
    let lastError: unknown;
    for (let attempt = 0; attempt <= delays.length; attempt += 1) {
      try {
        const mod = await factory();
        try {
          sessionStorage.removeItem(CHUNK_RELOAD_KEY);
        } catch {
          // Ignore storage restrictions
        }
        return mod;
      } catch (err) {
        lastError = err;
        if (!isDynamicImportFailure(err) || attempt === delays.length) {
          break;
        }
        await new Promise((resolve) => window.setTimeout(resolve, delays[attempt]));
      }
    }

    if (isDynamicImportFailure(lastError) && typeof window !== 'undefined') {
      let alreadyReloaded = false;
      try {
        alreadyReloaded = sessionStorage.getItem(CHUNK_RELOAD_KEY) === '1';
        if (!alreadyReloaded) {
          sessionStorage.setItem(CHUNK_RELOAD_KEY, '1');
        }
      } catch {
        alreadyReloaded = true;
      }
      if (!alreadyReloaded) {
        window.location.reload();
        return new Promise<{ default: T }>(() => {});
      }
    }

    throw lastError;
  });
}

const MessagesView = lazyWithRetry(() =>
  import('./components/messages/MessagesView').then((m) => ({ default: m.MessagesView }))
);
const MeView = lazyWithRetry(() =>
  import('./components/profile/MeView').then((m) => ({ default: m.MeView }))
);
const UserProfileModal = lazyWithRetry(() =>
  import('./components/profile/UserProfileModal').then((m) => ({ default: m.UserProfileModal }))
);
const RoomsHomeView = lazyWithRetry(() =>
  import('./components/rooms/RoomsHomeView').then((m) => ({ default: m.RoomsHomeView }))
);
const VoiceRoomModal = lazyWithRetry(() =>
  import('./components/rooms/VoiceRoomModal').then((m) => ({ default: m.VoiceRoomModal }))
);
const AdminPanelModal = lazyWithRetry(() =>
  import('./components/admin/AdminPanelModal').then((m) => ({ default: m.AdminPanelModal }))
);

const LazyTabFallback: React.FC = () => (
  <div className="min-h-screen bg-[#0B0B0D] flex flex-col items-center justify-center gap-3 px-6">
    <div className="w-11 h-11 rounded-2xl lux-surface-elevated flex items-center justify-center shadow-[0_0_24px_rgba(161,161,170,0.12)]">
      <div className="w-5 h-5 rounded-full border-2 border-white/15 border-t-[#D4D4D8] animate-spin" />
    </div>
  </div>
);

type MainTab = 'messages' | 'explore' | 'moments' | 'rooms' | 'me';

const AppContent: React.FC = () => {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [wallet, setWallet] = useState<WalletData | null>(null);
  const [blockedList, setBlockedList] = useState<UserBlock[]>([]);
  const [unreadNotifCount, setUnreadNotifCount] = useState(0);
  const [unclaimedGiftCount, setUnclaimedGiftCount] = useState(0);
  const [pendingUnclaimedGiftIds, setPendingUnclaimedGiftIds] = useState<string[]>([]);
  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const [profileWaitTimedOut, setProfileWaitTimedOut] = useState(false);

  const [tab, setTab] = useState<MainTab>('explore');
  const [visitedTabs, setVisitedTabs] = useState<MainTab[]>(['explore']);
  const [unreadDmCount, setUnreadDmCount] = useState(0);
  const [liveDmAlert, setLiveDmAlert] = useState<{
    convId: string;
    partnerId: string;
    partnerName: string;
    partnerAvatar: string;
    preview: string;
  } | null>(null);
  const [activeRoom, setActiveRoom] = useState<VoiceRoom | null>(null);
  const [roomMinimized, setRoomMinimized] = useState(false);
  const [pendingDeepLinkRoom, setPendingDeepLinkRoom] = useState<VoiceRoom | null>(null);
  const [deepLinkPassword, setDeepLinkPassword] = useState('');
  const [joiningDeepLink, setJoiningDeepLink] = useState(false);

  const [inspectUserId, setInspectUserId] = useState<string | null>(null);
  const [adminOpen, setAdminOpen] = useState(false);
  const [pendingConv, setPendingConv] = useState<{ id: string; partnerName: string } | null>(null);
  const [openingMyRoom, setOpeningMyRoom] = useState(false);
  const [liveNotif, setLiveNotif] = useState<AppNotification | null>(null);
  const seenNotifIdsRef = useRef<Set<string> | null>(null);
  const liveNotifTimerRef = useRef<number | null>(null);
  const liveDmTimerRef = useRef<number | null>(null);
  const seenConvUpdatesRef = useRef<Map<string, number> | null>(null);
  const latestConvsRef = useRef<Conversation[]>([]);
  const activeDmConvIdRef = useRef<string | null>(null);
  const blockedIdsRef = useRef<Set<string>>(new Set());
  const tabRef = useRef<MainTab>('explore');
  tabRef.current = tab;
  const tabScrollPositionsRef = useRef<Partial<Record<MainTab, number>>>({});
  const autoClaimingGiftsRef = useRef(false);
  const attemptedAutoClaimGiftIdsRef = useRef<Set<string>>(new Set());

  const { showToast } = useToast();

  // Keep every visited primary tab mounted for instant switching without re-mounting trees
  useEffect(() => {
    setVisitedTabs((prev) => (prev.includes(tab) ? prev : [...prev, tab]));
  }, [tab]);

  // Track which DM conversation is actively viewed so live DM banners don't interrupt an open chat
  useEffect(() => {
    const handleActiveChatChange = (e: Event) => {
      const detail = (e as CustomEvent<{ convId?: string | null }>).detail;
      activeDmConvIdRef.current = detail?.convId ?? null;
    };
    window.addEventListener('fff:dm-active-chat', handleActiveChatChange);
    return () => window.removeEventListener('fff:dm-active-chat', handleActiveChatChange);
  }, []);

  // Listen for Firestore quota exhaustion events so the UI degrades smoothly instead of hanging
  useEffect(() => {
    const handleQuota = () => setQuotaExceeded(true);
    window.addEventListener('fff:firestore-quota-exceeded', handleQuota);
    return () => window.removeEventListener('fff:firestore-quota-exceeded', handleQuota);
  }, []);

  // Stop infinite spinner if profile cannot load quickly (e.g. quota exceeded or offline)
  useEffect(() => {
    if (!authReady || !user || profile) {
      setProfileWaitTimedOut(false);
      return;
    }
    const id = window.setTimeout(() => setProfileWaitTimedOut(true), 6000);
    return () => window.clearTimeout(id);
  }, [authReady, user, profile]);

  // Capture ?room= immediately on load so it survives login/guest sign-in flow
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const rawRoomId = (params.get('room') || '').trim();
    if (!rawRoomId) return;
    if (/^[a-zA-Z0-9_-]{1,128}$/.test(rawRoomId)) {
      try {
        sessionStorage.setItem('fff_pending_room_id', rawRoomId);
      } catch {
        // ignore storage restrictions
      }
    }
    params.delete('room');
    const cleanQuery = params.toString();
    const cleanUrl = `${window.location.pathname}${cleanQuery ? `?${cleanQuery}` : ''}${window.location.hash}`;
    window.history.replaceState({}, '', cleanUrl);
  }, []);

  // Auth Readiness Gate
  useEffect(() => {
    let active = true;
    try {
      localStorage.removeItem('fff_guest_profile');
      localStorage.removeItem('fff_guest_wallet');
    } catch {
      // ignore
    }

    const unsub = onAuthStateChanged(auth, async (u) => {
      if (!active) return;
      setUser(u);
      if (u) {
        // Hydrate cached profile immediately so returning users never hang on quota/network hiccups
        try {
          const cachedRaw = localStorage.getItem(`fff_cached_profile_${u.uid}`);
          if (cachedRaw) {
            const parsed = JSON.parse(cachedRaw) as UserProfile;
            if (parsed && parsed.id === u.uid) {
              setProfile((prev) => prev || parsed);
            }
          }
        } catch {
          // ignore cache parse errors
        }
        try {
          await ensureUserInitialized(u);
        } catch (err) {
          if (isQuotaExceededError(err)) {
            notifyQuotaExceeded();
          } else {
            window.setTimeout(() => {
              if (!active || !auth.currentUser) return;
              void auth.currentUser
                .getIdToken(true)
                .then(() => ensureUserInitialized(auth.currentUser!))
                .catch((retryErr) => {
                  if (isQuotaExceededError(retryErr)) {
                    notifyQuotaExceeded();
                    return;
                  }
                  showToast('تعذر تهيئة الحساب مؤقتاً، تأكد من الاتصال بالإنترنت.', 'error');
                });
            }, 1500);
          }
        }
      } else {
        setProfile(null);
        setWallet(null);
        setBlockedList([]);
        setUnreadNotifCount(0);
        setUnreadDmCount(0);
        setUnclaimedGiftCount(0);
        setPendingUnclaimedGiftIds([]);
        attemptedAutoClaimGiftIdsRef.current.clear();
        setLiveNotif(null);
        setLiveDmAlert(null);
        seenNotifIdsRef.current = null;
        seenConvUpdatesRef.current = null;
        latestConvsRef.current = [];
        activeDmConvIdRef.current = null;
        setActiveRoom(null);
      }
      if (active) setAuthReady(true);
    });
    return () => {
      active = false;
      unsub();
    };
  }, [showToast]);

  // Recover user initialization automatically if client started offline
  useEffect(() => {
    if (!authReady || !user || profile) return;
    const handleOnline = () => {
      void ensureUserInitialized(user).catch(() => {});
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [authReady, user, profile]);

  // Live Profile, Wallet, Blocks & Unread Counters
  useEffect(() => {
    if (!authReady || !user) return;
    const uid = user.uid;

    const unsubProfile = onSnapshot(
      doc(db, 'profiles', uid),
      (snap) => {
        if (snap.exists()) {
          const fresh = snap.data() as UserProfile;
          setProfile(fresh);
          setQuotaExceeded(false);
          try {
            localStorage.setItem(`fff_cached_profile_${uid}`, JSON.stringify(fresh));
          } catch {
            // ignore storage quota
          }
        }
      },
      (err) => {
        handleListenerErrorGracefully(err, OperationType.GET, `profiles/${uid}`);
      }
    );

    const unsubWallet = onSnapshot(
      doc(db, 'wallets', uid),
      (snap) => {
        if (snap.exists()) setWallet(snap.data() as WalletData);
      },
      (err) => {
        handleListenerErrorGracefully(err, OperationType.GET, `wallets/${uid}`);
      }
    );

    const unsubBlocks = onSnapshot(
      query(collection(db, 'userBlocks'), where('blockerId', '==', uid), limit(40)),
      (snap) => {
        setBlockedList(snap.docs.map((d) => ({ ...(d.data() as Omit<UserBlock, 'id'>), id: d.id })));
      },
      (err) => {
        handleListenerErrorGracefully(err, OperationType.LIST, 'userBlocks');
      }
    );

    const unsubNotifs = onSnapshot(
      query(
        collection(db, 'notifications'),
        where('userId', '==', uid),
        where('isRead', '==', false),
        limit(20)
      ),
      (snap) => {
        setUnreadNotifCount(snap.size);
        const docs = snap.docs.map((d) => ({
          ...(d.data() as Omit<AppNotification, 'id'>),
          id: d.id,
        }));
        if (seenNotifIdsRef.current === null) {
          seenNotifIdsRef.current = new Set(docs.map((n) => n.id));
          return;
        }
        const seen = seenNotifIdsRef.current;
        const fresh = docs.filter((n) => !seen.has(n.id));
        docs.forEach((n) => seen.add(n.id));
        if (fresh.length === 0) return;

        const newest = fresh[0];
        setLiveNotif(newest);
        if (liveNotifTimerRef.current) {
          window.clearTimeout(liveNotifTimerRef.current);
        }
        liveNotifTimerRef.current = window.setTimeout(() => {
          setLiveNotif((cur) => (cur?.id === newest.id ? null : cur));
        }, 5500);

        try {
          if (
            document.hidden &&
            typeof Notification !== 'undefined' &&
            Notification.permission === 'granted' &&
            localStorage.getItem('fff_browser_notifs_enabled') === 'true'
          ) {
            new Notification(newest.title, {
              body: newest.body,
              tag: newest.id,
            });
          }
        } catch {
          // ignore browser notification failures
        }
      },
      () => {
        // non-blocking counter
      }
    );

    const unsubGifts = onSnapshot(
      query(
        collection(db, 'gifts'),
        where('recipientId', '==', uid),
        where('claimed', '==', false),
        limit(15)
      ),
      (snap) => {
        setUnclaimedGiftCount(snap.size);
        setPendingUnclaimedGiftIds(snap.empty ? [] : snap.docs.map((d) => d.id));
      },
      () => {
        // non-blocking counter
      }
    );

    const readDmMap = (): Record<string, number> => {
      try {
        const raw = localStorage.getItem(`fff_dm_read_${uid}`);
        return raw ? (JSON.parse(raw) as Record<string, number>) : {};
      } catch {
        return {};
      }
    };

    const readDmMutedMap = (): Record<string, boolean> => {
      try {
        const raw = localStorage.getItem(`fff_dm_muted_${uid}`);
        return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
      } catch {
        return {};
      }
    };

    const recomputeUnreadDms = (convs: Conversation[]) => {
      const readMap = readDmMap();
      let count = 0;
      for (const c of convs) {
        const partnerId = c.userA === uid ? c.userB : c.userA;
        if (blockedIdsRef.current.has(partnerId)) continue;
        const updatedMs = tsMillis(c.updatedAt);
        const readMs = readMap[c.id] || 0;
        if (c.lastMessage && c.lastSenderId && c.lastSenderId !== uid && updatedMs > readMs) {
          count += 1;
        }
      }
      setUnreadDmCount(count);
    };

    const handleDmReadSync = () => {
      recomputeUnreadDms(latestConvsRef.current);
    };
    window.addEventListener('fff:dm-read-updated', handleDmReadSync);

    const unsubConvs = onSnapshot(
      query(
        collection(db, 'conversations'),
        where('participants', 'array-contains', uid),
        orderBy('updatedAt', 'desc'),
        limit(20)
      ),
      (snap) => {
        const convs = snap.docs.map((d) => ({
          ...(d.data() as Omit<Conversation, 'id'>),
          id: d.id,
        }));
        latestConvsRef.current = convs;
        recomputeUnreadDms(convs);

        if (seenConvUpdatesRef.current === null) {
          const initMap = new Map<string, number>();
          convs.forEach((c) => initMap.set(c.id, tsMillis(c.updatedAt)));
          seenConvUpdatesRef.current = initMap;
          return;
        }

        const prevMap = seenConvUpdatesRef.current;
        const mutedMap = readDmMutedMap();
        const readMap = readDmMap();
        let freshIncoming: Conversation | null = null;

        for (const c of convs) {
          const updatedMs = tsMillis(c.updatedAt);
          const prevMs = prevMap.get(c.id) || 0;
          prevMap.set(c.id, Math.max(prevMs, updatedMs));

          if (updatedMs <= prevMs) continue;
          if (!c.lastMessage || !c.lastSenderId || c.lastSenderId === uid) continue;

          const partnerId = c.userA === uid ? c.userB : c.userA;
          if (blockedIdsRef.current.has(partnerId)) continue;
          if (mutedMap[c.id]) continue;
          if (updatedMs <= (readMap[c.id] || 0)) continue;

          const viewingSameChat =
            tabRef.current === 'messages' && activeDmConvIdRef.current === c.id;
          if (!viewingSameChat && !freshIncoming) {
            freshIncoming = c;
          }
        }

        if (freshIncoming) {
          const isA = freshIncoming.userA === uid;
          const partnerId = isA ? freshIncoming.userB : freshIncoming.userA;
          const partnerName = isA ? freshIncoming.userBName : freshIncoming.userAName;
          const partnerAvatar = isA ? freshIncoming.userBAvatar : freshIncoming.userAAvatar;

          setLiveDmAlert({
            convId: freshIncoming.id,
            partnerId,
            partnerName,
            partnerAvatar,
            preview: freshIncoming.lastMessage,
          });
          if (liveDmTimerRef.current) {
            window.clearTimeout(liveDmTimerRef.current);
          }
          liveDmTimerRef.current = window.setTimeout(() => {
            setLiveDmAlert((cur) => (cur?.convId === freshIncoming?.id ? null : cur));
          }, 5200);

          try {
            if (
              document.hidden &&
              typeof Notification !== 'undefined' &&
              Notification.permission === 'granted' &&
              localStorage.getItem('fff_browser_notifs_enabled') === 'true'
            ) {
              new Notification(`رسالة خاصة من ${partnerName}`, {
                body: freshIncoming.lastMessage,
                tag: `dm_${freshIncoming.id}`,
              });
            }
          } catch {
            // ignore browser notification errors
          }
        }
      },
      () => {
        // non-blocking DM listener
      }
    );

    return () => {
      window.removeEventListener('fff:dm-read-updated', handleDmReadSync);
      unsubProfile();
      unsubWallet();
      unsubBlocks();
      unsubNotifs();
      unsubGifts();
      unsubConvs();
      if (liveNotifTimerRef.current) {
        window.clearTimeout(liveNotifTimerRef.current);
        liveNotifTimerRef.current = null;
      }
      if (liveDmTimerRef.current) {
        window.clearTimeout(liveDmTimerRef.current);
        liveDmTimerRef.current = null;
      }
    };
  }, [authReady, user]);

  const hasWallet = Boolean(wallet);
  // Automatically deposit any legacy/fallback unclaimed gifts once the user's wallet doc exists
  useEffect(() => {
    if (!authReady || !user || !hasWallet || pendingUnclaimedGiftIds.length === 0 || autoClaimingGiftsRef.current) {
      return;
    }
    const unattemptedIds = pendingUnclaimedGiftIds.filter(
      (id) => !attemptedAutoClaimGiftIdsRef.current.has(id)
    );
    if (unattemptedIds.length === 0) return;
    unattemptedIds.forEach((id) => attemptedAutoClaimGiftIdsRef.current.add(id));

    let active = true;
    autoClaimingGiftsRef.current = true;
    void claimAllGiftsToWallet(unattemptedIds, user.uid)
      .catch(() => {
        // Non-blocking: avoid infinite retry storms on transient errors
      })
      .finally(() => {
        if (active) {
          autoClaimingGiftsRef.current = false;
        }
      });
    return () => {
      active = false;
      autoClaimingGiftsRef.current = false;
    };
  }, [authReady, user, hasWallet, pendingUnclaimedGiftIds]);

  const blockedIds = useMemo(() => {
    const set = new Set(blockedList.map((b) => b.blockedId));
    blockedIdsRef.current = set;
    return set;
  }, [blockedList]);
  const unreadTotal = unreadDmCount + unreadNotifCount + unclaimedGiftCount;

  // Idle background prefetch of secondary views & room modal so navigation is instantaneous
  useEffect(() => {
    if (!profile) return;
    const prefetch = () => {
      void import('./components/rooms/RoomsHomeView').catch(() => undefined);
      void import('./components/messages/MessagesView').catch(() => undefined);
      void import('./components/profile/MeView').catch(() => undefined);
      void import('./components/profile/UserProfileModal').catch(() => undefined);
    };
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === 'function') {
      const id = w.requestIdleCallback(prefetch, { timeout: 2200 });
      return () => w.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(prefetch, 1200);
    return () => window.clearTimeout(timer);
  }, [profile]);

  const handleEnterRoom = useCallback(
    (room: VoiceRoom) => {
      if (activeRoom && activeRoom.id !== room.id && profile) {
        void leaveRoom(activeRoom.id, profile.id).catch(() => {
          // Non-blocking cleanup for previously minimized room
        });
      }
      setActiveRoom(room);
      setRoomMinimized(false);
    },
    [activeRoom, profile]
  );

  const deepLinkHandledRef = useRef(false);
  useEffect(() => {
    if (!profile || deepLinkHandledRef.current || typeof window === 'undefined') return;
    let targetRoomId = '';
    try {
      targetRoomId = (sessionStorage.getItem('fff_pending_room_id') || '').trim();
      if (targetRoomId) sessionStorage.removeItem('fff_pending_room_id');
    } catch {
      // ignore
    }
    if (!targetRoomId) {
      const params = new URLSearchParams(window.location.search);
      targetRoomId = (params.get('room') || '').trim();
    }
    if (!targetRoomId || !/^[a-zA-Z0-9_-]{1,128}$/.test(targetRoomId)) return;
    deepLinkHandledRef.current = true;

    void (async () => {
      try {
        const snap = await getDoc(doc(db, 'voiceRooms', targetRoomId));
        if (!snap.exists()) {
          showToast('الغرفة المطلوبة غير موجودة أو أُغلقت.', 'error');
          return;
        }
        const roomData = { ...(snap.data() as Omit<VoiceRoom, 'id'>), id: snap.id };
        if (roomData.isPrivate && roomData.ownerId !== profile.id) {
          setDeepLinkPassword('');
          setPendingDeepLinkRoom(roomData);
          return;
        }
        const status = await joinRoom({
          roomId: roomData.id,
          profile,
          isPrivate: roomData.isPrivate,
          ownerId: roomData.ownerId,
        });
        if (status === 'ok') {
          setActiveRoom(roomData);
          setRoomMinimized(false);
        } else if (status === 'banned') {
          showToast('أنت محظور من دخول هذه الغرفة.', 'error');
        } else if (status === 'wrong_password') {
          setDeepLinkPassword('');
          setPendingDeepLinkRoom(roomData);
        } else {
          showToast('تعذر الدخول إلى الغرفة.', 'error');
        }
      } catch (err) {
        showToast(describeRoomJoinError(err), 'error');
      }
    })();
  }, [profile, showToast]);

  const handleJoinDeepLinkWithPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingDeepLinkRoom || !profile) return;
    const pin = deepLinkPassword.trim();
    if (!pin) {
      showToast('أدخل كلمة مرور الغرفة.', 'error');
      return;
    }
    setJoiningDeepLink(true);
    try {
      const status = await joinRoom({
        roomId: pendingDeepLinkRoom.id,
        profile,
        password: pin,
        isPrivate: true,
        ownerId: pendingDeepLinkRoom.ownerId,
      });
      if (status === 'ok') {
        setActiveRoom(pendingDeepLinkRoom);
        setRoomMinimized(false);
        setPendingDeepLinkRoom(null);
        setDeepLinkPassword('');
      } else if (status === 'banned') {
        showToast('أنت محظور من دخول هذه الغرفة.', 'error');
        setPendingDeepLinkRoom(null);
      } else if (status === 'wrong_password' || status === 'password_required') {
        showToast('كلمة المرور غير صحيحة.', 'error');
      } else if (status === 'too_many_attempts') {
        showToast('تم قفل المحاولات مؤقتاً لكثرة الأخطاء.', 'error');
      } else {
        showToast('تعذر الدخول إلى الغرفة.', 'error');
      }
    } catch (err) {
      showToast(describeRoomJoinError(err), 'error');
    } finally {
      setJoiningDeepLink(false);
    }
  };

  const handleCenterAction = useCallback(async () => {
    if (activeRoom && roomMinimized) {
      setRoomMinimized(false);
      return;
    }
    if (!profile || openingMyRoom) return;
    setOpeningMyRoom(true);
    try {
      const room = await ensurePersonalRoom(profile);
      const status = await joinRoom({
        roomId: room.id,
        profile,
        isPrivate: room.isPrivate,
        ownerId: room.ownerId,
      });
      if (status === 'ok') {
        handleEnterRoom(room);
      } else if (status === 'banned') {
        showToast('أنت محظور من دخول هذه الغرفة.', 'error');
      } else {
        showToast('تعذر فتح غرفتك حالياً.', 'error');
      }
    } catch (err) {
      showToast(describeRoomJoinError(err), 'error');
    } finally {
      setOpeningMyRoom(false);
    }
  }, [activeRoom, roomMinimized, profile, openingMyRoom, handleEnterRoom, showToast]);

  const handleOpenConversation = useCallback((conversationId: string, partnerName: string) => {
    setLiveDmAlert(null);
    setPendingConv({ id: conversationId, partnerName });
    setRoomMinimized(true);
    setTab('messages');
  }, []);

  const handleOpenRoomById = useCallback(
    async (roomId: string) => {
      if (!profile || !roomId) return;
      try {
        const snap = await getDoc(doc(db, 'voiceRooms', roomId));
        if (!snap.exists()) {
          showToast('الغرفة لم تعد موجودة.', 'error');
          return;
        }
        const room = { ...(snap.data() as Omit<VoiceRoom, 'id'>), id: snap.id };
        const status = await joinRoom({
          roomId: room.id,
          profile,
          isPrivate: room.isPrivate,
          ownerId: room.ownerId,
        });
        if (status === 'ok') {
          handleEnterRoom(room);
        } else if (status === 'password_required') {
          setPendingDeepLinkRoom(room);
          setDeepLinkPassword('');
        } else if (status === 'banned') {
          showToast('أنت محظور من دخول هذه الغرفة.', 'error');
        } else {
          showToast('تعذر الدخول إلى الغرفة حالياً.', 'error');
        }
      } catch (err) {
        showToast(describeRoomJoinError(err), 'error');
      }
    },
    [profile, handleEnterRoom, showToast]
  );

  const handleSelectTab = useCallback(
    (nextTab: MainTab) => {
      hapticSelection();
      if (nextTab === tab) {
        if (typeof window !== 'undefined') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        return;
      }
      if (typeof window !== 'undefined') {
        tabScrollPositionsRef.current[tab] = window.scrollY;
      }
      setTab(nextTab);
      if (typeof window !== 'undefined') {
        const targetY = tabScrollPositionsRef.current[nextTab] ?? 0;
        window.requestAnimationFrame(() => {
          window.scrollTo({ top: targetY, behavior: 'auto' });
        });
      }
    },
    [tab]
  );

  const handleOpenUserProfile = useCallback((uid: string) => {
    setInspectUserId(uid);
  }, []);

  const handleCloseUserProfile = useCallback(() => {
    setInspectUserId(null);
  }, []);

  const handleClearExternalConversation = useCallback(() => {
    setPendingConv(null);
  }, []);

  const handleMinimizeActiveRoom = useCallback(() => {
    setRoomMinimized(true);
  }, []);

  const handleRestoreActiveRoom = useCallback(() => {
    setRoomMinimized(false);
  }, []);

  const handleRoomSync = useCallback((updatedRoom: VoiceRoom) => {
    setActiveRoom((prev) => (prev && prev.id === updatedRoom.id ? updatedRoom : prev));
  }, []);

  const handleCloseActiveRoom = useCallback(() => {
    setActiveRoom(null);
    setRoomMinimized(false);
  }, []);

  const handleCloseAdmin = useCallback(() => {
    setAdminOpen(false);
  }, []);

  const handleCloseDeepLinkModal = useCallback(() => {
    setPendingDeepLinkRoom(null);
  }, []);

  const handleTriggerOpenRoomById = useCallback(
    (rid: string) => {
      void handleOpenRoomById(rid);
    },
    [handleOpenRoomById]
  );

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#0B0B0D] flex flex-col items-center justify-center gap-4 px-6 text-center">
        <div className="relative">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -inset-3 rounded-full bg-gradient-to-tr from-[#F5B82E]/25 via-[#2DD4BF]/20 to-transparent blur-xl lux-center-orb-ring"
          />
          <div className="relative w-16 h-16 rounded-[20px] overflow-hidden ring-1 ring-white/20 shadow-[0_12px_32px_rgba(0,0,0,0.45)]">
            <img
              src="/pwa-192x192.png"
              alt="FFF"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
        <div className="space-y-1">
          <p className="font-display text-lg font-black tracking-widest lux-gold-text">FFF</p>
          <p className="text-xs font-bold text-[#5C6070] dark:text-[#9A9CAE]">جاري تجهيز تجربتك الصوتية...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthGate />;
  }

  if (!profile) {
    const showRecovery = quotaExceeded || profileWaitTimedOut;
    return (
      <div className="min-h-screen bg-[#0B0B0D] flex flex-col items-center justify-center gap-4 px-6 text-center">
        <div
          className={`relative w-16 h-16 rounded-[20px] overflow-hidden ring-1 ring-white/20 shadow-[0_12px_32px_rgba(0,0,0,0.45)] ${
            showRecovery ? '' : 'animate-pulse'
          }`}
        >
          <img
            src="/pwa-192x192.png"
            alt="FFF"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
        {showRecovery ? (
          <div className="max-w-sm space-y-3">
            <p className="text-sm font-black text-[#E8E8EC]">
              {quotaExceeded
                ? 'تم الوصول للحد اليومي المجاني لقاعدة البيانات'
                : 'تعذر تحميل بيانات حسابك مؤقتاً'}
            </p>
            <p className="text-xs text-[#9A9AA6] leading-relaxed">
              {quotaExceeded
                ? 'تُعاد الحصة المجانية تلقائياً منتصف الليل بتوقيت المحيط الهادئ (PST). يرجى المحاولة بعد قليل.'
                : 'تأكد من اتصال الإنترنت ثم أعد المحاولة لتحديث البيانات.'}
            </p>
            <div className="flex items-center justify-center gap-2 pt-1">
              <GoldButton size="sm" onClick={() => window.location.reload()}>
                إعادة المحاولة
              </GoldButton>
            </div>
          </div>
        ) : (
          <div className="space-y-1.5">
            <p className="text-sm font-extrabold text-[#15161D] dark:text-white">
              جاري إعداد ملفك الشخصي ومحفظتك...
            </p>
            <div className="w-40 h-1.5 mx-auto rounded-full fff-skeleton" />
          </div>
        )}
      </div>
    );
  }

  if (profile.isBanned) {
    return <AccountSuspendedScreen profile={profile} />;
  }

  const myVip = vipLevelFor(profile.vipPoints);
  const canManageApp = isAppAdmin(profile, user?.email || auth.currentUser?.email);

  return (
    <div className="min-h-screen overflow-x-clip bg-[#0B0B0D] text-[#E8E8EC] flex">
      {/* Desktop Sidebar Navigation Rail */}
      <aside className="hidden lg:flex flex-col justify-between w-64 shrink-0 bg-[linear-gradient(180deg,rgba(19,19,22,0.98)_0%,rgba(11,11,13,0.99)_100%)] backdrop-blur-2xl border-l border-white/[0.07] shadow-[inset_1px_0_0_rgba(255,255,255,0.04)] sticky top-0 h-screen p-5">
        <div className="space-y-6">
          <div className="flex items-center gap-3 px-2">
            <div className="w-11 h-11 rounded-[14px] overflow-hidden ring-1 ring-black/10 dark:ring-white/15 shadow-[0_6px_20px_rgba(0,0,0,0.3)] shrink-0">
              <img
                src="/pwa-192x192.png"
                alt="FFF"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <span className="font-display text-2xl font-black tracking-widest lux-gold-text block leading-none">
                FFF
              </span>
              <span className="text-[11px] font-semibold text-[#5C6070] dark:text-[#8E90A4]">
                المدينة الصوتية والألعاب
              </span>
            </div>
          </div>

          <nav className="space-y-1.5" aria-label="القائمة الرئيسية">
            <SidebarItem
              active={tab === 'rooms'}
              icon={<AudioLines className="w-5 h-5" />}
              label="الغرف"
              onClick={() => handleSelectTab('rooms')}
            />
            <SidebarItem
              active={tab === 'explore'}
              icon={<Compass className="w-5 h-5" />}
              label="استكشاف"
              onClick={() => handleSelectTab('explore')}
            />
            <SidebarItem
              active={tab === 'moments'}
              icon={<Sparkles className="w-5 h-5" />}
              label="لحظاتي"
              onClick={() => handleSelectTab('moments')}
            />
            <SidebarItem
              active={tab === 'messages'}
              icon={<MessageCircle className="w-5 h-5" />}
              label="الرسائل"
              badge={unreadTotal > 0 ? unreadTotal : undefined}
              onClick={() => handleSelectTab('messages')}
            />
            <SidebarItem
              active={tab === 'me'}
              icon={<UserIcon className="w-5 h-5" />}
              label="حسابي"
              onClick={() => handleSelectTab('me')}
            />
            {canManageApp && (
              <SidebarItem
                active={adminOpen}
                icon={<ShieldCheck className="w-5 h-5 text-[#F5B82E]" />}
                label="لوحة الإدارة"
                onClick={() => setAdminOpen(true)}
              />
            )}
          </nav>

          <button
            type="button"
            onClick={() => void handleCenterAction()}
            className="w-full min-h-[48px] rounded-2xl lux-teal-gradient text-black font-black text-sm inline-flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(45,212,191,0.3),inset_0_1px_0_rgba(255,255,255,0.55)] hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer"
          >
            <Castle className="w-5 h-5" />
            <span>{activeRoom && roomMinimized ? 'العودة للغرفة' : 'دخول غرفتي'}</span>
          </button>
        </div>

        <div className="space-y-3">
          <PWAInstallButton variant="sidebar" />
          {/* User Summary Footer */}
          <button
            type="button"
            onClick={() => handleSelectTab('me')}
            className="w-full lux-surface lux-card-interactive rounded-2xl p-3 flex items-center gap-3 text-right hover:border-[#2DD4BF]/40 cursor-pointer"
          >
            <GoldAvatar
              url={profile.avatarUrl}
              name={profile.displayName}
              size="sm"
              frameId={profile.activeFrameId}
              vipLevel={myVip}
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <VipUsername
                  name={profile.displayName}
                  vipLevel={myVip}
                  className="font-bold text-xs"
                />
                <VipBadge level={myVip} size="sm" />
              </div>
              <p className="text-[11px] text-[#B47709] dark:text-[#F5B82E] font-bold tabular-nums mt-0.5">
                {formatNum(wallet?.balance ?? 0)} عملة
              </p>
            </div>
          </button>
        </div>
      </aside>

      {/* Main Content Area: mount-once visited tab cache eliminates re-mount lag & preserves listeners */}
      <div className="flex-1 min-w-0">
        {quotaExceeded && (
          <div className="sticky top-0 z-40 bg-[#1B1813]/95 backdrop-blur-md border-b border-[#D4A24C]/35 px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
            <p className="text-[#F3D27A] font-bold leading-snug">
              تم بلوغ الحد اليومي لقاعدة البيانات — نعرض البيانات المحفوظة مؤقتاً حتى التصفير التلقائي (00:00 PST).
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="shrink-0 px-3 py-1 rounded-lg bg-[#F3D27A]/15 border border-[#F3D27A]/40 text-[#FFF6DA] font-extrabold cursor-pointer hover:bg-[#F3D27A]/25 whitespace-nowrap"
            >
              تحديث
            </button>
          </div>
        )}
        <ActiveWarningAlertOverlay profile={profile} />
        {!activeRoom && <PWAInstallBanner />}
        {visitedTabs.includes('explore') && (
          <div className={tab === 'explore' ? 'lux-page-enter' : 'hidden'} aria-hidden={tab !== 'explore'}>
            <ExploreView
              profile={profile}
              wallet={wallet}
              blockedIds={blockedIds}
              isActive={tab === 'explore'}
              onEnterRoom={handleEnterRoom}
              onOpenUserProfile={handleOpenUserProfile}
              onOpenConversation={handleOpenConversation}
            />
          </div>
        )}
        {visitedTabs.includes('moments') && (
          <div className={tab === 'moments' ? 'lux-page-enter' : 'hidden'} aria-hidden={tab !== 'moments'}>
            <MomentsView
              profile={profile}
              wallet={wallet}
              blockedIds={blockedIds}
              isActive={tab === 'moments'}
              activeRoom={
                activeRoom
                  ? {
                      id: activeRoom.id,
                      title: activeRoom.title,
                      category: activeRoom.category,
                      coverUrl: activeRoom.coverUrl,
                      memberCount: activeRoom.memberCount,
                    }
                  : null
              }
              onOpenUserProfile={handleOpenUserProfile}
              onOpenConversation={handleOpenConversation}
              onOpenRoomById={handleTriggerOpenRoomById}
            />
          </div>
        )}
        {visitedTabs.includes('rooms') && (
          <div className={tab === 'rooms' ? 'lux-page-enter' : 'hidden'} aria-hidden={tab !== 'rooms'}>
            <Suspense fallback={<LazyTabFallback />}>
              <RoomsHomeView
                profile={profile}
                activeRoomId={activeRoom?.id || null}
                isActive={tab === 'rooms'}
                onEnterRoom={handleEnterRoom}
                onOpenUserProfile={handleOpenUserProfile}
              />
            </Suspense>
          </div>
        )}
        {visitedTabs.includes('messages') && (
          <div className={tab === 'messages' ? 'lux-page-enter' : 'hidden'} aria-hidden={tab !== 'messages'}>
            <Suspense fallback={<LazyTabFallback />}>
              <MessagesView
                profile={profile}
                wallet={wallet}
                blockedIds={blockedIds}
                isActive={tab === 'messages'}
                externalConversation={pendingConv}
                activeRoom={
                  activeRoom
                    ? {
                        id: activeRoom.id,
                        title: activeRoom.title,
                        category: activeRoom.category,
                        coverUrl: activeRoom.coverUrl,
                        memberCount: activeRoom.memberCount,
                      }
                    : null
                }
                onClearExternalConversation={handleClearExternalConversation}
                onOpenUserProfile={handleOpenUserProfile}
                onOpenRoomById={handleTriggerOpenRoomById}
              />
            </Suspense>
          </div>
        )}
        {visitedTabs.includes('me') && (
          <div className={tab === 'me' ? 'lux-page-enter' : 'hidden'} aria-hidden={tab !== 'me'}>
            <Suspense fallback={<LazyTabFallback />}>
              <MeView
                profile={profile}
                wallet={wallet}
                blockedList={blockedList}
                isActive={tab === 'me'}
                onOpenConversation={handleOpenConversation}
                onOpenUserProfile={handleOpenUserProfile}
              />
            </Suspense>
          </div>
        )}
      </div>

      {/* Mobile 5-Item Bottom Bar — RTL Thumb-Zone Royal Glass */}
      <nav
        aria-label="التنقل السفلي"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 ios-gpu bg-[linear-gradient(180deg,rgba(18,18,21,0.9)_0%,rgba(10,10,12,0.97)_100%)] backdrop-blur-2xl backdrop-saturate-140 border-t border-white/[0.075] shadow-[0_-10px_32px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.06)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] select-none"
      >
        <div className="h-[66px] grid grid-cols-5 items-center relative">
          <BottomTabBtn
            active={tab === 'rooms'}
            icon={<AudioLines className="w-5 h-5" />}
            label="الغرف"
            onClick={() => handleSelectTab('rooms')}
          />
          <BottomTabBtn
            active={tab === 'explore' || tab === 'moments'}
            icon={<Compass className="w-5 h-5" />}
            label="استكشاف"
            onClick={() => handleSelectTab('explore')}
          />

          {/* Center Raised Royal Emblem Button */}
          <div className="flex flex-col items-center justify-center">
            <button
              type="button"
              onClick={() => void handleCenterAction()}
              aria-label={activeRoom && roomMinimized ? 'العودة للغرفة' : 'غرفتي'}
              disabled={openingMyRoom}
              className="group relative -mt-3.5 min-w-[48px] min-h-[48px] w-[52px] h-[52px] rounded-full p-[2px] bg-gradient-to-tr from-[#2DD4BF] via-[#F5B82E] to-[#FB7185] shadow-[0_8px_22px_rgba(45,212,191,0.28),0_0_18px_rgba(245,184,46,0.24)] hover:brightness-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B82E] transition-all cursor-pointer disabled:opacity-70"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -inset-1 rounded-full bg-gradient-to-tr from-[#2DD4BF]/35 via-[#F5B82E]/30 to-[#FB7185]/35 blur-md lux-center-orb-ring"
              />
              <div className="relative z-10 w-full h-full rounded-full bg-gradient-to-b from-[#232328] to-[#0D0D10] shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] flex items-center justify-center">
                <Castle className="w-[23px] h-[23px] text-[#F3DBA2] drop-shadow-[0_1px_6px_rgba(229,185,92,0.42)] group-active:scale-95 transition-transform" />
                {activeRoom && (
                  <span className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-[#2DD4BF] border-2 border-[#0D0D10] animate-pulse" />
                )}
              </div>
            </button>
            <span className="text-[10px] font-extrabold text-[#B47709] dark:text-[#F5DE9A] mt-0.5 leading-none">
              {activeRoom && roomMinimized ? 'مباشر' : 'غرفتي'}
            </span>
          </div>

          <BottomTabBtn
            active={tab === 'messages'}
            icon={<MessageCircle className="w-5 h-5" />}
            label="الرسائل"
            badge={unreadTotal > 0 ? unreadTotal : undefined}
            onClick={() => handleSelectTab('messages')}
          />
          <BottomTabBtn
            active={tab === 'me'}
            icon={<UserIcon className="w-5 h-5" />}
            label="حسابي"
            onClick={() => handleSelectTab('me')}
          />
        </div>
      </nav>

      {/* Active Voice Room Overlay */}
      {activeRoom && (
        <Suspense fallback={<LazyTabFallback />}>
          <VoiceRoomModal
            key={activeRoom.id}
            room={activeRoom}
            profile={profile}
            wallet={wallet}
            minimized={roomMinimized}
            onMinimize={handleMinimizeActiveRoom}
            onRestore={handleRestoreActiveRoom}
            onRoomSync={handleRoomSync}
            onClose={handleCloseActiveRoom}
            onOpenUserProfile={handleOpenUserProfile}
          />
        </Suspense>
      )}

      {/* Inspect Any User's Public Profile */}
      {inspectUserId && (
        <Suspense fallback={null}>
          <UserProfileModal
            targetUserId={inspectUserId}
            me={profile}
            wallet={wallet}
            onClose={handleCloseUserProfile}
            onOpenConversation={handleOpenConversation}
            onEnterRoom={handleEnterRoom}
            onOpenOtherProfile={handleOpenUserProfile}
          />
        </Suspense>
      )}

      {canManageApp && adminOpen && (
        <Suspense fallback={null}>
          <AdminPanelModal
            open={adminOpen}
            onClose={handleCloseAdmin}
            actor={profile}
            onOpenUserProfile={handleOpenUserProfile}
          />
        </Suspense>
      )}

      {liveDmAlert && !liveNotif && (
        <div className="fixed top-[calc(env(safe-area-inset-top)+12px)] left-3 right-3 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 sm:w-full sm:max-w-md z-[60] pointer-events-none">
          <div
            role="button"
            tabIndex={0}
            onClick={() => handleOpenConversation(liveDmAlert.convId, liveDmAlert.partnerName)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleOpenConversation(liveDmAlert.convId, liveDmAlert.partnerName);
              }
            }}
            className="pointer-events-auto rounded-2xl p-2.5 pr-3 bg-[#13131C]/95 backdrop-blur-2xl border border-[#2DD4BF]/40 text-white shadow-[0_16px_42px_rgba(0,0,0,0.56),inset_0_1px_0_rgba(255,255,255,0.12)] flex items-center gap-3 cursor-pointer animate-[sheetSlideUp_0.22s_cubic-bezier(0.16,1,0.3,1)]"
          >
            <GoldAvatar url={liveDmAlert.partnerAvatar} name={liveDmAlert.partnerName} size="sm" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#2DD4BF] shrink-0" />
                <p className="text-xs font-extrabold truncate">{liveDmAlert.partnerName}</p>
              </div>
              <p className="text-[11.5px] text-white/80 truncate mt-0.5">{liveDmAlert.preview}</p>
            </div>
            <span className="px-3 py-1.5 rounded-xl bg-[#2DD4BF]/18 border border-[#2DD4BF]/35 text-[#5EEAD4] text-[11px] font-black shrink-0">
              رد
            </span>
            <button
              type="button"
              aria-label="إغلاق تنبيه الرسالة"
              onClick={(e) => {
                e.stopPropagation();
                setLiveDmAlert(null);
              }}
              className="min-w-[44px] min-h-[44px] rounded-xl text-white/70 hover:text-white hover:bg-white/10 active:scale-95 flex items-center justify-center shrink-0 transition-all cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {liveNotif && (
        <div className="fixed top-[calc(env(safe-area-inset-top)+12px)] left-3 right-3 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 sm:w-full sm:max-w-md z-[60] pointer-events-none">
          <div
            role="button"
            tabIndex={0}
            onClick={() => {
              const target = liveNotif;
              setLiveNotif(null);
              void markNotificationRead(target.id);
              if (target.roomId) {
                void handleOpenRoomById(target.roomId);
              } else if (target.senderId) {
                setInspectUserId(target.senderId);
              } else {
                setTab('messages');
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                const target = liveNotif;
                setLiveNotif(null);
                void markNotificationRead(target.id);
                if (target.roomId) {
                  void handleOpenRoomById(target.roomId);
                } else {
                  setTab('messages');
                }
              }
            }}
            className={`pointer-events-auto rounded-2xl p-2.5 pr-3.5 backdrop-blur-2xl border shadow-[0_16px_42px_rgba(0,0,0,0.56),inset_0_1px_0_rgba(255,255,255,0.1)] flex items-center gap-3 cursor-pointer animate-[sheetSlideUp_0.22s_cubic-bezier(0.16,1,0.3,1)] ${
              liveNotif.severity === 'critical' || liveNotif.type === 'security'
                ? 'bg-[#281218]/95 border-[#FB7185]/50 text-white'
                : liveNotif.type === 'warning'
                ? 'bg-[#261E11]/95 border-[#F5B82E]/45 text-white'
                : 'bg-[#13131C]/95 border-[#2DD4BF]/38 text-white'
            }`}
          >
            <span
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                liveNotif.severity === 'critical' || liveNotif.type === 'security'
                  ? 'bg-[#E5484D]/25 text-[#FB7185]'
                  : liveNotif.type === 'warning'
                  ? 'bg-[#F5B82E]/22 text-[#FDE68A]'
                  : liveNotif.type === 'room'
                  ? 'bg-[#38BDF8]/20 text-[#7DD3FC]'
                  : 'bg-[#2DD4BF]/20 text-[#5EEAD4]'
              }`}
            >
              {liveNotif.severity === 'critical' || liveNotif.type === 'security' ? (
                <ShieldAlert className="w-4 h-4" />
              ) : liveNotif.type === 'warning' ? (
                <AlertTriangle className="w-4 h-4" />
              ) : liveNotif.type === 'room' ? (
                <Radio className="w-4 h-4" />
              ) : (
                <Bell className="w-4 h-4" />
              )}
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-extrabold truncate">{liveNotif.title}</p>
              <p className="text-[11px] text-white/80 line-clamp-2 mt-0.5 leading-relaxed">
                {liveNotif.body}
              </p>
            </div>
            <button
              type="button"
              aria-label="إغلاق التنبيه"
              onClick={(e) => {
                e.stopPropagation();
                setLiveNotif(null);
              }}
              className="min-w-[44px] min-h-[44px] rounded-xl text-white/70 hover:text-white hover:bg-white/10 active:scale-95 flex items-center justify-center shrink-0 transition-all cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <BottomSheetModal
        open={Boolean(pendingDeepLinkRoom)}
        onClose={handleCloseDeepLinkModal}
        title={`دخول غرفة خاصة: ${pendingDeepLinkRoom?.title || ''}`}
      >
        <form onSubmit={(e) => void handleJoinDeepLinkWithPassword(e)} className="space-y-4">
          <p className="text-xs text-[#5C6070] dark:text-[#9A9AA6]">
            هذه الغرفة محمية بكلمة مرور. أدخل الرمز للدخول مباشرة.
          </p>
          <input
            type="password"
            maxLength={12}
            autoFocus
            value={deepLinkPassword}
            onChange={(e) => setDeepLinkPassword(e.target.value)}
            placeholder="كلمة مرور الغرفة"
            className="w-full min-h-[44px] bg-black/[0.04] dark:bg-[#1F1F26] border border-black/[0.1] dark:border-white/10 rounded-2xl px-4 text-sm text-[#15161D] dark:text-white outline-none"
          />
          <div className="grid grid-cols-2 gap-2.5">
            <SecondaryButton variant="neutral" size="lg" onClick={() => setPendingDeepLinkRoom(null)}>
              إلغاء
            </SecondaryButton>
            <GoldButton type="submit" size="lg" disabled={joiningDeepLink}>
              {joiningDeepLink ? 'جاري الدخول...' : 'دخول الغرفة'}
            </GoldButton>
          </div>
        </form>
      </BottomSheetModal>
    </div>
  );
};

const SidebarItem: React.FC<{
  active: boolean;
  icon: React.ReactNode;
  label: string;
  badge?: number;
  onClick: () => void;
}> = React.memo(({ active, icon, label, badge, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    aria-current={active ? 'page' : undefined}
    className={`w-full min-h-[46px] px-4 rounded-2xl flex items-center justify-between font-bold text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2DD4BF]/70 active:scale-[0.97] transition-all duration-200 ease-out cursor-pointer ${
      active
        ? 'bg-gradient-to-l from-[#0D9488]/16 via-[#F5B82E]/[0.08] to-transparent dark:from-[#2DD4BF]/18 dark:via-[#F5B82E]/[0.08] dark:to-transparent text-[#0F766E] dark:text-[#5EEAD4] border border-[#0D9488]/30 dark:border-[#2DD4BF]/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] dark:shadow-[inset_0_1px_0_rgba(94,234,212,0.18)]'
        : 'text-[#5C6070] hover:text-[#15161D] hover:bg-black/[0.04] dark:text-[#9A9CAE] dark:hover:text-white dark:hover:bg-white/[0.05] border border-transparent'
    }`}
  >
    <div className="flex items-center gap-3">
      <span
        className={`transition-transform duration-200 ease-out ${
          active ? 'text-[#0D9488] dark:text-[#2DD4BF] scale-110' : ''
        }`}
      >
        {icon}
      </span>
      <span>{label}</span>
    </div>
    {badge !== undefined && badge > 0 && (
      <span className="px-2 py-0.5 rounded-full bg-[#E5484D] text-white text-[11px] font-black tabular-nums shadow-[0_2px_8px_rgba(229,72,77,0.4)]">
        {badge > 99 ? '99+' : badge}
      </span>
    )}
  </button>
));

const BottomTabBtn: React.FC<{
  active: boolean;
  icon: React.ReactNode;
  label: string;
  badge?: number;
  onClick: () => void;
}> = React.memo(({ active, icon, label, badge, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    aria-current={active ? 'page' : undefined}
    className={`relative min-w-[44px] min-h-[48px] h-full flex flex-col items-center justify-center gap-0.5 focus-visible:outline-none focus-visible:text-[#0D9488] dark:focus-visible:text-[#2DD4BF] active:scale-[0.92] transition-all duration-200 ease-out cursor-pointer ${
      active
        ? 'text-[#0D9488] dark:text-[#2DD4BF]'
        : 'text-[#6E7282] hover:text-[#15161D] dark:text-[#8E90A4] dark:hover:text-[#E4E4F0]'
    }`}
  >
    <div
      className={`relative px-3 py-1 rounded-2xl transition-all duration-200 ease-out ${
        active
          ? 'ios-icon-pop scale-105 bg-[#0D9488]/10 dark:bg-gradient-to-tr dark:from-[#2DD4BF]/16 dark:to-[#F5B82E]/12'
          : 'scale-100'
      }`}
    >
      {icon}
      {badge !== undefined && badge > 0 && (
        <span className="absolute -top-0.5 left-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#E5484D] text-white text-[9.5px] font-black flex items-center justify-center tabular-nums shadow-[0_2px_8px_rgba(229,72,77,0.48)] ring-2 ring-[#0E0E11]">
          {badge > 99 ? '99+' : badge}
        </span>
      )}
    </div>
    <span
      className={`text-[10.5px] font-extrabold leading-none transition-colors duration-200 ${
        active ? 'text-[#0F766E] dark:text-[#F5DE9A]' : ''
      }`}
    >
      {label}
    </span>
    <span
      aria-hidden="true"
      className={`h-[2.5px] rounded-full bg-gradient-to-r from-[#2DD4BF] via-[#F5B82E] to-[#2DD4BF] transition-all duration-300 ios-spring ${
        active
          ? 'w-5 opacity-100 mt-0.5 shadow-[0_0_10px_rgba(245,184,46,0.5)]'
          : 'w-0 opacity-0'
      }`}
    />
  </button>
));

export function App() {
  const [showIntro, setShowIntro] = useState(true);
  const handleIntroDone = useCallback(() => setShowIntro(false), []);

  return (
    <ErrorBoundary>
      <ThemeProvider>
        <ToastProvider>
          <GlobalTapFeedback />
          <OfflineIndicator />
          {showIntro && <StudioBassIntro onDone={handleIntroDone} />}
          <AppContent />
        </ToastProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
