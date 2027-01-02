import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  DocumentData,
  QueryDocumentSnapshot,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  startAfter,
  where,
} from 'firebase/firestore';
import { OperationType, db, handleListenerErrorGracefully } from '../../firebase';
import {
  claimAllGiftsToWallet,
  claimGiftToWallet,
  getOrCreateConversation,
  markConversationReadRemote,
} from '../../services/firestoreService';
import type { InviteRoomOption } from './ChatRichCards';
import {
  AppNotification,
  Conversation,
  DirectMessage,
  Friendship,
  GiftRecord,
  UserProfile,
  WalletData,
  formatNum,
  formatTimeAgo,
  tsMillis,
  vipColors,
  vipLevelFor,
} from '../../types/app';
import { VipBadge, VipUsername, useToast } from '../ui/LuxUI';
import { DirectChatPanel } from './DirectChatPanel';
import {
  GiftsInboxPanel,
  NewChatModal,
  NotificationsPanel,
} from './MessagesSubPanels';

type ActivePanel =
  | { kind: 'notifications' }
  | { kind: 'gifts' }
  | {
      kind: 'chat';
      id: string;
      partnerId: string;
      partnerName: string;
      partnerAvatar: string;
    };

/* ---------------- Inline SVG Icons (No External Libraries) ---------------- */

const SvgNewChat: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
    <path d="M12 8v6" />
    <path d="M9 11h6" />
  </svg>
);

const SvgSearch: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </svg>
);

const SvgClose: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </svg>
);

const SvgBell: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
    <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
  </svg>
);

const SvgGift: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <rect x="3" y="8" width="18" height="4" rx="1" />
    <path d="M12 8v13" />
    <path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" />
    <path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5" />
  </svg>
);

const SvgCheck: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M20 6 9 17l-5-5" />
  </svg>
);

const SvgDoubleCheck: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M18 6 7 17l-5-5" />
    <path d="m22 10-7.5 7.5L13 16" />
  </svg>
);

const SvgPin: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M12 17v5" />
    <path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z" />
  </svg>
);

const SvgMute: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M10.27 5.27A6 6 0 0 1 18 11c0 2.57.76 4.44 1.48 5.6" />
    <path d="M6.26 6.26A6 6 0 0 0 6 8c0 7-3 9-3 9h14" />
    <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    <path d="m2 2 20 20" />
  </svg>
);

const SvgTrash: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M3 6h18" />
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
    <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
  </svg>
);

const SvgMessagesEmpty: React.FC<{ className?: string }> = ({ className = 'w-8 h-8' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    <path d="M8 10h8" />
    <path d="M8 14h5" />
  </svg>
);

const SvgSparkles: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3L12 3z" />
  </svg>
);

function hueForName(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 360;
  }
  return hash;
}

/* ---------------- Main Component ---------------- */

export const MessagesView: React.FC<{
  profile: UserProfile;
  wallet: WalletData | null;
  blockedIds: Set<string>;
  isActive?: boolean;
  externalConversation: { id: string; partnerName: string } | null;
  activeRoom?: InviteRoomOption | null;
  onClearExternalConversation: () => void;
  onOpenUserProfile: (uid: string) => void;
  onOpenRoomById?: (roomId: string) => void;
}> = ({
  profile,
  wallet,
  blockedIds,
  isActive = true,
  externalConversation,
  activeRoom = null,
  onClearExternalConversation,
  onOpenUserProfile,
  onOpenRoomById,
}) => {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [receivedGifts, setReceivedGifts] = useState<GiftRecord[]>([]);
  const [sentGifts, setSentGifts] = useState<GiftRecord[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [friendIds, setFriendIds] = useState<Set<string>>(new Set());
  const [partnerProfiles, setPartnerProfiles] = useState<
    Record<string, { vipPoints: number; activeFrameId?: string }>
  >({});
  const fetchedPartnerIdsRef = useRef<Set<string>>(new Set());

  const [panel, setPanel] = useState<ActivePanel | null>(null);
  const [liveDmMessages, setLiveDmMessages] = useState<DirectMessage[]>([]);
  const [olderDmMessages, setOlderDmMessages] = useState<DirectMessage[]>([]);
  const [hasMoreDm, setHasMoreDm] = useState(false);
  const [loadingOlderDm, setLoadingOlderDm] = useState(false);
  const dmCursorRef = useRef<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [claimingId, setClaimingId] = useState<string | null>(null);

  const [inboxFilter, setInboxFilter] = useState<'all' | 'unread' | 'friends'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [newChatOpen, setNewChatOpen] = useState(false);

  // Persisted UI preferences in localStorage (pin, mute, hide)
  const [convsLoaded, setConvsLoaded] = useState(false);
  const [headerScrolled, setHeaderScrolled] = useState(false);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const pinStorageKey = `fff_dm_pinned_${profile.id}`;
  const muteStorageKey = `fff_dm_muted_${profile.id}`;
  const hideStorageKey = `fff_dm_hidden_${profile.id}`;
  const [pinnedIds, setPinnedIds] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem(`fff_dm_pinned_${profile.id}`);
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });
  const [mutedIds, setMutedIds] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem(`fff_dm_muted_${profile.id}`);
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });
  const [hiddenIds, setHiddenIds] = useState<Record<string, number>>(() => {
    try {
      const raw = localStorage.getItem(`fff_dm_hidden_${profile.id}`);
      return raw ? (JSON.parse(raw) as Record<string, number>) : {};
    } catch {
      return {};
    }
  });
  const [contextConv, setContextConv] = useState<{
    id: string;
    partnerName: string;
  } | null>(null);

  const isActiveRef = useRef(isActive);
  isActiveRef.current = isActive;
  const lastRemoteReadRef = useRef<Record<string, number>>({});

  useEffect(() => {
    if (!isActive) return;
    const id = window.setInterval(() => {
      if (!document.hidden) setNowTick(Date.now());
    }, 10000);
    return () => window.clearInterval(id);
  }, [isActive]);

  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const longPressTriggeredRef = useRef(false);

  const tabContainerRef = useRef<HTMLDivElement | null>(null);
  const tabAllRef = useRef<HTMLButtonElement | null>(null);
  const tabUnreadRef = useRef<HTMLButtonElement | null>(null);
  const tabFriendsRef = useRef<HTMLButtonElement | null>(null);
  const [tabIndicator, setTabIndicator] = useState<{ left: number; width: number }>({
    left: 0,
    width: 0,
  });

  const readStorageKey = `fff_dm_read_${profile.id}`;
  const [lastReadMap, setLastReadMap] = useState<Record<string, number>>(() => {
    try {
      const raw = localStorage.getItem(`fff_dm_read_${profile.id}`);
      return raw ? (JSON.parse(raw) as Record<string, number>) : {};
    } catch {
      return {};
    }
  });

  const { showToast } = useToast();

  const markConvRead = useCallback(
    (convId: string, updatedAtMs?: number) => {
      const stamp = Math.max(Date.now(), updatedAtMs || 0);
      setLastReadMap((prev) => {
        const next = { ...prev, [convId]: stamp };
        try {
          localStorage.setItem(readStorageKey, JSON.stringify(next));
        } catch {
          // Ignore storage restrictions
        }
        return next;
      });
    },
    [readStorageKey]
  );

  // Notify App.tsx badge counters whenever DM read timestamps update
  useEffect(() => {
    window.dispatchEvent(new CustomEvent('fff:dm-read-updated'));
  }, [lastReadMap]);

  // Inform App.tsx which DM thread is actively visible so live banners don't interrupt it
  useEffect(() => {
    const activeId = isActive && panel?.kind === 'chat' ? panel.id : null;
    window.dispatchEvent(
      new CustomEvent('fff:dm-active-chat', { detail: { convId: activeId } })
    );
  }, [isActive, panel]);

  // Handle external deep-link into a conversation (from profile, moments, etc.)
  useEffect(() => {
    if (!externalConversation) return;
    const matched = conversations.find((c) => c.id === externalConversation.id);
    const partnerId = matched
      ? matched.userA === profile.id
        ? matched.userB
        : matched.userA
      : '';
    const partnerAvatar = matched
      ? matched.userA === profile.id
        ? matched.userBAvatar
        : matched.userAAvatar
      : '';
    setPanel({
      kind: 'chat',
      id: externalConversation.id,
      partnerId,
      partnerName: externalConversation.partnerName,
      partnerAvatar,
    });
    markConvRead(externalConversation.id, matched ? tsMillis(matched.updatedAt) : undefined);
    onClearExternalConversation();
  }, [externalConversation, conversations, profile.id, markConvRead, onClearExternalConversation]);

  // Keep active chat partnerId/avatar synced once conversations snapshot loads
  useEffect(() => {
    if (panel?.kind !== 'chat' || panel.partnerId) return;
    const matched = conversations.find((c) => c.id === panel.id);
    if (!matched) return;
    const isA = matched.userA === profile.id;
    const nextPartnerId = isA ? matched.userB : matched.userA;
    if (!nextPartnerId) return;
    setPanel({
      kind: 'chat',
      id: matched.id,
      partnerId: nextPartnerId,
      partnerName: isA ? matched.userBName : matched.userAName,
      partnerAvatar: isA ? matched.userBAvatar : matched.userAAvatar,
    });
  }, [panel, conversations, profile.id]);

  // Notifications listener (ordered latest first)
  useEffect(() => {
    if (!isActive) return;
    const q = query(
      collection(db, 'notifications'),
      where('userId', '==', profile.id),
      orderBy('createdAt', 'desc'),
      limit(20)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        setNotifications(
          snap.docs.map((d) => ({ ...(d.data() as Omit<AppNotification, 'id'>), id: d.id }))
        );
      },
      (err) => {
        handleListenerErrorGracefully(err, OperationType.LIST, 'notifications');
      }
    );
    return unsub;
  }, [profile.id, isActive]);

  // Received Gifts listener (ordered latest first)
  useEffect(() => {
    if (!isActive) return;
    const q = query(
      collection(db, 'gifts'),
      where('recipientId', '==', profile.id),
      orderBy('createdAt', 'desc'),
      limit(20)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        setReceivedGifts(
          snap.docs.map((d) => ({ ...(d.data() as Omit<GiftRecord, 'id'>), id: d.id }))
        );
      },
      (err) => {
        handleListenerErrorGracefully(err, OperationType.LIST, 'gifts');
      }
    );
    return unsub;
  }, [profile.id, isActive]);

  // Sent Gifts listener (ordered latest first)
  useEffect(() => {
    if (!isActive) return;
    const q = query(
      collection(db, 'gifts'),
      where('senderId', '==', profile.id),
      orderBy('createdAt', 'desc'),
      limit(20)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        setSentGifts(
          snap.docs.map((d) => ({ ...(d.data() as Omit<GiftRecord, 'id'>), id: d.id }))
        );
      },
      () => {
        // Non-blocking sent gifts tab
      }
    );
    return unsub;
  }, [profile.id, isActive]);

  // Accepted Friendships listener
  useEffect(() => {
    if (!isActive) return;
    const q = query(
      collection(db, 'friendships'),
      where('users', 'array-contains', profile.id),
      orderBy('updatedAt', 'desc'),
      limit(30)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const nextSet = new Set<string>();
        snap.docs.forEach((d) => {
          const f = d.data() as Friendship;
          if (f.status === 'accepted') {
            const other = f.requesterId === profile.id ? f.addresseeId : f.requesterId;
            if (other) nextSet.add(other);
          }
        });
        setFriendIds(nextSet);
      },
      () => {
        // Non-blocking friends filter
      }
    );
    return unsub;
  }, [profile.id, isActive]);

  // Conversations listener (ordered most recently updated)
  useEffect(() => {
    if (!isActive) return;
    const q = query(
      collection(db, 'conversations'),
      where('participants', 'array-contains', profile.id),
      orderBy('updatedAt', 'desc'),
      limit(20)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        setConversations(
          snap.docs.map((d) => ({ ...(d.data() as Omit<Conversation, 'id'>), id: d.id }))
        );
        setConvsLoaded(true);
      },
      (err) => {
        setConvsLoaded(true);
        handleListenerErrorGracefully(err, OperationType.LIST, 'conversations');
      }
    );
    return unsub;
  }, [profile.id, isActive]);

  // Active Chat Messages listener (latest 40 ordered desc, reversed to chronological)
  const activeChatId = panel?.kind === 'chat' ? panel.id : null;
  useEffect(() => {
    if (!activeChatId) {
      setLiveDmMessages([]);
      setOlderDmMessages([]);
      setHasMoreDm(false);
      dmCursorRef.current = null;
      return;
    }
    if (!isActive) return;
    setOlderDmMessages([]);
    setHasMoreDm(false);
    dmCursorRef.current = null;

    const q = query(
      collection(db, 'conversations', activeChatId, 'messages'),
      orderBy('createdAt', 'desc'),
      limit(25)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        setLiveDmMessages(
          snap.docs
            .map((d) => ({ ...(d.data() as Omit<DirectMessage, 'id'>), id: d.id }))
            .reverse()
        );
        if (!dmCursorRef.current && snap.docs.length > 0) {
          dmCursorRef.current = snap.docs[snap.docs.length - 1];
          setHasMoreDm(snap.docs.length === 25);
        } else if (snap.docs.length < 25) {
          setHasMoreDm(false);
        }
        if (isActiveRef.current) {
          markConvRead(activeChatId);
        }
      },
      (err) => {
        handleListenerErrorGracefully(
          err,
          OperationType.LIST,
          `conversations/${activeChatId}/messages`
        );
      }
    );
    return unsub;
  }, [activeChatId, markConvRead, isActive]);

  // Sync remote read receipt only when partner sent a newer message (zero no-op writes)
  useEffect(() => {
    if (!isActive || !activeChatId) return;
    const matched = conversations.find((c) => c.id === activeChatId);
    if (!matched || !matched.userA) return;
    const isA = matched.userA === profile.id;
    const myRemoteRead = (isA ? matched.readAtA : matched.readAtB) || 0;
    const updatedMs = tsMillis(matched.updatedAt);
    const needsReadSync =
      (matched.lastSenderId !== profile.id && updatedMs > myRemoteRead) ||
      myRemoteRead === 0;
    const lastSent = lastRemoteReadRef.current[activeChatId] || 0;
    if (needsReadSync && Date.now() - lastSent > 4000) {
      lastRemoteReadRef.current[activeChatId] = Date.now();
      markConvRead(activeChatId, updatedMs);
      void markConversationReadRemote(activeChatId, matched.userA, profile.id);
    }
  }, [isActive, activeChatId, conversations, profile.id, markConvRead]);

  const dmMessages = useMemo(() => {
    const liveIds = new Set(liveDmMessages.map((m) => m.id));
    return [...olderDmMessages.filter((m) => !liveIds.has(m.id)), ...liveDmMessages];
  }, [olderDmMessages, liveDmMessages]);

  const handleLoadOlderDm = useCallback(async () => {
    if (!activeChatId || !dmCursorRef.current || loadingOlderDm) return;
    setLoadingOlderDm(true);
    try {
      const snap = await getDocs(
        query(
          collection(db, 'conversations', activeChatId, 'messages'),
          orderBy('createdAt', 'desc'),
          startAfter(dmCursorRef.current),
          limit(40)
        )
      );
      const olderChunk = snap.docs
        .map((d) => ({ ...(d.data() as Omit<DirectMessage, 'id'>), id: d.id }))
        .reverse();
      setOlderDmMessages((prev) => {
        const seen = new Set(prev.map((m) => m.id));
        return [...olderChunk.filter((m) => !seen.has(m.id)), ...prev];
      });
      dmCursorRef.current = snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null;
      setHasMoreDm(snap.docs.length === 40);
    } catch {
      showToast('تعذر تحميل الرسائل الأقدم.', 'error');
    } finally {
      setLoadingOlderDm(false);
    }
  }, [activeChatId, loadingOlderDm, showToast]);

  const unreadNotifs = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const unclaimedGifts = useMemo(
    () => receivedGifts.filter((g) => !g.claimed).length,
    [receivedGifts]
  );

  const enrichedConversations = useMemo(() => {
    return conversations
      .map((c) => {
        const isA = c.userA === profile.id;
        const partnerId = isA ? c.userB : c.userA;
        const partnerName = isA ? c.userBName : c.userAName;
        const partnerAvatar = isA ? c.userBAvatar : c.userAAvatar;
        const updatedMs = tsMillis(c.updatedAt);
        const readMs = Math.max(
          lastReadMap[c.id] || 0,
          (isA ? c.readAtA : c.readAtB) || 0
        );
        const partnerReadAtMs = (isA ? c.readAtB : c.readAtA) || 0;
        const partnerTypingAtMs = (isA ? c.typingAtB : c.typingAtA) || 0;
        const isPartnerTyping = partnerTypingAtMs > 0 && nowTick - partnerTypingAtMs < 6500;
        const partnerLastActivityMs = Math.max(
          partnerReadAtMs,
          partnerTypingAtMs,
          c.lastSenderId === partnerId ? updatedMs : 0
        );
        const isOnline =
          isPartnerTyping ||
          (partnerLastActivityMs > 0 && nowTick - partnerLastActivityMs < 120000);
        const isReadByPartner =
          c.lastSenderId === profile.id && updatedMs > 0 && partnerReadAtMs >= updatedMs;
        const isUnread =
          Boolean(c.lastMessage) &&
          Boolean(c.lastSenderId) &&
          c.lastSenderId !== profile.id &&
          updatedMs > readMs;
        return {
          conv: c,
          partnerId,
          partnerName,
          partnerAvatar,
          isUnread,
          isFriend: friendIds.has(partnerId),
          isOnline,
          isPartnerTyping,
          isReadByPartner,
          updatedMs,
        };
      })
      .filter((item) => {
        if (blockedIds.has(item.partnerId)) return false;
        const hiddenAt = hiddenIds[item.conv.id];
        if (hiddenAt && item.updatedMs <= hiddenAt) return false;
        return true;
      });
  }, [conversations, profile.id, blockedIds, lastReadMap, friendIds, hiddenIds, nowTick]);

  useEffect(() => {
    const missing = enrichedConversations
      .map((item) => item.partnerId)
      .filter((pid) => pid && !fetchedPartnerIdsRef.current.has(pid));
    if (missing.length === 0) return;

    let cancelled = false;
    missing.forEach((pid) => {
      fetchedPartnerIdsRef.current.add(pid);
      getDoc(doc(db, 'profiles', pid))
        .then((snap) => {
          if (cancelled || !snap.exists()) return;
          const data = snap.data() as Partial<UserProfile>;
          setPartnerProfiles((prev) => ({
            ...prev,
            [pid]: {
              vipPoints: data.vipPoints || 0,
              activeFrameId: data.activeFrameId,
            },
          }));
        })
        .catch(() => {
          fetchedPartnerIdsRef.current.delete(pid);
        });
    });

    return () => {
      cancelled = true;
    };
  }, [enrichedConversations]);

  const unreadConvCount = useMemo(
    () => enrichedConversations.filter((item) => item.isUnread).length,
    [enrichedConversations]
  );

  const friendsConvCount = useMemo(
    () => enrichedConversations.filter((item) => item.isFriend).length,
    [enrichedConversations]
  );

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = enrichedConversations.filter((item) => {
      if (inboxFilter === 'unread' && !item.isUnread) return false;
      if (inboxFilter === 'friends' && !item.isFriend) return false;
      if (!q) return true;
      return (
        item.partnerName.toLowerCase().includes(q) ||
        item.conv.lastMessage.toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) => {
      const pinA = pinnedIds[a.conv.id] ? 1 : 0;
      const pinB = pinnedIds[b.conv.id] ? 1 : 0;
      if (pinA !== pinB) return pinB - pinA;
      return tsMillis(b.conv.updatedAt) - tsMillis(a.conv.updatedAt);
    });
  }, [enrichedConversations, inboxFilter, searchQuery, pinnedIds]);

  // Sliding tab indicator measurement
  useLayoutEffect(() => {
    const syncTab = () => {
      const activeBtn =
        inboxFilter === 'all'
          ? tabAllRef.current
          : inboxFilter === 'unread'
            ? tabUnreadRef.current
            : tabFriendsRef.current;
      if (!activeBtn || !tabContainerRef.current) return;
      const nextLeft = activeBtn.offsetLeft;
      const nextWidth = activeBtn.offsetWidth;
      setTabIndicator((prev) =>
        prev.left === nextLeft && prev.width === nextWidth
          ? prev
          : { left: nextLeft, width: nextWidth }
      );
    };
    syncTab();
    window.addEventListener('resize', syncTab);
    return () => window.removeEventListener('resize', syncTab);
  }, [inboxFilter, enrichedConversations.length, unreadConvCount, friendsConvCount]);

  // Track window scroll on mobile so sticky header shows blur + subtle shadow when scrolled
  useEffect(() => {
    const onWinScroll = () => {
      setHeaderScrolled(window.scrollY > 8);
    };
    window.addEventListener('scroll', onWinScroll, { passive: true });
    return () => window.removeEventListener('scroll', onWinScroll);
  }, []);

  const handleClaimGift = async (giftId: string) => {
    setClaimingId(giftId);
    try {
      const reward = await claimGiftToWallet(giftId, profile.id);
      if (reward > 0) {
        showToast(`تمت إضافة ${formatNum(reward)} عملة إلى محفظتك!`, 'success');
      }
    } catch {
      showToast('تعذر استلام الهدية.', 'error');
    } finally {
      setClaimingId(null);
    }
  };

  const handleClaimAllGifts = async () => {
    const pending = receivedGifts.filter((g) => !g.claimed);
    if (pending.length === 0) return;
    let totalEarned = 0;
    try {
      const ids = pending.map((g) => g.id);
      for (let i = 0; i < ids.length; i += 25) {
        totalEarned += await claimAllGiftsToWallet(ids.slice(i, i + 25), profile.id);
      }
      if (totalEarned > 0) {
        showToast(`تم استلام الهدايا (+${formatNum(totalEarned)} عملة)`, 'success');
      }
    } catch {
      showToast('تعذر استلام الهدايا الآن.', 'error');
    }
  };

  const handleStartConversationWith = useCallback(
    async (target: UserProfile) => {
      try {
        const convId = await getOrCreateConversation(profile, target);
        setHiddenIds((prev) => {
          if (!prev[convId]) return prev;
          const copy = { ...prev };
          delete copy[convId];
          try {
            localStorage.setItem(hideStorageKey, JSON.stringify(copy));
          } catch {
            // Ignore storage restrictions
          }
          return copy;
        });
        setNewChatOpen(false);
        markConvRead(convId);
        setPanel({
          kind: 'chat',
          id: convId,
          partnerId: target.id,
          partnerName: target.displayName,
          partnerAvatar: target.avatarUrl,
        });
      } catch {
        showToast('تعذر فتح المحادثة الآن.', 'error');
      }
    },
    [profile, markConvRead, showToast]
  );

  const handleStartConversationById = useCallback(
    async (targetUid: string) => {
      if (!targetUid || targetUid === profile.id) return;
      try {
        const snap = await getDoc(doc(db, 'profiles', targetUid));
        if (!snap.exists()) {
          showToast('تعذر العثور على ملف المستخدم.', 'error');
          return;
        }
        await handleStartConversationWith(snap.data() as UserProfile);
      } catch {
        showToast('تعذر فتح المحادثة الآن.', 'error');
      }
    },
    [profile.id, handleStartConversationWith, showToast]
  );

  const totalUnreadItems = unreadConvCount + unreadNotifs + unclaimedGifts;
  const headerSubtitle =
    totalUnreadItems === 0
      ? 'لا توجد رسائل غير مقروءة'
      : totalUnreadItems === 1
        ? 'رسالة غير مقروءة واحدة'
        : `${totalUnreadItems} رسائل غير مقروءة`;

  const clearLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const togglePinUi = (convId: string) => {
    setPinnedIds((prev) => {
      const next = !prev[convId];
      const updated = { ...prev, [convId]: next };
      try {
        localStorage.setItem(pinStorageKey, JSON.stringify(updated));
      } catch {
        // Ignore storage restrictions
      }
      showToast(next ? 'تم تثبيت المحادثة بالأعلى' : 'تم إلغاء تثبيت المحادثة');
      return updated;
    });
    setContextConv(null);
  };

  const toggleMuteUi = (convId: string) => {
    setMutedIds((prev) => {
      const next = !prev[convId];
      const updated = { ...prev, [convId]: next };
      try {
        localStorage.setItem(muteStorageKey, JSON.stringify(updated));
      } catch {
        // Ignore storage restrictions
      }
      showToast(next ? 'تم كتم إشعارات المحادثة' : 'تم تفعيل إشعارات المحادثة');
      return updated;
    });
    setContextConv(null);
  };

  const hideConvUi = (convId: string) => {
    setHiddenIds((prev) => {
      const updated = { ...prev, [convId]: Date.now() };
      try {
        localStorage.setItem(hideStorageKey, JSON.stringify(updated));
      } catch {
        // Ignore storage restrictions
      }
      return updated;
    });
    setContextConv(null);
    showToast('تم إخفاء المحادثة من القائمة');
  };

  const onlineConversations = useMemo(() => {
    return enrichedConversations
      .filter((item) => item.isOnline || item.isFriend)
      .slice(0, 12);
  }, [enrichedConversations]);

  const activeConversationObj = useMemo(
    () => (panel?.kind === 'chat' ? conversations.find((c) => c.id === panel.id) || null : null),
    [panel, conversations]
  );

  return (
    <div className="relative min-h-screen lg:h-screen lg:overflow-hidden lg:grid lg:grid-cols-12 bg-[#0B0B0D] font-['Alexandria',system-ui,sans-serif] text-[#E8E8EC]">
      <div
        aria-hidden="true"
        className="pointer-events-none hidden dark:block fixed inset-0 overflow-hidden z-0"
      >
        <div className="absolute -top-32 -right-24 w-96 h-96 rounded-full bg-[#2DD4BF]/[0.085] blur-[90px]" />
        <div className="absolute top-1/3 -left-24 w-80 h-80 rounded-full bg-[#7C3AED]/[0.06] blur-[96px]" />
        <div className="absolute bottom-20 left-1/4 w-72 h-72 rounded-full bg-[#F5B82E]/[0.055] blur-[88px]" />
      </div>
      {/* Right Pane (in RTL): Inbox Sidebar / Mobile Home */}
      <section className="relative z-10 lg:col-span-5 xl:col-span-4 lg:border-l lg:border-black/[0.06] dark:lg:border-white/[0.08] flex flex-col lg:h-full min-h-0 pb-24 lg:pb-0">
        {/* 1. Calm Sticky Smoked-Glass Header with Compact Action Buttons */}
        <header
          className={`sticky top-0 z-20 shrink-0 pt-[calc(10px+env(safe-area-inset-top))] pb-2.5 px-4 flex items-center justify-between gap-2.5 bg-[#0B0B0D]/80 backdrop-blur-2xl transition-all duration-200 ${
            headerScrolled
              ? 'border-b border-black/[0.06] dark:border-white/[0.1] shadow-[0_6px_20px_rgba(15,23,42,0.04)] dark:shadow-[0_10px_28px_rgba(0,0,0,0.45)]'
              : 'border-b border-transparent'
          }`}
        >
          <div className="min-w-0">
            <h1 className="text-[22px] font-extrabold text-[#181A22] dark:text-[#F2F4F8] leading-tight tracking-tight">
              الرسائل
            </h1>
            <p className="text-[11.5px] text-[#64697A] dark:text-[#98A0B8] mt-0.5 tabular-nums">
              {headerSubtitle}
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setPanel({ kind: 'notifications' })}
              aria-label="الإشعارات"
              title="الإشعارات"
              className={`relative w-[42px] h-[42px] rounded-2xl border flex items-center justify-center active:scale-[0.95] transition-all duration-150 cursor-pointer shrink-0 dark:backdrop-blur-xl ${
                panel?.kind === 'notifications'
                  ? 'bg-[#F5B82E]/14 dark:bg-[#2A210D]/72 border-[#D97706]/35 dark:border-[#F5B82E]/45 text-[#B47709] dark:text-[#F5B82E] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]'
                  : 'bg-white/92 dark:bg-[#0D101B]/58 border-black/[0.07] dark:border-white/[0.12] hover:border-[#D97706]/40 dark:hover:border-[#F5B82E]/40 text-[#92580A] dark:text-[#F5B82E] shadow-[0_2px_10px_rgba(15,23,42,0.04)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.11)]'
              }`}
            >
              <SvgBell className="w-[18px] h-[18px]" />
              {unreadNotifs > 0 && (
                <span className="absolute -top-1 -left-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#E5484D] text-white text-[9.5px] font-extrabold border-2 border-[#F5F3EE] dark:border-[#070912] flex items-center justify-center tabular-nums shadow-sm">
                  {unreadNotifs > 99 ? '99+' : unreadNotifs}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setPanel({ kind: 'gifts' })}
              aria-label="صندوق الهدايا"
              title="الهدايا"
              className={`relative w-[42px] h-[42px] rounded-2xl border flex items-center justify-center active:scale-[0.95] transition-all duration-150 cursor-pointer shrink-0 dark:backdrop-blur-xl ${
                panel?.kind === 'gifts'
                  ? 'bg-[#0D9488]/12 dark:bg-[#0F2629]/72 border-[#0D9488]/35 dark:border-[#2DD4BF]/45 text-[#0D9488] dark:text-[#2DD4BF] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]'
                  : 'bg-white/92 dark:bg-[#0D101B]/58 border-black/[0.07] dark:border-white/[0.12] hover:border-[#0D9488]/40 dark:hover:border-[#2DD4BF]/40 text-[#0D9488] dark:text-[#5EEAD4] shadow-[0_2px_10px_rgba(15,23,42,0.04)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.11)]'
              }`}
            >
              <SvgGift className="w-[18px] h-[18px]" />
              {unclaimedGifts > 0 && (
                <span className="absolute -top-1 -left-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#F5B82E] text-[#1C1404] text-[9.5px] font-extrabold border-2 border-[#F5F3EE] dark:border-[#070912] flex items-center justify-center tabular-nums shadow-sm">
                  {unclaimedGifts > 99 ? '99+' : unclaimedGifts}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setNewChatOpen(true)}
              aria-label="بدء محادثة جديدة"
              title="محادثة جديدة"
              className="w-[42px] h-[42px] rounded-2xl bg-[#0D9488] dark:bg-[#2DD4BF]/18 dark:backdrop-blur-xl border border-[#0D9488] dark:border-[#2DD4BF]/40 hover:opacity-95 dark:hover:bg-[#2DD4BF]/26 text-white dark:text-[#2DD4BF] flex items-center justify-center active:scale-[0.95] transition-all duration-150 cursor-pointer shrink-0 shadow-[0_4px_14px_rgba(13,148,136,0.22)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_6px_18px_rgba(0,0,0,0.28)]"
            >
              <SvgNewChat className="w-[19px] h-[19px]" />
            </button>
          </div>
        </header>

        {/* 2. Search + 3. Sliding Filter Tabs */}
        <div className="shrink-0 px-4 pt-1.5 pb-2.5 space-y-2.5 bg-transparent">
          <div className="relative">
            <span className="text-[#787D8E] dark:text-[#8E95AC] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
              <SvgSearch className="w-[16px] h-[16px]" />
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث بالاسم أو الرسالة..."
              className="w-full h-[42px] bg-white/92 dark:bg-[#0D101B]/52 dark:backdrop-blur-xl border border-black/[0.06] dark:border-white/[0.11] focus:border-[#0D9488]/50 dark:focus:border-[#2DD4BF]/50 rounded-[18px] pr-10 pl-10 text-[13.5px] text-[#181A22] dark:text-[#ECEEF5] placeholder:text-[#868B9C] dark:placeholder:text-[#8C93AC] outline-none transition-colors duration-150 shadow-[0_2px_10px_rgba(15,23,42,0.03)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.07)]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="مسح البحث"
                className="absolute left-0.5 top-1/2 -translate-y-1/2 w-[40px] h-[40px] rounded-full text-[#64697A] hover:text-[#181A22] dark:text-[#8E93A6] dark:hover:text-white flex items-center justify-center active:scale-95 cursor-pointer"
              >
                <span className="w-5 h-5 rounded-full bg-black/[0.06] dark:bg-white/[0.10] flex items-center justify-center">
                  <SvgClose className="w-3 h-3" />
                </span>
              </button>
            )}
          </div>

          <div
            ref={tabContainerRef}
            role="tablist"
            className="relative grid grid-cols-3 p-1 bg-black/[0.045] dark:bg-[#0D101B]/52 dark:backdrop-blur-xl border border-black/[0.04] dark:border-white/[0.10] rounded-[18px] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
          >
            <div
              aria-hidden="true"
              className="absolute top-1 bottom-1 left-0 rounded-[14px] bg-white shadow-[0_1px_6px_rgba(15,23,42,0.07)] dark:bg-white/[0.12] dark:border dark:border-white/[0.14] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] pointer-events-none"
              style={{
                width: `${tabIndicator.width}px`,
                transform: `translateX(${tabIndicator.left}px)`,
              }}
            />
            <button
              ref={tabAllRef}
              type="button"
              role="tab"
              aria-selected={inboxFilter === 'all'}
              onClick={() => setInboxFilter('all')}
              className={`relative z-10 min-h-[36px] px-2 rounded-xl text-[12.5px] font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                inboxFilter === 'all'
                  ? 'text-[#181A22] dark:text-[#F2F4F8]'
                  : 'text-[#64697A] hover:text-[#181A22] dark:text-[#868B9E] dark:hover:text-[#DCE0EB]'
              }`}
            >
              <span>الكل</span>
              <span
                className={`text-[11px] tabular-nums ${
                  inboxFilter === 'all'
                    ? 'text-[#0D9488] dark:text-[#2DD4BF] font-extrabold'
                    : 'text-[#868B9C] dark:text-[#666B7D]'
                }`}
              >
                {enrichedConversations.length}
              </span>
            </button>

            <button
              ref={tabUnreadRef}
              type="button"
              role="tab"
              aria-selected={inboxFilter === 'unread'}
              onClick={() => setInboxFilter('unread')}
              className={`relative z-10 min-h-[36px] px-2 rounded-xl text-[12.5px] font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                inboxFilter === 'unread'
                  ? 'text-[#181A22] dark:text-[#F2F4F8]'
                  : 'text-[#64697A] hover:text-[#181A22] dark:text-[#868B9E] dark:hover:text-[#DCE0EB]'
              }`}
            >
              <span>غير مقروءة</span>
              <span
                className={`text-[11px] tabular-nums ${
                  inboxFilter === 'unread'
                    ? 'text-[#0D9488] dark:text-[#2DD4BF] font-extrabold'
                    : unreadConvCount > 0
                      ? 'text-[#0D9488] dark:text-[#2DD4BF] font-bold'
                      : 'text-[#868B9C] dark:text-[#666B7D]'
                }`}
              >
                {unreadConvCount}
              </span>
            </button>

            <button
              ref={tabFriendsRef}
              type="button"
              role="tab"
              aria-selected={inboxFilter === 'friends'}
              onClick={() => setInboxFilter('friends')}
              className={`relative z-10 min-h-[36px] px-2 rounded-xl text-[12.5px] font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                inboxFilter === 'friends'
                  ? 'text-[#181A22] dark:text-[#F2F4F8]'
                  : 'text-[#64697A] hover:text-[#181A22] dark:text-[#868B9E] dark:hover:text-[#DCE0EB]'
              }`}
            >
              <span>الأصدقاء</span>
              <span
                className={`text-[11px] tabular-nums ${
                  inboxFilter === 'friends'
                    ? 'text-[#0D9488] dark:text-[#2DD4BF] font-extrabold'
                    : 'text-[#868B9C] dark:text-[#666B7D]'
                }`}
              >
                {friendsConvCount}
              </span>
            </button>
          </div>
        </div>

        {/* Scrollable Active Strip + Floating Royal-Glass Conversations List */}
        <div
          onScroll={(e) => {
            if (window.innerWidth >= 1024) {
              setHeaderScrolled(e.currentTarget.scrollTop > 8);
            }
          }}
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 pt-1 pb-6 space-y-4"
        >
          {/* Active Friends Strip */}
          {onlineConversations.length > 0 && !searchQuery && (
            <div className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <span className="text-[11.5px] font-bold text-[#6E7385] dark:text-[#80859A]">
                  متصل أو نشط مؤخراً
                </span>
              </div>
              <div className="flex items-center gap-3 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
                {onlineConversations.map(({ conv, partnerId, partnerName, partnerAvatar, isOnline }) => {
                  const meta = partnerProfiles[partnerId];
                  const vip = vipLevelFor(meta?.vipPoints || 0);
                  const [c1, c2] = vipColors(vip);
                  const hue = hueForName(partnerName || partnerId || 'U');
                  const firstName = (partnerName || 'عضو').trim().split(/\s+/)[0];
                  return (
                    <button
                      key={`online-${conv.id}`}
                      type="button"
                      onClick={() => {
                        markConvRead(conv.id, tsMillis(conv.updatedAt));
                        setPanel({
                          kind: 'chat',
                          id: conv.id,
                          partnerId,
                          partnerName,
                          partnerAvatar,
                        });
                      }}
                      className="flex flex-col items-center gap-1.5 w-[56px] shrink-0 active:scale-95 transition-transform cursor-pointer group"
                    >
                      <div className="relative w-12 h-12">
                        <div
                          className={`w-full h-full rounded-full ${vip > 0 ? 'p-[2px]' : 'border border-black/[0.06] dark:border-white/[0.12]'}`}
                          style={
                            vip > 0
                              ? { background: `linear-gradient(135deg, ${c1}, ${c2})` }
                              : undefined
                          }
                        >
                          <div
                            className="w-full h-full rounded-full overflow-hidden grid place-items-center text-[14px] font-bold text-white"
                            style={{
                              background: partnerAvatar
                                ? '#13131C'
                                : `linear-gradient(150deg, hsl(${hue} 28% 36%), hsl(${hue} 30% 18%))`,
                            }}
                          >
                            {partnerAvatar ? (
                              <img
                                src={partnerAvatar}
                                alt={partnerName}
                                referrerPolicy="no-referrer"
                                loading="lazy"
                                decoding="async"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <span>{(partnerName || '?').trim().slice(0, 1) || '?'}</span>
                            )}
                          </div>
                        </div>
                        {isOnline && (
                          <span
                            aria-label="متصل الآن"
                            className="absolute bottom-0 left-0 w-3 h-3 rounded-full bg-[#22C55E] border-2 border-[#F5F3EE] dark:border-[#05060B]"
                          />
                        )}
                      </div>
                      <span className="text-[11px] font-medium text-[#4B5060] dark:text-[#C2C7DA] group-hover:text-[#181A22] dark:group-hover:text-white truncate max-w-full">
                        {firstName}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 5. Direct Conversations — Individual Floating Smoked-Glass Slices */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-[12px] font-bold text-[#6E7385] dark:text-[#80859A]">
                المحادثات الخاصة
              </h2>
              <button
                type="button"
                onClick={() => setNewChatOpen(true)}
                className="min-h-[34px] px-2 -mx-2 text-[12px] font-bold text-[#0D9488] dark:text-[#2DD4BF] hover:opacity-80 active:scale-[0.97] inline-flex items-center gap-1 cursor-pointer transition-all"
              >
                <span>+ رسالة جديدة</span>
              </button>
            </div>

            {!convsLoaded ? (
              /* 6. Soft Floating Skeleton Loading */
              <div className="space-y-2.5" aria-hidden="true">
                {[0, 1, 2, 3, 4].map((row) => (
                  <div
                    key={row}
                    className="rounded-[22px] bg-white/90 dark:bg-[#0D101B]/48 dark:backdrop-blur-xl border border-black/[0.06] dark:border-white/[0.10] px-3.5 py-3 flex items-center gap-3 shadow-[0_3px_12px_rgba(15,23,42,0.03)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.07)]"
                  >
                    <div className="w-12 h-12 rounded-full fff-skeleton shrink-0" />
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="h-3.5 w-2/5 rounded-md fff-skeleton" />
                      <div className="h-3 w-3/4 rounded-md fff-skeleton" />
                    </div>
                    <div className="w-9 h-2.5 rounded-md fff-skeleton shrink-0" />
                  </div>
                ))}
              </div>
            ) : filteredConversations.length === 0 ? (
              /* 6. Calm Royal-Glass Empty State */
              <div className="relative overflow-hidden bg-white/92 dark:bg-[#0D101B]/52 dark:backdrop-blur-xl border border-black/[0.06] dark:border-white/[0.11] rounded-[24px] py-10 px-6 text-center fff-tab-enter shadow-[0_6px_22px_rgba(15,23,42,0.04)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.10)]">
                <span
                  aria-hidden="true"
                  className="hidden dark:block pointer-events-none absolute top-0 inset-x-8 h-px bg-gradient-to-l from-transparent via-white/25 to-transparent"
                />
                <div className="w-14 h-14 rounded-2xl bg-[#0D9488]/10 text-[#0D9488] dark:bg-[#2DD4BF]/12 dark:text-[#2DD4BF] mx-auto mb-3.5 flex items-center justify-center border border-[#0D9488]/15 dark:border-[#2DD4BF]/25">
                  <SvgMessagesEmpty className="w-7 h-7" />
                </div>
                <p className="text-[15px] font-extrabold text-[#181A22] dark:text-[#F0F2F7]">
                  {searchQuery || inboxFilter !== 'all'
                    ? 'لا توجد محادثات مطابقة'
                    : 'لا توجد محادثات بعد'}
                </p>
                <p className="text-[12.5px] text-[#6E7385] dark:text-[#8E93A6] mt-1.5 leading-relaxed max-w-xs mx-auto">
                  {searchQuery
                    ? 'جرّب البحث باسم آخر أو امسح نص البحث لعرض كل المحادثات.'
                    : 'ابدأ محادثة جديدة للتواصل الهادئ والمباشر مع أصدقائك.'}
                </p>
                <button
                  type="button"
                  onClick={() => setNewChatOpen(true)}
                  className="mt-4 min-h-[44px] px-5 rounded-2xl bg-[#0D9488] dark:bg-[#2DD4BF] text-white dark:text-[#07211E] text-[13px] font-extrabold inline-flex items-center gap-2 active:scale-[0.97] transition-transform cursor-pointer shadow-[0_6px_18px_rgba(13,148,136,0.25)]"
                >
                  <SvgNewChat className="w-4 h-4" />
                  <span>ابدأ محادثة</span>
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredConversations.map(
                  (
                    {
                      conv,
                      partnerId,
                      partnerName,
                      partnerAvatar,
                      isUnread,
                      isFriend,
                      isOnline,
                      isPartnerTyping,
                      isReadByPartner,
                    },
                    idx
                  ) => {
                    const isSelected = panel?.kind === 'chat' && panel.id === conv.id;
                    const sentByMe = conv.lastSenderId === profile.id;
                    const isPinned = Boolean(pinnedIds[conv.id]);
                    const isMuted = Boolean(mutedIds[conv.id]);
                    const partnerMeta = partnerProfiles[partnerId];
                    const partnerVip = vipLevelFor(partnerMeta?.vipPoints || 0);
                    const [vipC1, vipC2] = vipColors(partnerVip);
                    const avatarHue = hueForName(partnerName || partnerId || 'U');

                    return (
                      <div
                        key={conv.id}
                        className="relative fff-stagger"
                        style={{ animationDelay: `${Math.min(idx * 28, 220)}ms` }}
                      >
                        {/* Floating Royal-Glass Conversation Slice */}
                        <button
                          type="button"
                          onTouchStart={(e) => {
                            const t = e.touches[0];
                            touchStartXRef.current = t.clientX;
                            touchStartYRef.current = t.clientY;
                            longPressTriggeredRef.current = false;
                            clearLongPress();
                            longPressTimerRef.current = window.setTimeout(() => {
                              longPressTriggeredRef.current = true;
                              setContextConv({ id: conv.id, partnerName });
                            }, 480);
                          }}
                          onTouchMove={(e) => {
                            if (touchStartXRef.current === null || touchStartYRef.current === null) {
                              return;
                            }
                            const dx = e.touches[0].clientX - touchStartXRef.current;
                            const dy = Math.abs(e.touches[0].clientY - touchStartYRef.current);
                            if (Math.abs(dx) > 10 || dy > 10) {
                              clearLongPress();
                            }
                          }}
                          onTouchEnd={() => {
                            clearLongPress();
                            touchStartXRef.current = null;
                            touchStartYRef.current = null;
                          }}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            setContextConv({ id: conv.id, partnerName });
                          }}
                          onClick={() => {
                            if (longPressTriggeredRef.current) {
                              longPressTriggeredRef.current = false;
                              return;
                            }
                            markConvRead(conv.id, tsMillis(conv.updatedAt));
                            setPanel({
                              kind: 'chat',
                              id: conv.id,
                              partnerId,
                              partnerName,
                              partnerAvatar,
                            });
                          }}
                          className={`relative overflow-hidden w-full min-h-[72px] px-3.5 py-3 rounded-[22px] border flex items-center justify-between gap-3 text-right transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.985] cursor-pointer dark:backdrop-blur-xl ${
                            isSelected
                              ? 'bg-[#EAF7F4] dark:bg-[#0E262B]/68 border-[#0D9488]/35 dark:border-[#2DD4BF]/45 shadow-[0_6px_20px_rgba(13,148,136,0.10)] dark:shadow-[0_10px_28px_rgba(0,0,0,0.42),inset_0_1px_0_rgba(94,234,212,0.22)]'
                              : isUnread
                                ? 'bg-[#F0FAF7] dark:bg-[#0E1E28]/64 border-[#0D9488]/28 dark:border-[#2DD4BF]/38 shadow-[0_4px_16px_rgba(13,148,136,0.08)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.38),inset_0_1px_0_rgba(94,234,212,0.18)]'
                                : 'bg-white/92 hover:bg-white dark:bg-[#0D101B]/52 dark:hover:bg-[#131727]/64 border-black/[0.06] dark:border-white/[0.11] hover:border-black/[0.10] dark:hover:border-white/[0.17] shadow-[0_3px_14px_rgba(15,23,42,0.04)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.32),inset_0_1px_0_rgba(255,255,255,0.09)]'
                          }`}
                        >
                          {/* Subtle Top Specular Hairline (VIP-tinted when partner has VIP) */}
                          <span
                            aria-hidden="true"
                            className="hidden dark:block pointer-events-none absolute top-0 inset-x-5 h-px opacity-80"
                            style={{
                              background:
                                partnerVip > 0
                                  ? `linear-gradient(90deg, transparent, ${vipC1}99, ${vipC2}AA, transparent)`
                                  : 'linear-gradient(90deg, transparent, rgba(255,255,255,0.22), transparent)',
                            }}
                          />
                          {/* Quiet Ambient VIP Radial Glow behind avatar side */}
                          {partnerVip > 0 && (
                            <span
                              aria-hidden="true"
                              className="hidden dark:block pointer-events-none absolute -top-8 -right-8 w-28 h-28 rounded-full opacity-[0.18] blur-2xl"
                              style={{
                                background: `radial-gradient(circle, ${vipC1}, transparent 70%)`,
                              }}
                            />
                          )}

                          <div className="relative z-10 flex items-center gap-3 min-w-0 flex-1">
                            {/* 48px Avatar — Subtle VIP ring + clean online indicator */}
                            <div className="relative shrink-0 w-12 h-12">
                              <div
                                className={`w-full h-full rounded-full ${
                                  partnerVip > 0
                                    ? 'p-[2px]'
                                    : 'border border-black/[0.06] dark:border-white/[0.10]'
                                }`}
                                style={
                                  partnerVip > 0
                                    ? {
                                        background: `linear-gradient(135deg, ${vipC1}, ${vipC2})`,
                                      }
                                    : undefined
                                }
                              >
                                <div
                                  className="w-full h-full rounded-full overflow-hidden grid place-items-center font-bold text-[15px] text-white"
                                  style={{
                                    background: partnerAvatar
                                      ? '#13131C'
                                      : `linear-gradient(150deg, hsl(${avatarHue} 28% 36%), hsl(${avatarHue} 30% 18%))`,
                                  }}
                                >
                                  {partnerAvatar ? (
                                    <img
                                      src={partnerAvatar}
                                      alt={partnerName}
                                      referrerPolicy="no-referrer"
                                      loading="lazy"
                                      decoding="async"
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <span>{(partnerName || '?').trim().slice(0, 1) || '?'}</span>
                                  )}
                                </div>
                              </div>
                              {isOnline && (
                                <span
                                  aria-label="متصل"
                                  className="absolute bottom-0 left-0 w-3 h-3 rounded-full bg-[#22C55E] border-2 border-white dark:border-[#0B0E18]"
                                />
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <VipUsername
                                  name={partnerName}
                                  vipLevel={partnerVip}
                                  className={`text-[14px] truncate ${
                                    isUnread
                                      ? 'font-extrabold text-[#181A22] dark:text-[#F4F6FA]'
                                      : 'font-bold text-[#222531] dark:text-[#E2E6F2]'
                                  }`}
                                />
                                {partnerVip > 0 && <VipBadge level={partnerVip} size="xs" />}
                                {isMuted && (
                                  <span className="text-[#787D8E] dark:text-[#6E7387] shrink-0" title="مكتوم">
                                    <SvgMute className="w-3 h-3" />
                                  </span>
                                )}
                              </div>
                              <p
                                className={`text-[12.5px] truncate mt-0.5 leading-snug ${
                                  isPartnerTyping
                                    ? 'text-[#0D9488] dark:text-[#2DD4BF] font-bold'
                                    : isUnread
                                      ? 'text-[#181A22] dark:text-[#E6E9F2] font-semibold'
                                      : 'text-[#686D7E] dark:text-[#98A0B8]'
                                }`}
                              >
                                {isPartnerTyping
                                  ? 'يكتب الآن...'
                                  : conv.lastMessage
                                    ? `${sentByMe ? 'أنت: ' : ''}${conv.lastMessage}`
                                    : isFriend
                                      ? 'صديق · ابدأ المحادثة الآن'
                                      : 'ابدأ المحادثة الآن...'}
                              </p>
                            </div>
                          </div>

                          <div className="relative z-10 flex flex-col items-end justify-center gap-1.5 shrink-0">
                            <div className="flex items-center gap-1">
                              {isPinned && (
                                <span className="text-[#0D9488] dark:text-[#2DD4BF]" title="مثبتة">
                                  <SvgPin className="w-3 h-3" />
                                </span>
                              )}
                              <span
                                className={`text-[11px] tabular-nums ${
                                  isUnread
                                    ? 'text-[#0D9488] dark:text-[#2DD4BF] font-bold'
                                    : 'text-[#828798] dark:text-[#8E95AC]'
                                }`}
                              >
                                {formatTimeAgo(conv.updatedAt)}
                              </span>
                            </div>

                            {isUnread ? (
                              <span className="w-2.5 h-2.5 rounded-full bg-[#0D9488] dark:bg-[#2DD4BF] shrink-0 shadow-[0_0_8px_rgba(45,212,191,0.6)]" aria-label="غير مقروءة" />
                            ) : sentByMe ? (
                              <span
                                className={`inline-flex items-center ${
                                  isReadByPartner
                                    ? 'text-[#0D9488] dark:text-[#2DD4BF]'
                                    : 'text-[#828798]/75 dark:text-[#8E95AC]/70'
                                }`}
                                aria-label={isReadByPartner ? 'تمت القراءة' : 'تم الإرسال'}
                              >
                                {isReadByPartner ? (
                                  <SvgDoubleCheck className="w-3.5 h-3.5" />
                                ) : (
                                  <SvgCheck className="w-3.5 h-3.5" />
                                )}
                              </span>
                            ) : null}
                          </div>
                        </button>
                      </div>
                    );
                  }
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Left Pane (in RTL): Active Chat / Notifications / Gifts (Full-Screen Overlay on Mobile, Split Pane on Desktop) */}
      <section
        className={
          panel
            ? 'fixed inset-0 z-50 h-dvh bg-[#0B0B0D] flex flex-col animate-[sheetSlideUp_0.2s_cubic-bezier(0.16,1,0.3,1)] lg:static lg:z-auto lg:col-span-7 xl:col-span-8 lg:h-full lg:animate-none'
            : 'hidden lg:flex lg:relative lg:z-10 lg:col-span-7 xl:col-span-8 lg:h-full lg:flex-col bg-transparent'
        }
      >
        {panel?.kind === 'chat' ? (
          <DirectChatPanel
            conversationId={panel.id}
            conversation={activeConversationObj}
            partnerId={panel.partnerId}
            partnerName={panel.partnerName}
            partnerAvatar={panel.partnerAvatar}
            isFriend={friendIds.has(panel.partnerId)}
            profile={profile}
            wallet={wallet}
            messages={dmMessages}
            activeRoom={activeRoom}
            hasMoreOlder={hasMoreDm}
            loadingOlder={loadingOlderDm}
            onLoadOlder={handleLoadOlderDm}
            onBack={() => setPanel(null)}
            onOpenUserProfile={onOpenUserProfile}
            onOpenRoomById={onOpenRoomById}
          />
        ) : panel?.kind === 'notifications' ? (
          <NotificationsPanel
            notifications={notifications}
            onBack={() => setPanel(null)}
            onOpenRoomById={onOpenRoomById}
            onOpenUserProfile={onOpenUserProfile}
            onStartChatWithUser={(uid) => void handleStartConversationById(uid)}
          />
        ) : panel?.kind === 'gifts' ? (
          <GiftsInboxPanel
            receivedGifts={receivedGifts}
            sentGifts={sentGifts}
            claimingId={claimingId}
            onClaimGift={handleClaimGift}
            onClaimAllGifts={handleClaimAllGifts}
            onBack={() => setPanel(null)}
          />
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
            <div className="relative overflow-hidden max-w-sm w-full px-8 py-10 rounded-[28px] bg-white/88 dark:bg-[#0D101B]/48 dark:backdrop-blur-2xl border border-black/[0.06] dark:border-white/[0.11] shadow-[0_12px_40px_rgba(15,23,42,0.05)] dark:shadow-[0_20px_56px_rgba(0,0,0,0.48),inset_0_1px_0_rgba(255,255,255,0.12)] flex flex-col items-center">
              <span
                aria-hidden="true"
                className="hidden dark:block pointer-events-none absolute top-0 inset-x-10 h-px bg-gradient-to-l from-transparent via-white/30 to-transparent"
              />
              <span
                aria-hidden="true"
                className="hidden dark:block pointer-events-none absolute -top-14 left-1/2 -translate-x-1/2 w-40 h-40 rounded-full bg-[#2DD4BF]/[0.14] blur-3xl"
              />
              <div className="relative z-10 w-16 h-16 rounded-2xl bg-[#0D9488]/10 dark:bg-[#2DD4BF]/12 border border-[#0D9488]/20 dark:border-[#2DD4BF]/30 flex items-center justify-center mb-4 text-[#0D9488] dark:text-[#2DD4BF] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]">
                <SvgSparkles className="w-7 h-7" />
              </div>
              <h2 className="relative z-10 text-lg font-extrabold text-[#181A22] dark:text-[#F0F2F7]">مركز الرسائل الخاصة</h2>
              <p className="relative z-10 text-[13px] text-[#686D7E] dark:text-[#98A0B8] mt-1.5 leading-relaxed">
                اختر محادثة من القائمة لعرضها فوراً، أو ابدأ محادثة جديدة مع أحد الأصدقاء.
              </p>
              <button
                type="button"
                onClick={() => setNewChatOpen(true)}
                className="relative z-10 mt-5 min-h-[44px] px-5 rounded-2xl bg-[#0D9488] dark:bg-[#2DD4BF] text-white dark:text-[#07211E] font-extrabold text-[13px] inline-flex items-center gap-2 active:scale-[0.97] transition-transform cursor-pointer shadow-[0_6px_20px_rgba(45,212,191,0.22)]"
              >
                <SvgNewChat className="w-4 h-4" />
                <span>محادثة جديدة</span>
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Long-Press Context Menu */}
      {contextConv && (
        <div
          className="fixed inset-0 z-50 obsidian-backdrop flex items-end sm:items-center justify-center p-4"
          onClick={() => setContextConv(null)}
        >
          <div
            className="w-full max-w-sm bg-white dark:bg-[#0D0F18]/82 dark:backdrop-blur-2xl border border-black/[0.08] dark:border-white/[0.14] rounded-[22px] p-3.5 space-y-1.5 shadow-2xl fff-tab-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-2 pb-2 mb-1 border-b border-black/[0.06] dark:border-white/[0.06] flex items-center justify-between">
              <p className="text-[14px] font-extrabold text-[#181A22] dark:text-[#F0F2F7] truncate">
                {contextConv.partnerName}
              </p>
              <button
                type="button"
                onClick={() => setContextConv(null)}
                aria-label="إغلاق"
                className="w-10 h-10 -my-1.5 -ml-1.5 rounded-full text-[#686D7E] hover:text-[#181A22] dark:text-[#868B9E] dark:hover:text-white flex items-center justify-center cursor-pointer"
              >
                <SvgClose className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => togglePinUi(contextConv.id)}
              className="w-full min-h-[46px] px-3 rounded-2xl hover:bg-black/[0.04] dark:hover:bg-white/[0.05] text-[#181A22] dark:text-[#ECEEF5] text-[13.5px] font-bold flex items-center gap-3 active:scale-[0.98] cursor-pointer transition-colors"
            >
              <SvgPin className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF]" />
              <span>
                {pinnedIds[contextConv.id] ? 'إلغاء تثبيت المحادثة' : 'تثبيت المحادثة بالأعلى'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => toggleMuteUi(contextConv.id)}
              className="w-full min-h-[46px] px-3 rounded-2xl hover:bg-black/[0.04] dark:hover:bg-white/[0.05] text-[#181A22] dark:text-[#ECEEF5] text-[13.5px] font-bold flex items-center gap-3 active:scale-[0.98] cursor-pointer transition-colors"
            >
              <SvgMute className="w-4 h-4 text-[#B47709] dark:text-[#F5B82E]" />
              <span>{mutedIds[contextConv.id] ? 'إلغاء كتم المحادثة' : 'كتم الإشعارات'}</span>
            </button>

            <button
              type="button"
              onClick={() => hideConvUi(contextConv.id)}
              className="w-full min-h-[46px] px-3 rounded-2xl hover:bg-[#E5484D]/10 text-[#C82832] dark:text-[#FB7185] text-[13.5px] font-bold flex items-center gap-3 active:scale-[0.98] cursor-pointer transition-colors"
            >
              <SvgTrash className="w-4 h-4" />
              <span>حذف المحادثة من القائمة</span>
            </button>
          </div>
        </div>
      )}

      {/* New Chat Directory Modal */}
      <NewChatModal
        open={newChatOpen}
        onClose={() => setNewChatOpen(false)}
        profile={profile}
        friendIds={friendIds}
        blockedIds={blockedIds}
        onSelectUser={handleStartConversationWith}
      />
    </div>
  );
};
