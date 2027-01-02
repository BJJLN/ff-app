import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import {
  ArrowRight,
  AtSign,
  BarChart3,
  Bookmark,
  Copy,
  CornerUpLeft,
  EyeOff,
  Flag,
  Flame,
  Gift,
  Heart,
  Image as ImageIcon,
  Loader2,
  MessageCircle,
  MoreHorizontal,
  Music2,
  Pencil,
  Pin,
  Plus,
  Radio,
  Search,
  Send,
  Share2,
  SmilePlus,
  Sparkles,
  SquarePen,
  Star,
  Trash2,
  User,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { OperationType, db, handleFirestoreError } from '../../firebase';
import { getCachedValue, setCachedValue } from '../../services/clientCache';
import { processChatImageFile } from '../../services/avatarImageService';
import {
  addMomentComment,
  createMoment,
  createStory,
  deleteMoment,
  deleteStory,
  getOrCreateConversation,
  recordStoryView,
  sendDirectMessage,
  sendFriendRequest,
  sendMomentGift,
  setMomentReaction,
  submitReport,
  toggleMomentCommentLike,
  toggleMomentPin,
  toggleSavedMoment,
  updateMoment,
  voteMomentPoll,
} from '../../services/firestoreService';
import {
  GiftDefinition,
  MOMENT_RX_FIELD_MAP,
  MomentComment,
  MomentPost,
  MomentReactionEmoji,
  MomentSongAttachment,
  StoryBgStyle,
  StoryItem,
  UserProfile,
  WalletData,
  formatNum,
  formatPublicId,
  formatTimeAgo,
  matchesPublicIdQuery,
  vipChatBubbleStyle,
  vipChatTextStyle,
  vipColors,
  vipLevelFor,
} from '../../types/app';
import { useTheme } from '../../context/ThemeContext';
import {
  InviteRoomOption,
  RoomInviteMessageCard,
  RoomInvitePickerSheet,
} from '../messages/ChatRichCards';
import { VoiceMessagePlayer } from '../messages/VoiceMessagePlayer';
import {
  BottomSheetModal,
  ConfirmDialogModal,
  GoldAvatar,
  GoldButton,
  PublicIdBadge,
  SecondaryButton,
  VipBadge,
  VipUsername,
  useToast,
} from '../ui/LuxUI';
import {
  MomentGiftBadge,
  MomentGiftSheet,
  MomentLightboxModal,
  MomentPollCard,
  MomentReactionPicker,
  MomentReactionSummary,
  MomentSongCard,
  MomentSongPickerSheet,
} from './MomentRichCards';
import {
  StoryAuthorGroup,
  StoryComposeModal,
  StoryViewerModal,
} from './StoryViewerModal';

const MOMENT_TAGS = ['لحظتي', 'سوالف', 'تصميم', 'ألعاب', 'تحدي'] as const;
const QUICK_MOMENT_PROMPTS = [
  { label: 'فكرة اليوم', text: 'فكرة اليوم: ' },
  { label: 'دعوة لغرفتي', text: 'حياكم بغرفتي الآن، ننتظركم لسوالف حلوة!' },
  { label: 'سؤال للمجتمع', text: 'سؤال للجميع: ' },
  { label: 'مزاجي الآن', text: 'مزاجي اليوم: ' },
] as const;
const QUICK_COMMENT_CHIPS = ['كفو', 'جميل', 'مبدع', 'صحيح', 'الله يسعدك'] as const;
const MAX_MOMENT_CHARS = 600;
const EXPAND_CHAR_THRESHOLD = 240;

type FeedMode = 'suggested' | 'following' | 'saved' | 'people';
type SortMode = 'latest' | 'popular';
type ReportReason = 'spam' | 'harassment' | 'hate' | 'sexual' | 'violence' | 'other';

function tagAccentClass(tag?: string): string {
  if (tag === 'تحدي') return 'text-[#B47709] dark:text-[#F5B82E]';
  if (tag === 'تصميم') return 'text-[#0F766E] dark:text-[#5EEAD4]';
  if (tag === 'ألعاب') return 'text-[#7C3AED] dark:text-[#A78BFA]';
  if (tag === 'سوالف') return 'text-[#BE185D] dark:text-[#F472B6]';
  return 'text-[#0D9488] dark:text-[#2DD4BF]';
}

function isLongPost(text: string): boolean {
  if (text.length > EXPAND_CHAR_THRESHOLD) return true;
  return text.split('\n').length > 5;
}

function scoreMoment(m: MomentPost, likeDelta = 0): number {
  return (
    Math.max(0, (m.likesCount || 0) + likeDelta) +
    (m.commentsCount || 0) * 2 +
    (m.giftsCount || 0) * 3
  );
}

const glassCardClass =
  'relative rounded-[24px] bg-white/92 dark:bg-[#0D101B]/58 dark:backdrop-blur-xl border border-black/[0.07] dark:border-white/[0.11] shadow-[0_6px_22px_rgba(15,23,42,0.045)] dark:shadow-[0_12px_34px_rgba(0,0,0,0.42),inset_0_1px_0_rgba(255,255,255,0.08)]';

const CharProgressRing: React.FC<{ value: number; max: number }> = ({ value, max }) => {
  const ratio = Math.min(1, value / max);
  const r = 9;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - ratio);
  const remaining = max - value;
  const stroke = remaining <= 20 ? '#FB7185' : remaining <= 100 ? '#F5B82E' : '#2DD4BF';

  return (
    <div className="inline-flex items-center gap-2 select-none" aria-live="polite">
      <span
        className={`text-[11px] tabular-nums font-semibold ${
          remaining <= 20
            ? 'text-[#FB7185]'
            : remaining <= 100
              ? 'text-[#F5B82E]'
              : 'text-[#8C8C9A]'
        }`}
      >
        {value}/{max}
      </span>
      <svg width="22" height="22" viewBox="0 0 22 22" className="-rotate-90 shrink-0" aria-hidden="true">
        <circle cx="11" cy="11" r={r} fill="none" stroke="rgba(148,163,184,0.22)" strokeWidth="2.2" />
        <circle
          cx="11"
          cy="11"
          r={r}
          fill="none"
          stroke={stroke}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 140ms ease, stroke 140ms ease' }}
        />
      </svg>
    </div>
  );
};

export const MomentsView: React.FC<{
  profile: UserProfile;
  wallet?: WalletData | null;
  blockedIds: Set<string>;
  isActive?: boolean;
  activeRoom?: InviteRoomOption | null;
  onOpenUserProfile: (userId: string) => void;
  onOpenConversation: (conversationId: string, partnerName: string) => void;
  onOpenRoomById?: (roomId: string) => void;
  onBack?: () => void;
}> = ({
  profile,
  wallet = null,
  blockedIds,
  isActive = true,
  activeRoom = null,
  onOpenUserProfile,
  onOpenConversation,
  onOpenRoomById,
  onBack,
}) => {
  const { isDark } = useTheme();
  const { showToast } = useToast();

  const [feedMode, setFeedMode] = useState<FeedMode>('suggested');
  const [selectedTag, setSelectedTag] = useState<string>('الكل');
  const [onlyMine, setOnlyMine] = useState(false);
  const [sortMode, setSortMode] = useState<SortMode>('latest');
  const [feedSearchOpen, setFeedSearchOpen] = useState(false);
  const [feedSearch, setFeedSearch] = useState('');

  const [liveMoments, setLiveMoments] = useState<MomentPost[]>(() => {
    return getCachedValue<MomentPost[]>('moments_feed_v1', { allowStale: true }) ?? [];
  });
  const [olderMoments, setOlderMoments] = useState<MomentPost[]>([]);
  const [hasMoreMoments, setHasMoreMoments] = useState(false);
  const [loadingMoreMoments, setLoadingMoreMoments] = useState(false);
  const momentsCursorRef = useRef<QueryDocumentSnapshot<DocumentData> | null>(null);
  const checkedMetaRef = useRef<Set<string>>(new Set());
  const reactingIdsRef = useRef<Set<string>>(new Set());

  const [myReactions, setMyReactions] = useState<Record<string, MomentReactionEmoji>>({});
  const [likeDeltas, setLikeDeltas] = useState<Record<string, number>>({});
  const [rxPickerId, setRxPickerId] = useState<string | null>(null);
  const [myPollVotes, setMyPollVotes] = useState<Record<string, number>>({});
  const [votingIds, setVotingIds] = useState<Set<string>>(new Set());

  const [burstHeartId, setBurstHeartId] = useState<{ id: string; nonce: number } | null>(null);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [loadingMoments, setLoadingMoments] = useState<boolean>(() => {
    const cached = getCachedValue<MomentPost[]>('moments_feed_v1', { allowStale: true });
    return !cached || cached.length === 0;
  });
  const [lightboxMedia, setLightboxMedia] = useState<{ url: string; caption?: string } | null>(null);
  const [giftTarget, setGiftTarget] = useState<MomentPost | null>(null);
  const [reportTarget, setReportTarget] = useState<MomentPost | null>(null);
  const [reportReason, setReportReason] = useState<ReportReason>('spam');
  const [reportDetails, setReportDetails] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);

  // Synced bookmarks (Firestore + localStorage instant boot)
  const [savedIds, setSavedIds] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem(`fff_saved_moments_${profile.id}`);
      return raw ? new Set(JSON.parse(raw) as string[]) : new Set();
    } catch {
      return new Set();
    }
  });

  // Hidden moments (client-side preference)
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem(`fff_hidden_moments_${profile.id}`);
      return raw ? new Set(JSON.parse(raw) as string[]) : new Set();
    } catch {
      return new Set();
    }
  });

  // Compose / Edit state
  const composeTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const composeFileRef = useRef<HTMLInputElement | null>(null);
  const [composeOpen, setComposeOpen] = useState(false);
  const [editingMoment, setEditingMoment] = useState<MomentPost | null>(null);
  const [newContent, setNewContent] = useState('');
  const [newTag, setNewTag] = useState<string>(MOMENT_TAGS[0]);
  const [attachImage, setAttachImage] = useState('');
  const [processingImg, setProcessingImg] = useState(false);
  const [attachSong, setAttachSong] = useState<MomentSongAttachment | null>(null);
  const [songPickerOpen, setSongPickerOpen] = useState(false);
  const [pollEnabled, setPollEnabled] = useState(false);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState<string[]>(['', '']);
  const [attachRoom, setAttachRoom] = useState<InviteRoomOption | null>(null);
  const [roomPickerOpen, setRoomPickerOpen] = useState(false);
  const [mentionPickerOpen, setMentionPickerOpen] = useState(false);
  const [posting, setPosting] = useState(false);

  // Comments Sheet state
  const [activeMoment, setActiveMoment] = useState<MomentPost | null>(null);
  const [comments, setComments] = useState<MomentComment[]>([]);
  const [commentInput, setCommentInput] = useState('');
  const [commentReplyTo, setCommentReplyTo] = useState<{ id: string; name: string } | null>(null);
  const [likedCommentIds, setLikedCommentIds] = useState<Set<string>>(new Set());
  const checkedCommentLikesRef = useRef<Set<string>>(new Set());
  const [sendingComment, setSendingComment] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<MomentPost | null>(null);

  // People & Stories state
  const [people, setPeople] = useState<UserProfile[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [peopleFilter, setPeopleFilter] = useState<'all' | 'vip'>('all');
  const [followingIds, setFollowingIds] = useState<Set<string>>(new Set());
  const [pendingFriendIds, setPendingFriendIds] = useState<Set<string>>(new Set());
  const [busyPersonId, setBusyPersonId] = useState<string | null>(null);

  const [activeStories, setActiveStories] = useState<StoryItem[]>([]);
  const [highlightStories, setHighlightStories] = useState<StoryItem[]>([]);
  const [storyComposeOpen, setStoryComposeOpen] = useState(false);
  const [storyViewerAuthorId, setStoryViewerAuthorId] = useState<string | null>(null);
  const [seenStoryIds, setSeenStoryIds] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem(`fff_seen_stories_${profile.id}`);
      return raw ? new Set(JSON.parse(raw) as string[]) : new Set();
    } catch {
      return new Set();
    }
  });

  // Close menus / reaction picker on outside click or Escape
  useEffect(() => {
    if (!openMenuId && !rxPickerId) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (openMenuId && !target?.closest('[data-moment-menu]')) setOpenMenuId(null);
      if (rxPickerId && !target?.closest('[data-rx-picker]')) setRxPickerId(null);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenuId(null);
        setRxPickerId(null);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [openMenuId, rxPickerId]);

  useEffect(() => {
    if (!burstHeartId) return;
    const timer = window.setTimeout(() => setBurstHeartId(null), 760);
    return () => window.clearTimeout(timer);
  }, [burstHeartId]);

  // Live synced saved moments
  useEffect(() => {
    if (!isActive) return;
    const q = query(collection(db, 'profiles', profile.id, 'savedMoments'), limit(120));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const next = new Set(snap.docs.map((d) => d.id));
        setSavedIds(next);
        try {
          localStorage.setItem(`fff_saved_moments_${profile.id}`, JSON.stringify(Array.from(next)));
        } catch {
          // ignore quota
        }
      },
      () => {
        // non-blocking fallback to localStorage
      }
    );
    return unsub;
  }, [profile.id, isActive]);

  // Live Moments Feed
  useEffect(() => {
    if (!isActive) return;
    const q = query(collection(db, 'moments'), orderBy('createdAt', 'desc'), limit(20));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const fresh = snap.docs.map((d) => ({ ...(d.data() as Omit<MomentPost, 'id'>), id: d.id }));
        setLiveMoments(fresh);
        setCachedValue('moments_feed_v1', fresh, 2 * 60 * 1000);
        setLikeDeltas({});
        if (!momentsCursorRef.current && snap.docs.length > 0) {
          momentsCursorRef.current = snap.docs[snap.docs.length - 1];
          setHasMoreMoments(snap.docs.length === 20);
        } else if (snap.docs.length < 20 && olderMoments.length === 0) {
          setHasMoreMoments(false);
        }
        setLoadingMoments(false);
      },
      (err) => {
        setLoadingMoments(false);
        handleFirestoreError(err, OperationType.LIST, 'moments');
      }
    );
    return unsub;
  }, [isActive]);

  const moments = useMemo(() => {
    const seen = new Set(liveMoments.map((m) => m.id));
    return [...liveMoments, ...olderMoments.filter((m) => !seen.has(m.id))];
  }, [liveMoments, olderMoments]);

  // Keep activeMoment comments sheet synced
  useEffect(() => {
    if (!activeMoment) return;
    const updated = moments.find((m) => m.id === activeMoment.id);
    if (
      updated &&
      (updated.commentsCount !== activeMoment.commentsCount || updated.content !== activeMoment.content)
    ) {
      setActiveMoment(updated);
    }
  }, [moments, activeMoment]);

  const handleLoadMoreMoments = async () => {
    if (!momentsCursorRef.current || loadingMoreMoments) return;
    setLoadingMoreMoments(true);
    try {
      const snap = await getDocs(
        query(
          collection(db, 'moments'),
          orderBy('createdAt', 'desc'),
          startAfter(momentsCursorRef.current),
          limit(15)
        )
      );
      const nextPage = snap.docs.map((d) => ({ ...(d.data() as Omit<MomentPost, 'id'>), id: d.id }));
      setOlderMoments((prev) => {
        const seen = new Set(prev.map((m) => m.id));
        return [...prev, ...nextPage.filter((m) => !seen.has(m.id))];
      });
      momentsCursorRef.current = snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null;
      setHasMoreMoments(snap.docs.length === 15);
    } catch {
      showToast('تعذر تحميل المزيد من اللحظات.', 'error');
    } finally {
      setLoadingMoreMoments(false);
    }
  };

  // Load community profiles
  useEffect(() => {
    getDocs(
      query(
        collection(db, 'profiles'),
        where('isBanned', '==', false),
        orderBy('vipPoints', 'desc'),
        limit(30)
      )
    )
      .then((snap) => setPeople(snap.docs.map((d) => d.data() as UserProfile)))
      .catch(() => {
        // Silent load
      });
  }, []);

  // Load live unexpired 24h stories
  useEffect(() => {
    if (!isActive) return;
    const q = query(
      collection(db, 'stories'),
      where('expiresAtMs', '>', Date.now()),
      orderBy('expiresAtMs', 'asc'),
      limit(40)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const now = Date.now();
        setActiveStories(
          snap.docs
            .map((d) => ({ ...(d.data() as Omit<StoryItem, 'id'>), id: d.id }))
            .filter((s) => s.expiresAtMs > now)
        );
      },
      () => {
        // non-blocking
      }
    );
    return unsub;
  }, [isActive]);

  // Load Highlighted stories (remain visible past 24h)
  useEffect(() => {
    if (!isActive) return;
    const q = query(collection(db, 'stories'), where('isHighlight', '==', true), limit(20));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setHighlightStories(
          snap.docs.map((d) => ({ ...(d.data() as Omit<StoryItem, 'id'>), id: d.id }))
        );
      },
      () => {
        // non-blocking
      }
    );
    return unsub;
  }, [isActive]);

  // Friendships listener
  useEffect(() => {
    if (!isActive) return;
    const q = query(
      collection(db, 'friendships'),
      where('users', 'array-contains', profile.id),
      orderBy('updatedAt', 'desc'),
      limit(60)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const next = new Set<string>();
        const nextPending = new Set<string>();
        snap.docs.forEach((d) => {
          const data = d.data() as { users: string[]; status: string };
          if (data.status === 'accepted') {
            data.users.forEach((u) => {
              if (u !== profile.id) next.add(u);
            });
          } else if (data.status === 'pending') {
            data.users.forEach((u) => {
              if (u !== profile.id) nextPending.add(u);
            });
          }
        });
        setFollowingIds(next);
        setPendingFriendIds(nextPending);
      },
      () => {
        // ignore
      }
    );
    return unsub;
  }, [profile.id, isActive]);

  // Check user's reaction emoji & poll vote for unchecked moments
  useEffect(() => {
    if (moments.length === 0) return;
    const unchecked = moments.filter((m) => !checkedMetaRef.current.has(m.id)).slice(0, 25);
    if (unchecked.length === 0) return;

    let active = true;
    const checkMeta = async () => {
      const rxFound: Record<string, MomentReactionEmoji> = {};
      const voteFound: Record<string, number> = {};
      await Promise.all(
        unchecked.map(async (m) => {
          checkedMetaRef.current.add(m.id);
          try {
            const lSnap = await getDoc(doc(db, 'moments', m.id, 'likes', profile.id));
            if (lSnap.exists()) {
              const e = (lSnap.data().emoji as MomentReactionEmoji | undefined) || '❤️';
              rxFound[m.id] = e;
            }
          } catch {
            // ignore
          }
          if (m.pollOptions && m.pollOptions.length >= 2) {
            try {
              const vSnap = await getDoc(doc(db, 'moments', m.id, 'votes', profile.id));
              if (vSnap.exists()) {
                const idx = vSnap.data().optionIndex;
                if (typeof idx === 'number') voteFound[m.id] = idx;
              }
            } catch {
              // ignore
            }
          }
        })
      );
      if (!active) return;
      if (Object.keys(rxFound).length > 0) {
        setMyReactions((prev) => ({ ...prev, ...rxFound }));
      }
      if (Object.keys(voteFound).length > 0) {
        setMyPollVotes((prev) => ({ ...prev, ...voteFound }));
      }
    };
    void checkMeta();
    return () => {
      active = false;
    };
  }, [moments, profile.id]);

  // Comments listener
  useEffect(() => {
    if (!isActive || !activeMoment) {
      if (!activeMoment) {
        setComments([]);
        setCommentReplyTo(null);
      }
      return;
    }
    const q = query(
      collection(db, 'moments', activeMoment.id, 'comments'),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        setComments(
          snap.docs
            .map((d) => ({ ...(d.data() as Omit<MomentComment, 'id'>), id: d.id }))
            .reverse()
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `moments/${activeMoment.id}/comments`)
    );
    return unsub;
  }, [activeMoment?.id, isActive]);

  // Check liked state on loaded comments
  useEffect(() => {
    if (!activeMoment || comments.length === 0) return;
    const unchecked = comments
      .filter((c) => !checkedCommentLikesRef.current.has(`${activeMoment.id}_${c.id}`))
      .slice(0, 25);
    if (unchecked.length === 0) return;
    let active = true;
    void Promise.all(
      unchecked.map(async (c) => {
        const key = `${activeMoment.id}_${c.id}`;
        checkedCommentLikesRef.current.add(key);
        try {
          const snap = await getDoc(doc(db, 'moments', activeMoment.id, 'comments', c.id, 'likes', profile.id));
          return snap.exists() ? c.id : null;
        } catch {
          return null;
        }
      })
    ).then((ids) => {
      if (!active) return;
      const valid = ids.filter((x): x is string => Boolean(x));
      if (valid.length > 0) {
        setLikedCommentIds((prev) => {
          const next = new Set(prev);
          valid.forEach((id) => next.add(id));
          return next;
        });
      }
    });
    return () => {
      active = false;
    };
  }, [activeMoment?.id, comments, profile.id]);

  // Real topic counts
  const topicCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    moments.forEach((m) => {
      if (blockedIds.has(m.authorId) || hiddenIds.has(m.id)) return;
      const t = m.tag || 'لحظتي';
      counts[t] = (counts[t] || 0) + 1;
    });
    return counts;
  }, [moments, blockedIds, hiddenIds]);

  const myMomentsCount = useMemo(
    () => moments.filter((m) => m.authorId === profile.id).length,
    [moments, profile.id]
  );

  // Spotlight ("أبرز لحظة اليوم")
  const spotlightMoment = useMemo(() => {
    const eligible = moments.filter(
      (m) => !blockedIds.has(m.authorId) && !hiddenIds.has(m.id) && scoreMoment(m, likeDeltas[m.id] || 0) > 0
    );
    if (eligible.length === 0) return null;
    return [...eligible].sort(
      (a, b) => scoreMoment(b, likeDeltas[b.id] || 0) - scoreMoment(a, likeDeltas[a.id] || 0)
    )[0];
  }, [moments, blockedIds, hiddenIds, likeDeltas]);

  const visibleMoments = useMemo(() => {
    const q = feedSearch.trim().toLowerCase();
    let list = moments.filter((m) => !blockedIds.has(m.authorId) && !hiddenIds.has(m.id));
    if (feedMode === 'following') {
      list = list.filter((m) => m.authorId === profile.id || followingIds.has(m.authorId));
    } else if (feedMode === 'saved') {
      list = list.filter((m) => savedIds.has(m.id));
    }
    if (onlyMine) {
      list = list.filter((m) => m.authorId === profile.id);
    }
    if (selectedTag !== 'الكل') {
      list = list.filter((m) => (m.tag || 'لحظتي') === selectedTag);
    }
    if (q) {
      list = list.filter(
        (m) =>
          m.content.toLowerCase().includes(q) ||
          m.authorName.toLowerCase().includes(q) ||
          (m.tag || '').toLowerCase().includes(q) ||
          (m.pollQuestion || '').toLowerCase().includes(q) ||
          (m.songTitle || '').toLowerCase().includes(q) ||
          (m.songArtist || '').toLowerCase().includes(q)
      );
    }
    if (sortMode === 'popular') {
      list = [...list].sort(
        (a, b) => scoreMoment(b, likeDeltas[b.id] || 0) - scoreMoment(a, likeDeltas[a.id] || 0)
      );
    } else {
      // Float pinned moments to top in latest view
      list = [...list].sort((a, b) => Number(Boolean(b.isPinned)) - Number(Boolean(a.isPinned)));
    }
    return list;
  }, [
    moments,
    blockedIds,
    hiddenIds,
    feedMode,
    profile.id,
    followingIds,
    savedIds,
    onlyMine,
    selectedTag,
    feedSearch,
    sortMode,
    likeDeltas,
  ]);

  // Merge active 24h stories + Highlights deduplicated
  const storyGroups = useMemo<StoryAuthorGroup[]>(() => {
    const seenStory = new Set<string>();
    const combined: StoryItem[] = [];
    for (const s of [...activeStories, ...highlightStories]) {
      if (seenStory.has(s.id) || blockedIds.has(s.authorId)) continue;
      seenStory.add(s.id);
      combined.push(s);
    }
    combined.sort((a, b) => (b.isHighlight ? 1 : 0) - (a.isHighlight ? 1 : 0) || a.expiresAtMs - b.expiresAtMs);

    const map = new Map<string, StoryAuthorGroup>();
    for (const st of combined) {
      const existing = map.get(st.authorId);
      if (existing) {
        existing.stories.push(st);
        if (st.isHighlight) existing.hasHighlight = true;
      } else {
        map.set(st.authorId, {
          authorId: st.authorId,
          authorName: st.authorName,
          authorAvatar: st.authorAvatar,
          authorVipLevel: st.authorVipLevel,
          authorFrameId: st.authorFrameId,
          hasHighlight: Boolean(st.isHighlight),
          stories: [st],
        });
      }
    }
    const list = Array.from(map.values());
    return list.sort((a, b) => {
      if (a.authorId === profile.id) return -1;
      if (b.authorId === profile.id) return 1;
      const aUnseen = a.stories.some((s) => !seenStoryIds.has(s.id)) ? 1 : 0;
      const bUnseen = b.stories.some((s) => !seenStoryIds.has(s.id)) ? 1 : 0;
      return bUnseen - aUnseen || Number(Boolean(b.hasHighlight)) - Number(Boolean(a.hasHighlight));
    });
  }, [activeStories, highlightStories, blockedIds, profile.id, seenStoryIds]);

  const myStoryGroup = useMemo(
    () => storyGroups.find((g) => g.authorId === profile.id) || null,
    [storyGroups, profile.id]
  );

  const otherStoryGroups = useMemo(
    () => storyGroups.filter((g) => g.authorId !== profile.id),
    [storyGroups, profile.id]
  );

  const unseenStoryCount = useMemo(
    () => otherStoryGroups.filter((g) => g.stories.some((s) => !seenStoryIds.has(s.id))).length,
    [otherStoryGroups, seenStoryIds]
  );

  const storyProfiles = useMemo(() => {
    const hasStoryIds = new Set(storyGroups.map((g) => g.authorId));
    return people
      .filter((p) => p.id !== profile.id && !blockedIds.has(p.id) && !hasStoryIds.has(p.id))
      .slice(0, 10);
  }, [people, profile.id, blockedIds, storyGroups]);

  const sidebarSuggestions = useMemo(
    () =>
      people
        .filter((p) => p.id !== profile.id && !blockedIds.has(p.id) && !followingIds.has(p.id))
        .slice(0, 4),
    [people, profile.id, blockedIds, followingIds]
  );

  const filteredPeople = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return people.filter((p) => {
      if (p.id === profile.id || blockedIds.has(p.id)) return false;
      if (peopleFilter === 'vip' && vipLevelFor(p.vipPoints) <= 0) return false;
      if (!q) return true;
      return p.displayName.toLowerCase().includes(q) || matchesPublicIdQuery(p.publicId, q);
    });
  }, [people, searchTerm, peopleFilter, profile.id, blockedIds]);

  // Handlers
  const handleMarkStorySeen = (storyId: string) => {
    setSeenStoryIds((prev) => {
      if (prev.has(storyId)) return prev;
      const next = new Set(prev);
      next.add(storyId);
      try {
        localStorage.setItem(
          `fff_seen_stories_${profile.id}`,
          JSON.stringify(Array.from(next).slice(-120))
        );
      } catch {
        // ignore
      }
      return next;
    });
    void recordStoryView(storyId, profile.id, {
      name: profile.displayName,
      avatar: profile.avatarUrl,
      vipLevel: vipLevelFor(profile.vipPoints),
    });
  };

  const handlePublishStory = async (payload: {
    text: string;
    imageUrl: string;
    bgStyle: StoryBgStyle;
  }) => {
    await createStory({
      profile,
      text: payload.text,
      imageUrl: payload.imageUrl,
      bgStyle: payload.bgStyle,
    });
    showToast('تم نشر قصتك لمدة 24 ساعة!', 'success');
  };

  const handleDeleteStory = async (storyId: string) => {
    try {
      await deleteStory(storyId);
      showToast('تم حذف القصة.', 'success');
    } catch {
      showToast('تعذر حذف القصة.', 'error');
    }
  };

  const handleStoryHighlightToggled = (storyId: string, isHighlight: boolean) => {
    setActiveStories((prev) => prev.map((s) => (s.id === storyId ? { ...s, isHighlight } : s)));
    setHighlightStories((prev) =>
      isHighlight ? prev : prev.filter((s) => s.id !== storyId)
    );
  };

  const handleReplyToStoryAuthor = async (
    authorId: string,
    authorName: string,
    quickText?: string
  ) => {
    try {
      const targetSnap = await getDoc(doc(db, 'profiles', authorId));
      const targetProfile: UserProfile = targetSnap.exists()
        ? (targetSnap.data() as UserProfile)
        : ({ ...profile, id: authorId, displayName: authorName, avatarUrl: '' } as UserProfile);
      const cid = await getOrCreateConversation(profile, targetProfile);
      if (quickText && quickText.trim()) {
        await sendDirectMessage(cid, profile.id, quickText.trim());
        showToast('تم إرسال ردك في الخاص.', 'success');
      }
      onOpenConversation(cid, targetProfile.displayName || authorName);
    } catch {
      showToast('تعذر إرسال الرد الآن.', 'error');
    }
  };

  const resetComposeAttachments = () => {
    setAttachImage('');
    setAttachSong(null);
    setPollEnabled(false);
    setPollQuestion('');
    setPollOptions(['', '']);
    setAttachRoom(null);
    setMentionPickerOpen(false);
  };

  const openComposeModal = (preset?: {
    tag?: string;
    openImage?: boolean;
    openPoll?: boolean;
    openSong?: boolean;
    openRoom?: boolean;
  }) => {
    setEditingMoment(null);
    setNewContent('');
    setNewTag(preset?.tag || MOMENT_TAGS[0]);
    resetComposeAttachments();
    if (preset?.openPoll) setPollEnabled(true);
    setComposeOpen(true);
    if (preset?.openImage) {
      window.setTimeout(() => composeFileRef.current?.click(), 180);
    } else if (preset?.openSong) {
      window.setTimeout(() => setSongPickerOpen(true), 180);
    } else if (preset?.openRoom) {
      window.setTimeout(() => setRoomPickerOpen(true), 180);
    }
  };

  const openEditModal = (m: MomentPost) => {
    setOpenMenuId(null);
    setEditingMoment(m);
    setNewContent(m.content);
    setNewTag(m.tag || MOMENT_TAGS[0]);
    resetComposeAttachments();
    setComposeOpen(true);
  };

  const closeComposeModal = () => {
    setComposeOpen(false);
    setEditingMoment(null);
    setNewContent('');
    resetComposeAttachments();
  };

  const handlePickComposeImage = async (file: File | undefined) => {
    if (!file) return;
    setProcessingImg(true);
    try {
      const processed = await processChatImageFile(file);
      setAttachImage(processed.dataUrl);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'تعذر تجهيز الصورة.', 'error');
    } finally {
      setProcessingImg(false);
    }
  };

  const handleSubmitMoment = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newContent.trim();
    const cleanPollOpts = pollEnabled
      ? pollOptions.map((o) => o.trim()).filter((o) => o.length > 0)
      : [];

    if (editingMoment) {
      if (!trimmed) return;
      setPosting(true);
      try {
        await updateMoment(editingMoment.id, trimmed, newTag);
        setOlderMoments((prev) =>
          prev.map((m) => (m.id === editingMoment.id ? { ...m, content: trimmed, tag: newTag } : m))
        );
        showToast('تم تحديث لحظتك بنجاح.', 'success');
        closeComposeModal();
      } catch {
        showToast('تعذر تعديل اللحظة.', 'error');
      } finally {
        setPosting(false);
      }
      return;
    }

    if (pollEnabled && cleanPollOpts.length < 2) {
      showToast('أضف خيارين على الأقل للاستطلاع.', 'error');
      return;
    }
    if (!trimmed && !attachImage && !attachSong && cleanPollOpts.length < 2 && !attachRoom) {
      showToast('اكتب نصاً أو أرفق صورة/أغنية/استطلاعاً.', 'error');
      return;
    }

    setPosting(true);
    try {
      await createMoment({
        profile,
        content: trimmed,
        tag: newTag,
        imageUrl: attachImage || undefined,
        song: attachSong || undefined,
        pollQuestion: pollEnabled ? pollQuestion.trim() || 'ما رأيكم؟' : undefined,
        pollOptions: pollEnabled ? cleanPollOpts : undefined,
        inviteRoom: attachRoom || undefined,
      });
      showToast('تم نشر لحظتك بنجاح!', 'success');
      closeComposeModal();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'تعذر نشر اللحظة.', 'error');
    } finally {
      setPosting(false);
    }
  };

  const handleReact = async (momentId: string, emoji: MomentReactionEmoji, onlyAdd = false) => {
    if (reactingIdsRef.current.has(momentId)) return;
    const prevEmoji = myReactions[momentId];
    if (onlyAdd && prevEmoji) return;

    reactingIdsRef.current.add(momentId);
    checkedMetaRef.current.add(momentId);
    setRxPickerId(null);

    const removing = prevEmoji === emoji;
    const adding = !prevEmoji;

    setMyReactions((prev) => {
      const next = { ...prev };
      if (removing) delete next[momentId];
      else next[momentId] = emoji;
      return next;
    });
    if (adding || removing) {
      setLikeDeltas((prev) => ({
        ...prev,
        [momentId]: (prev[momentId] || 0) + (adding ? 1 : -1),
      }));
    }

    // Optimistic rx* count patch on liveMoments for snappy UI
    const patchMomentRx = (list: MomentPost[], dir: 1 | -1) =>
      list.map((m) => {
        if (m.id !== momentId) return m;
        const next = { ...m };
        if (adding) {
          const k = MOMENT_RX_FIELD_MAP[emoji];
          next[k] = Math.max(0, (next[k] || 0) + dir);
        } else if (removing) {
          const k = MOMENT_RX_FIELD_MAP[emoji];
          next[k] = Math.max(0, (next[k] || 0) - dir);
        } else if (prevEmoji) {
          const pk = MOMENT_RX_FIELD_MAP[prevEmoji];
          const nk = MOMENT_RX_FIELD_MAP[emoji];
          if ((next[pk] || 0) > 0 || dir === -1) {
            next[pk] = Math.max(0, (next[pk] || 0) - dir);
            next[nk] = Math.max(0, (next[nk] || 0) + dir);
          }
        }
        return next;
      });
    setLiveMoments((prev) => patchMomentRx(prev, 1));

    try {
      await setMomentReaction(momentId, profile.id, emoji);
    } catch {
      setMyReactions((prev) => {
        const next = { ...prev };
        if (prevEmoji) next[momentId] = prevEmoji;
        else delete next[momentId];
        return next;
      });
      if (adding || removing) {
        setLikeDeltas((prev) => ({
          ...prev,
          [momentId]: (prev[momentId] || 0) + (adding ? -1 : 1),
        }));
      }
      setLiveMoments((prev) => patchMomentRx(prev, -1));
      showToast('تعذر تحديث التفاعل.', 'error');
    } finally {
      reactingIdsRef.current.delete(momentId);
    }
  };

  const handleDoubleTapLike = (momentId: string) => {
    setBurstHeartId({ id: momentId, nonce: Date.now() });
    void handleReact(momentId, '❤️', true);
  };

  const handleVotePoll = async (momentId: string, optionIndex: number) => {
    if (votingIds.has(momentId) || typeof myPollVotes[momentId] === 'number') return;
    setVotingIds((prev) => new Set(prev).add(momentId));
    setMyPollVotes((prev) => ({ ...prev, [momentId]: optionIndex }));
    try {
      const ok = await voteMomentPoll(momentId, profile.id, optionIndex);
      if (!ok) {
        showToast('لقد صوّتت في هذا الاستطلاع مسبقاً.', 'gold');
      } else {
        showToast('تم تسجيل صوتك!', 'success');
      }
    } catch {
      setMyPollVotes((prev) => {
        const next = { ...prev };
        delete next[momentId];
        return next;
      });
      showToast('تعذر تسجيل التصويت.', 'error');
    } finally {
      setVotingIds((prev) => {
        const next = new Set(prev);
        next.delete(momentId);
        return next;
      });
    }
  };

  const handleSendGiftToMoment = async (moment: MomentPost, gift: GiftDefinition) => {
    try {
      await sendMomentGift({
        momentId: moment.id,
        sender: profile,
        recipientId: moment.authorId,
        recipientName: moment.authorName,
        gift,
      });
      showToast(`تم إرسال ${gift.emoji} ${gift.name} إلى ${moment.authorName}!`, 'gold');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'تعذر إرسال الهدية.', 'error');
    }
  };

  const handleTogglePin = async (m: MomentPost) => {
    setOpenMenuId(null);
    const nextPinned = !m.isPinned;
    try {
      await toggleMomentPin(m.id, nextPinned);
      showToast(nextPinned ? 'تم تثبيت اللحظة في الأعلى.' : 'تم إلغاء تثبيت اللحظة.', 'success');
    } catch {
      showToast('تعذر تحديث حالة التثبيت.', 'error');
    }
  };

  const handleToggleSave = async (momentId: string) => {
    setOpenMenuId(null);
    const willSave = !savedIds.has(momentId);
    setSavedIds((prev) => {
      const next = new Set(prev);
      if (willSave) next.add(momentId);
      else next.delete(momentId);
      try {
        localStorage.setItem(`fff_saved_moments_${profile.id}`, JSON.stringify(Array.from(next)));
      } catch {
        // ignore
      }
      return next;
    });
    showToast(willSave ? 'تم حفظ اللحظة ومزامنتها بحسابك.' : 'تمت إزالتها من المحفوظات.', 'success');
    try {
      await toggleSavedMoment(profile.id, momentId, willSave);
    } catch {
      // rollback
      setSavedIds((prev) => {
        const next = new Set(prev);
        if (willSave) next.delete(momentId);
        else next.add(momentId);
        return next;
      });
      showToast('تعذر مزامنة الحفظ الآن.', 'error');
    }
  };

  const handleHideMoment = (momentId: string) => {
    setOpenMenuId(null);
    setHiddenIds((prev) => {
      const next = new Set(prev);
      next.add(momentId);
      try {
        localStorage.setItem(`fff_hidden_moments_${profile.id}`, JSON.stringify(Array.from(next).slice(-120)));
      } catch {
        // ignore
      }
      return next;
    });
    showToast('تم إخفاء هذه اللحظة من قائمتك.', 'gold');
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTarget || submittingReport) return;
    setSubmittingReport(true);
    try {
      await submitReport({
        reporterId: profile.id,
        targetUserId: reportTarget.authorId,
        reason: reportReason,
        details: `[بلاغ عن لحظة: ${reportTarget.id}] ${reportDetails.trim() || reportTarget.content.slice(0, 120)}`,
      });
      handleHideMoment(reportTarget.id);
      setReportTarget(null);
      setReportDetails('');
      showToast('تم إرسال البلاغ للمراجعة بنجاح.', 'success');
    } catch {
      showToast('تعذر إرسال البلاغ حالياً.', 'error');
    } finally {
      setSubmittingReport(false);
    }
  };

  const handleCopyText = async (text: string) => {
    setOpenMenuId(null);
    try {
      await navigator.clipboard.writeText(text);
      showToast('تم نسخ نص اللحظة.', 'success');
    } catch {
      showToast('تعذر نسخ النص.', 'error');
    }
  };

  const handleShareMoment = async (m: MomentPost) => {
    const shareText = `${m.authorName}:\n${m.content}`;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: `لحظة من ${m.authorName}`, text: shareText });
        return;
      } catch {
        // fallback clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(shareText);
      showToast('تم نسخ المنشور للمشاركة.', 'success');
    } catch {
      showToast('تعذر مشاركة المنشور الآن.', 'error');
    }
  };

  const handleCopyAuthorId = async (publicId: number | string | null | undefined) => {
    const shortId = formatPublicId(publicId);
    try {
      await navigator.clipboard.writeText(shortId);
      showToast(`تم نسخ المعرّف: ${shortId}`, 'success');
    } catch {
      showToast(`رقم الـ ID: ${shortId}`, 'gold');
    }
  };

  const handleMessageAuthor = async (authorId: string, authorName: string) => {
    setOpenMenuId(null);
    try {
      const targetSnap = await getDoc(doc(db, 'profiles', authorId));
      const targetProfile: UserProfile = targetSnap.exists()
        ? (targetSnap.data() as UserProfile)
        : ({ ...profile, id: authorId, displayName: authorName, avatarUrl: '' } as UserProfile);
      const cid = await getOrCreateConversation(profile, targetProfile);
      onOpenConversation(cid, targetProfile.displayName || authorName);
    } catch {
      showToast('تعذر فتح المحادثة الآن.', 'error');
    }
  };

  const handleAddFriend = async (u: UserProfile) => {
    setBusyPersonId(u.id);
    try {
      await sendFriendRequest(profile, u);
      showToast(`تم إرسال طلب صداقة إلى ${u.displayName}`, 'success');
    } catch {
      showToast('تعذر إرسال طلب الصداقة.', 'error');
    } finally {
      setBusyPersonId(null);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMoment || !commentInput.trim() || sendingComment) return;
    const text = commentInput.trim();
    const reply = commentReplyTo;
    setCommentInput('');
    setCommentReplyTo(null);
    setSendingComment(true);
    try {
      await addMomentComment(activeMoment.id, profile, text, reply);
    } catch {
      setCommentInput(text);
      setCommentReplyTo(reply);
      showToast('تعذر إضافة التعليق.', 'error');
    } finally {
      setSendingComment(false);
    }
  };

  const handleToggleCommentLike = async (commentId: string) => {
    if (!activeMoment) return;
    const wasLiked = likedCommentIds.has(commentId);
    setLikedCommentIds((prev) => {
      const next = new Set(prev);
      if (wasLiked) next.delete(commentId);
      else next.add(commentId);
      return next;
    });
    try {
      await toggleMomentCommentLike(activeMoment.id, commentId, profile.id);
    } catch {
      setLikedCommentIds((prev) => {
        const next = new Set(prev);
        if (wasLiked) next.add(commentId);
        else next.delete(commentId);
        return next;
      });
    }
  };

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const isEditUnchanged = Boolean(
    editingMoment &&
      newContent.trim() === editingMoment.content.trim() &&
      newTag === (editingMoment.tag || MOMENT_TAGS[0])
  );

  const hasComposeAttachment =
    Boolean(attachImage) ||
    Boolean(attachSong) ||
    Boolean(attachRoom) ||
    (pollEnabled && pollOptions.filter((o) => o.trim().length > 0).length >= 2);

  const tabs: Array<{ id: FeedMode; label: string }> = [
    { id: 'suggested', label: 'الكل' },
    { id: 'following', label: 'أتابع' },
    { id: 'saved', label: 'محفوظة' },
    { id: 'people', label: 'المجتمع' },
  ];

  const resetFilters = () => {
    setSelectedTag('الكل');
    setOnlyMine(false);
    setFeedSearch('');
    setFeedMode('suggested');
  };

  const showSpotlight =
    feedMode === 'suggested' &&
    selectedTag === 'الكل' &&
    !onlyMine &&
    !feedSearch.trim() &&
    spotlightMoment &&
    !loadingMoments;

  return (
    <div className="relative min-h-screen bg-[#F5F3EE] dark:bg-[#06070D] pb-28 lg:pb-12 overflow-x-clip">
      {/* Subtle Ambient Glow (Dark Mode) */}
      <div aria-hidden="true" className="hidden dark:block pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute -top-28 right-[-8%] w-[340px] h-[340px] rounded-full bg-[#2DD4BF]/[0.055] blur-[120px]" />
        <div className="absolute bottom-[-10%] left-[-8%] w-[320px] h-[320px] rounded-full bg-[#F5B82E]/[0.04] blur-[125px]" />
      </div>

      {/* Detached Floating Smoked-Glass Header */}
      <header className="sticky top-0 z-30 pt-[max(0.5rem,env(safe-area-inset-top))] px-3.5 lg:px-6 pb-2 bg-gradient-to-b from-[#F5F3EE]/95 via-[#F5F3EE]/70 to-transparent dark:from-[#06070D]/88 dark:via-[#06070D]/45 dark:to-transparent pointer-events-none">
        <div className="max-w-5xl mx-auto pointer-events-auto rounded-[22px] px-2.5 py-2 flex items-center justify-between gap-2 bg-white/88 dark:bg-[#0D101B]/62 backdrop-blur-xl border border-black/[0.06] dark:border-white/[0.11] shadow-[0_6px_22px_rgba(15,23,42,0.06)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.48),inset_0_1px_0_rgba(255,255,255,0.1)]">
          <div className="flex items-center gap-1 min-w-0 overflow-x-auto no-scrollbar">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                aria-label="رجوع"
                className="w-9 h-9 rounded-full hover:bg-black/[0.06] dark:hover:bg-white/[0.08] flex items-center justify-center text-[#5C6070] hover:text-[#15161D] dark:text-[#A8B0C6] dark:hover:text-white cursor-pointer transition-colors shrink-0"
              >
                <ArrowRight className="w-5 h-5" />
              </button>
            )}
            <nav aria-label="أقسام اللحظات" className="flex items-center gap-0.5 shrink-0">
              {tabs.map((t) => {
                const active = feedMode === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setFeedMode(t.id)}
                    className={`min-h-[34px] px-3 sm:px-3.5 rounded-full text-xs font-extrabold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                      active
                        ? 'bg-[#15161D] text-white dark:bg-white/[0.14] dark:text-white dark:border dark:border-white/[0.14] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]'
                        : 'text-[#5C6070] hover:text-[#15161D] dark:text-[#8F96AD] dark:hover:text-white'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {feedMode !== 'people' && (
              <button
                type="button"
                onClick={() => {
                  setFeedSearchOpen((o) => {
                    if (o) setFeedSearch('');
                    return !o;
                  });
                }}
                aria-label="بحث في اللحظات"
                className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
                  feedSearchOpen || feedSearch
                    ? 'bg-[#0D9488]/15 text-[#0F766E] dark:bg-[#2DD4BF]/20 dark:text-[#5EEAD4]'
                    : 'text-[#5C6070] hover:bg-black/[0.06] dark:text-[#A0A8BE] dark:hover:bg-white/[0.08]'
                }`}
              >
                <Search className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => openComposeModal()}
              aria-label="نشر لحظة جديدة"
              className="min-h-[36px] px-3 rounded-full bg-gradient-to-l from-[#0D9488] to-[#14B8A6] dark:from-[#2DD4BF] dark:to-[#5EEAD4] text-white dark:text-[#04201C] text-xs font-black inline-flex items-center gap-1.5 shadow-[0_6px_18px_rgba(45,212,191,0.28)] active:scale-95 transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              <SquarePen className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">نشر</span>
            </button>
          </div>
        </div>

        {/* Collapsible Live Feed Search Bar */}
        {feedSearchOpen && feedMode !== 'people' && (
          <div className="max-w-5xl mx-auto mt-2 pointer-events-auto">
            <div className="relative">
              <Search className="w-4 h-4 text-[#7C8090] dark:text-[#8E95AC] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                autoFocus
                value={feedSearch}
                onChange={(e) => setFeedSearch(e.target.value)}
                placeholder="ابحث في النص، الوسم، أو اسم الكاتب..."
                className="w-full min-h-[42px] bg-white/92 dark:bg-[#0D101B]/68 dark:backdrop-blur-xl border border-black/[0.08] dark:border-white/[0.12] focus:border-[#0D9488]/60 dark:focus:border-[#2DD4BF]/60 rounded-[18px] pr-10 pl-10 text-sm text-[#15161D] dark:text-white placeholder:text-[#868B9C] dark:placeholder:text-[#8C93AC] outline-none shadow-[0_6px_18px_rgba(0,0,0,0.06)] dark:shadow-[0_10px_28px_rgba(0,0,0,0.4)]"
              />
              {feedSearch && (
                <button
                  type="button"
                  onClick={() => setFeedSearch('')}
                  aria-label="مسح البحث"
                  className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full hover:bg-black/[0.06] dark:hover:bg-white/[0.1] grid place-items-center text-[#6E7282] dark:text-[#A4A9BC] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="relative z-10 max-w-5xl mx-auto px-3.5 lg:px-6 pt-2 lg:grid lg:grid-cols-[minmax(0,1fr)_292px] lg:gap-6 lg:items-start">
        {/* Primary Feed Column */}
        <div className="min-w-0 space-y-3.5">
          {feedMode === 'people' ? (
            <div className="space-y-3">
              {/* Search + VIP Filter */}
              <div className="flex items-center gap-2">
                <div className="relative flex-1 min-w-0">
                  <Search className="w-4 h-4 text-[#7C8090] dark:text-[#8E95AC] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="ابحث بالاسم أو رقم الـ ID..."
                    className="w-full min-h-[44px] bg-white/92 dark:bg-[#0D101B]/58 dark:backdrop-blur-xl border border-black/[0.08] dark:border-white/[0.11] focus:border-[#0D9488]/55 dark:focus:border-[#2DD4BF]/55 rounded-[18px] pr-10 pl-10 text-sm text-[#15161D] dark:text-white placeholder:text-[#7C8090] dark:placeholder:text-[#8C93AC] outline-none transition-colors"
                  />
                  {searchTerm && (
                    <button
                      type="button"
                      onClick={() => setSearchTerm('')}
                      aria-label="مسح البحث"
                      className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full hover:bg-black/[0.06] dark:hover:bg-white/[0.08] text-[#5C6070] dark:text-[#9A9AA6] grid place-items-center cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-0.5 bg-black/[0.045] dark:bg-[#0D101B]/58 dark:backdrop-blur-xl p-1 rounded-[18px] border border-black/[0.06] dark:border-white/[0.11] shrink-0">
                  <button
                    type="button"
                    onClick={() => setPeopleFilter('all')}
                    className={`min-h-[36px] px-3 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                      peopleFilter === 'all'
                        ? 'bg-white text-[#15161D] shadow-sm dark:bg-white/[0.14] dark:text-white'
                        : 'text-[#5C6070] dark:text-[#8C93AC]'
                    }`}
                  >
                    الكل
                  </button>
                  <button
                    type="button"
                    onClick={() => setPeopleFilter('vip')}
                    className={`min-h-[36px] px-3 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                      peopleFilter === 'vip'
                        ? 'bg-[#F5B82E]/25 text-[#92580A] dark:bg-[#F5B82E]/20 dark:text-[#FDE68A]'
                        : 'text-[#5C6070] dark:text-[#8C93AC]'
                    }`}
                  >
                    VIP
                  </button>
                </div>
              </div>

              {filteredPeople.length === 0 ? (
                <div className={`${glassCardClass} py-14 px-5 text-center space-y-2`}>
                  <Users className="w-8 h-8 text-[#7C8090] dark:text-[#7C7C88] mx-auto" />
                  <p className="text-sm font-bold text-[#15161D] dark:text-white">لا توجد نتائج مطابقة</p>
                  <p className="text-xs text-[#5C6070] dark:text-[#8E8E9B]">جرّب البحث باسم آخر أو إزالة فلتر VIP.</p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredPeople.map((u) => {
                    const lvl = vipLevelFor(u.vipPoints);
                    const isFriend = followingIds.has(u.id);
                    const isPending = pendingFriendIds.has(u.id);
                    return (
                      <div
                        key={u.id}
                        className={`${glassCardClass} px-4 py-3 flex items-center justify-between gap-3 hover:border-[#0D9488]/25 dark:hover:border-white/[0.2] transition-colors`}
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <button
                            type="button"
                            aria-label={`عرض حساب ${u.displayName}`}
                            onClick={() => onOpenUserProfile(u.id)}
                            className="shrink-0 cursor-pointer rounded-full"
                          >
                            <GoldAvatar url={u.avatarUrl} name={u.displayName} size="md" frameId={u.activeFrameId} vipLevel={lvl} />
                          </button>
                          <div className="min-w-0 flex-1 space-y-1">
                            <button
                              type="button"
                              onClick={() => onOpenUserProfile(u.id)}
                              className="flex items-center gap-1.5 flex-wrap text-right cursor-pointer max-w-full"
                            >
                              <VipUsername name={u.displayName} vipLevel={lvl} className="font-bold text-[14px]" />
                              {lvl > 0 && <VipBadge level={lvl} size="sm" />}
                            </button>
                            <PublicIdBadge
                              publicId={u.publicId}
                              styleId={u.publicIdStyle}
                              size="xs"
                              onClick={() => void handleCopyAuthorId(u.publicId)}
                            />
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {isFriend ? (
                            <span className="text-[11px] font-bold text-[#0F766E] dark:text-[#2DD4BF] px-2">صديق</span>
                          ) : isPending ? (
                            <span className="text-[11px] font-semibold text-[#5C6070] dark:text-[#8E8E9B] px-2">معلق</span>
                          ) : (
                            <button
                              type="button"
                              aria-label="إضافة صديق"
                              disabled={busyPersonId === u.id}
                              onClick={() => void handleAddFriend(u)}
                              className="w-10 h-10 rounded-full text-[#0D9488] dark:text-[#2DD4BF] hover:bg-[#0D9488]/10 dark:hover:bg-[#2DD4BF]/12 flex items-center justify-center cursor-pointer transition-colors disabled:opacity-60"
                            >
                              {busyPersonId === u.id ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <UserPlus className="w-[18px] h-[18px]" />
                              )}
                            </button>
                          )}
                          <button
                            type="button"
                            aria-label="مراسلة"
                            onClick={async () => {
                              const cid = await getOrCreateConversation(profile, u);
                              onOpenConversation(cid, u.displayName);
                            }}
                            className="w-10 h-10 rounded-full text-[#4B4F5E] hover:text-[#15161D] hover:bg-black/[0.05] dark:text-[#D4D4DC] dark:hover:text-white dark:hover:bg-white/[0.08] flex items-center justify-center cursor-pointer transition-colors"
                          >
                            <MessageCircle className="w-[18px] h-[18px]" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <>
              {/* Minimal Stories Strip */}
              <section className="overflow-x-auto no-scrollbar -mx-1 px-1 py-1">
                <div className="flex items-center gap-3.5 min-w-max">
                  {/* My Story */}
                  <div className="relative flex flex-col items-center gap-1.5 w-[60px]">
                    <button
                      type="button"
                      onClick={() => {
                        if (myStoryGroup) setStoryViewerAuthorId(profile.id);
                        else setStoryComposeOpen(true);
                      }}
                      className="relative cursor-pointer"
                    >
                      <div
                        className={`p-[2px] rounded-full ${
                          myStoryGroup?.hasHighlight
                            ? 'bg-gradient-to-tr from-[#D97706] to-[#FDE68A]'
                            : myStoryGroup
                              ? 'bg-gradient-to-tr from-[#2DD4BF] to-[#F5B82E]'
                              : 'bg-black/[0.12] dark:bg-white/[0.14]'
                        }`}
                      >
                        <div className="p-[2px] rounded-full bg-[#F5F3EE] dark:bg-[#06070D]">
                          <GoldAvatar
                            url={profile.avatarUrl}
                            name={profile.displayName}
                            size="md"
                            frameId={profile.activeFrameId}
                          />
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      aria-label="إضافة قصة جديدة"
                      onClick={() => setStoryComposeOpen(true)}
                      className="absolute bottom-5 -left-0.5 w-5 h-5 rounded-full bg-[#0D9488] dark:bg-[#2DD4BF] border-2 border-[#F5F3EE] dark:border-[#06070D] flex items-center justify-center text-white dark:text-[#04201C] cursor-pointer"
                    >
                      <Plus className="w-3 h-3 stroke-[3]" />
                    </button>
                    <span className="text-[11px] font-semibold text-[#5C6070] dark:text-[#B4BACD] truncate max-w-full">
                      {myStoryGroup ? 'قصتي' : 'قصتك'}
                    </span>
                  </div>

                  {/* Active & Highlighted Stories */}
                  {otherStoryGroups.map((g) => {
                    const hasUnseen = g.stories.some((s) => !seenStoryIds.has(s.id));
                    return (
                      <button
                        key={g.authorId}
                        type="button"
                        onClick={() => setStoryViewerAuthorId(g.authorId)}
                        className="relative flex flex-col items-center gap-1.5 w-[60px] cursor-pointer group"
                      >
                        <div
                          className={`p-[2px] rounded-full transition-transform group-hover:scale-105 ${
                            g.hasHighlight
                              ? 'bg-gradient-to-tr from-[#D97706] to-[#FDE68A]'
                              : hasUnseen
                                ? 'bg-gradient-to-tr from-[#2DD4BF] to-[#F5B82E]'
                                : 'bg-black/[0.12] dark:bg-white/[0.15]'
                          }`}
                        >
                          <div className="p-[2px] rounded-full bg-[#F5F3EE] dark:bg-[#06070D]">
                            <GoldAvatar
                              url={g.authorAvatar}
                              name={g.authorName}
                              size="md"
                              frameId={g.authorFrameId}
                            />
                          </div>
                        </div>
                        {g.hasHighlight && (
                          <span className="absolute top-0 right-1 w-4 h-4 rounded-full bg-[#F5B82E] border-2 border-[#F5F3EE] dark:border-[#06070D] flex items-center justify-center text-black">
                            <Star className="w-2.5 h-2.5 fill-current" />
                          </span>
                        )}
                        <span
                          className={`text-[11px] truncate max-w-full ${
                            hasUnseen || g.hasHighlight
                              ? 'font-bold text-[#15161D] dark:text-white'
                              : 'font-medium text-[#5C6070] dark:text-[#8E96AD]'
                          }`}
                        >
                          {g.authorName}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Single-Line Quick Compose Bar */}
              <section className={`${glassCardClass} px-3.5 py-2.5 flex items-center gap-2.5`}>
                <button
                  type="button"
                  onClick={() => openComposeModal()}
                  className="flex-1 min-w-0 flex items-center gap-2.5 text-right cursor-pointer group"
                >
                  <GoldAvatar
                    url={profile.avatarUrl}
                    name={profile.displayName}
                    size="sm"
                    frameId={profile.activeFrameId}
                  />
                  <span className="text-[13.5px] text-[#6E7282] group-hover:text-[#15161D] dark:text-[#8E96AD] dark:group-hover:text-white transition-colors truncate">
                    اكتب لحظتك...
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => openComposeModal({ openImage: true })}
                  aria-label="إضافة صورة"
                  className="w-9 h-9 rounded-full hover:bg-black/[0.05] dark:hover:bg-white/[0.08] text-[#0D9488] dark:text-[#2DD4BF] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                >
                  <ImageIcon className="w-[18px] h-[18px]" />
                </button>
                <button
                  type="button"
                  onClick={() => openComposeModal()}
                  aria-label="نشر لحظة"
                  className="w-9 h-9 rounded-full bg-[#0D9488]/12 dark:bg-[#2DD4BF]/15 text-[#0F766E] dark:text-[#5EEAD4] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                >
                  <SquarePen className="w-4 h-4" />
                </button>
              </section>

              {/* Quiet Topic Filter Strip */}
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar px-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedTag('الكل');
                    setOnlyMine(false);
                  }}
                  className={`min-h-[30px] px-3 rounded-full text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    selectedTag === 'الكل' && !onlyMine
                      ? 'bg-[#15161D] text-white dark:bg-white/[0.14] dark:text-white'
                      : 'text-[#6E7282] hover:text-[#15161D] dark:text-[#8E96AD] dark:hover:text-white'
                  }`}
                >
                  الكل
                </button>
                <button
                  type="button"
                  onClick={() => setOnlyMine((v) => !v)}
                  className={`min-h-[30px] px-3 rounded-full text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    onlyMine
                      ? 'bg-[#0D9488]/14 text-[#0F766E] dark:bg-[#2DD4BF]/18 dark:text-[#5EEAD4]'
                      : 'text-[#6E7282] hover:text-[#15161D] dark:text-[#8E96AD] dark:hover:text-white'
                  }`}
                >
                  منشوراتي
                </button>
                {MOMENT_TAGS.map((tag) => {
                  const active = selectedTag === tag;
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setSelectedTag(active ? 'الكل' : tag)}
                      className={`min-h-[30px] px-3 rounded-full text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#15161D] text-white dark:bg-white/[0.14] dark:text-white'
                          : 'text-[#6E7282] hover:text-[#15161D] dark:text-[#8E96AD] dark:hover:text-white'
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>

              {/* Individual Calm Translucent Moment Cards */}
              {loadingMoments ? (
                <div className="space-y-3" aria-hidden="true">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className={`${glassCardClass} p-4 sm:p-5 space-y-3`}>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full fff-skeleton shrink-0" />
                        <div className="space-y-2 flex-1">
                          <div className="h-3.5 w-1/3 rounded-lg fff-skeleton" />
                          <div className="h-2.5 w-1/4 rounded-lg fff-skeleton" />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <div className="h-3.5 w-5/6 rounded-lg fff-skeleton" />
                        <div className="h-3.5 w-3/5 rounded-lg fff-skeleton" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : visibleMoments.length === 0 ? (
                <div className={`${glassCardClass} py-16 px-6 text-center space-y-3`}>
                  <div className="w-12 h-12 rounded-2xl bg-[#0D9488]/10 text-[#0D9488] dark:bg-white/[0.07] dark:text-[#2DD4BF] grid place-items-center mx-auto">
                    {feedMode === 'saved' ? <Bookmark className="w-6 h-6" /> : <SquarePen className="w-6 h-6" />}
                  </div>
                  <p className="text-sm font-bold text-[#15161D] dark:text-white">
                    {feedSearch.trim()
                      ? 'لا توجد نتائج تطابق بحثك'
                      : feedMode === 'saved'
                        ? 'لا توجد لحظات محفوظة بعد'
                        : feedMode === 'following'
                          ? 'لا توجد لحظات من الأصدقاء حالياً'
                          : onlyMine
                            ? 'لم تنشر أي لحظة بعد'
                            : selectedTag !== 'الكل'
                              ? `لا توجد لحظات ضمن «${selectedTag}»`
                              : 'لا توجد لحظات بعد'}
                  </p>
                  <p className="text-xs text-[#5C6070] dark:text-[#8E96AD] max-w-xs mx-auto leading-relaxed">
                    {feedMode === 'saved'
                      ? 'اضغط على أيقونة الحفظ أسفل أي لحظة لتتم مزامنتها وحفظها في حسابك.'
                      : 'ابدأ بمشاركة لحظة أو صورة أو استطلاع مع مجتمعك.'}
                  </p>
                  <div className="pt-1 flex items-center justify-center gap-3">
                    {selectedTag !== 'الكل' || onlyMine || feedMode !== 'suggested' || feedSearch.trim() ? (
                      <SecondaryButton variant="neutral" size="sm" onClick={resetFilters}>
                        عرض الكل
                      </SecondaryButton>
                    ) : (
                      <GoldButton size="sm" onClick={() => openComposeModal()}>
                        نشر لحظة
                      </GoldButton>
                    )}
                  </div>
                </div>
              ) : (
                <section className="space-y-3.5">
                  {visibleMoments.map((m) => {
                    const myRx = myReactions[m.id];
                    const isLiked = Boolean(myRx);
                    const isSaved = savedIds.has(m.id);
                    const isOwner = m.authorId === profile.id;
                    const displayLikes = Math.max(0, (m.likesCount || 0) + (likeDeltas[m.id] || 0));
                    const long = isLongPost(m.content);
                    const expanded = expandedIds.has(m.id);
                    const menuOpen = openMenuId === m.id;
                    const rxOpen = rxPickerId === m.id;
                    const showBurst = burstHeartId?.id === m.id;
                    const [vipC1, vipC2] = vipColors(m.authorVipLevel);

                    return (
                      <article
                        key={m.id}
                        className={`${glassCardClass} p-4 sm:p-5 space-y-3 overflow-visible`}
                      >
                        {/* Author Row */}
                        <div className="flex items-start justify-between gap-3">
                          <button
                            type="button"
                            onClick={() => onOpenUserProfile(m.authorId)}
                            className="flex items-center gap-3 text-right cursor-pointer min-w-0 group"
                          >
                            <GoldAvatar
                              url={m.authorAvatar}
                              name={m.authorName}
                              size="sm"
                              frameId={m.authorFrameId}
                              vipLevel={m.authorVipLevel}
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <VipUsername
                                  name={m.authorName}
                                  vipLevel={m.authorVipLevel}
                                  className="font-bold text-[14px] group-hover:opacity-90"
                                />
                                {m.authorVipLevel > 0 && <VipBadge level={m.authorVipLevel} size="sm" />}
                                {m.isPinned && (
                                  <Pin className="w-3 h-3 text-[#B47709] dark:text-[#F5B82E] fill-current shrink-0" />
                                )}
                              </div>
                              <div className="flex items-center gap-1.5 text-[11px] text-[#6B7080] dark:text-[#8E96AD] mt-0.5 tabular-nums">
                                <span>{formatTimeAgo(m.createdAt)}</span>
                                {m.tag && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className={tagAccentClass(m.tag)}>{m.tag}</span>
                                  </>
                                )}
                              </div>
                            </div>
                          </button>

                          {/* Anchored More Actions Menu */}
                          <div className="relative shrink-0" data-moment-menu>
                            <button
                              type="button"
                              aria-label="خيارات المنشور"
                              aria-expanded={menuOpen}
                              onClick={() => setOpenMenuId(menuOpen ? null : m.id)}
                              className={`w-10 h-10 -m-1 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
                                menuOpen
                                  ? 'bg-black/[0.08] text-[#15161D] dark:bg-white/[0.12] dark:text-white'
                                  : 'text-[#6B7080] hover:text-[#15161D] hover:bg-black/[0.05] dark:text-[#8E96AD] dark:hover:text-white dark:hover:bg-white/[0.08]'
                              }`}
                            >
                              <MoreHorizontal className="w-[18px] h-[18px]" />
                            </button>

                            {menuOpen && (
                              <div
                                role="menu"
                                className="moment-menu-pop absolute left-0 top-10 z-30 w-52 rounded-2xl bg-white/96 dark:bg-[#12141F]/95 backdrop-blur-xl border border-black/[0.08] dark:border-white/[0.12] shadow-[0_18px_40px_rgba(15,23,42,0.16)] dark:shadow-[0_18px_44px_rgba(0,0,0,0.68)] p-1.5 text-right"
                              >
                                {isOwner && (
                                  <>
                                    <button
                                      type="button"
                                      role="menuitem"
                                      onClick={() => void handleTogglePin(m)}
                                      className="w-full min-h-[40px] px-3 rounded-xl text-xs font-bold text-[#15161D] hover:bg-black/[0.05] dark:text-[#F1F1F5] dark:hover:bg-white/[0.07] flex items-center gap-2.5 cursor-pointer transition-colors"
                                    >
                                      <Pin className="w-4 h-4 text-[#B47709] dark:text-[#F5B82E]" />
                                      <span>{m.isPinned ? 'إلغاء التثبيت' : 'تثبيت في الأعلى'}</span>
                                    </button>
                                    <button
                                      type="button"
                                      role="menuitem"
                                      onClick={() => openEditModal(m)}
                                      className="w-full min-h-[40px] px-3 rounded-xl text-xs font-bold text-[#15161D] hover:bg-black/[0.05] dark:text-[#F1F1F5] dark:hover:bg-white/[0.07] flex items-center gap-2.5 cursor-pointer transition-colors"
                                    >
                                      <Pencil className="w-4 h-4 text-[#0D9488] dark:text-[#5EEAD4]" />
                                      <span>تعديل اللحظة</span>
                                    </button>
                                  </>
                                )}
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => void handleToggleSave(m.id)}
                                  className="w-full min-h-[40px] px-3 rounded-xl text-xs font-bold text-[#15161D] hover:bg-black/[0.05] dark:text-[#F1F1F5] dark:hover:bg-white/[0.07] flex items-center gap-2.5 cursor-pointer transition-colors"
                                >
                                  <Bookmark className={`w-4 h-4 ${isSaved ? 'text-[#B47709] dark:text-[#F5B82E] fill-current' : 'text-[#6B7080] dark:text-[#A0A0B0]'}`} />
                                  <span>{isSaved ? 'إزالة من المحفوظات' : 'حفظ اللحظة'}</span>
                                </button>
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => void handleShareMoment(m)}
                                  className="w-full min-h-[40px] px-3 rounded-xl text-xs font-bold text-[#15161D] hover:bg-black/[0.05] dark:text-[#F1F1F5] dark:hover:bg-white/[0.07] flex items-center gap-2.5 cursor-pointer transition-colors"
                                >
                                  <Share2 className="w-4 h-4 text-[#6B7080] dark:text-[#A0A0B0]" />
                                  <span>مشاركة</span>
                                </button>
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => void handleCopyText(m.content)}
                                  className="w-full min-h-[40px] px-3 rounded-xl text-xs font-bold text-[#15161D] hover:bg-black/[0.05] dark:text-[#F1F1F5] dark:hover:bg-white/[0.07] flex items-center gap-2.5 cursor-pointer transition-colors"
                                >
                                  <Copy className="w-4 h-4 text-[#6B7080] dark:text-[#A0A0B0]" />
                                  <span>نسخ النص</span>
                                </button>
                                {!isOwner && (
                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => void handleMessageAuthor(m.authorId, m.authorName)}
                                    className="w-full min-h-[40px] px-3 rounded-xl text-xs font-bold text-[#15161D] hover:bg-black/[0.05] dark:text-[#F1F1F5] dark:hover:bg-white/[0.07] flex items-center gap-2.5 cursor-pointer transition-colors"
                                  >
                                    <MessageCircle className="w-4 h-4 text-[#0D9488] dark:text-[#5EEAD4]" />
                                    <span>مراسلة الكاتب</span>
                                  </button>
                                )}
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    onOpenUserProfile(m.authorId);
                                  }}
                                  className="w-full min-h-[40px] px-3 rounded-xl text-xs font-bold text-[#15161D] hover:bg-black/[0.05] dark:text-[#F1F1F5] dark:hover:bg-white/[0.07] flex items-center gap-2.5 cursor-pointer transition-colors"
                                >
                                  <User className="w-4 h-4 text-[#6B7080] dark:text-[#A0A0B0]" />
                                  <span>عرض الملف الشخصي</span>
                                </button>
                                {!isOwner && (
                                  <>
                                    <div className="my-1 border-t border-black/[0.06] dark:border-white/[0.08]" />
                                    <button
                                      type="button"
                                      role="menuitem"
                                      onClick={() => handleHideMoment(m.id)}
                                      className="w-full min-h-[40px] px-3 rounded-xl text-xs font-bold text-[#4A4E5E] hover:bg-black/[0.05] dark:text-[#C0C5D6] dark:hover:bg-white/[0.07] flex items-center gap-2.5 cursor-pointer transition-colors"
                                    >
                                      <EyeOff className="w-4 h-4" />
                                      <span>إخفاء المنشور</span>
                                    </button>
                                    <button
                                      type="button"
                                      role="menuitem"
                                      onClick={() => {
                                        setOpenMenuId(null);
                                        setReportReason('spam');
                                        setReportDetails('');
                                        setReportTarget(m);
                                      }}
                                      className="w-full min-h-[40px] px-3 rounded-xl text-xs font-bold text-[#C82832] hover:bg-[#E5484D]/10 dark:text-[#FF8C90] dark:hover:bg-[#E5484D]/14 flex items-center gap-2.5 cursor-pointer transition-colors"
                                    >
                                      <Flag className="w-4 h-4" />
                                      <span>إبلاغ عن المنشور</span>
                                    </button>
                                  </>
                                )}
                                {isOwner && (
                                  <>
                                    <div className="my-1 border-t border-black/[0.06] dark:border-white/[0.08]" />
                                    <button
                                      type="button"
                                      role="menuitem"
                                      onClick={() => {
                                        setOpenMenuId(null);
                                        setDeleteTarget(m);
                                      }}
                                      className="w-full min-h-[40px] px-3 rounded-xl text-xs font-bold text-[#C82832] hover:bg-[#E5484D]/10 dark:text-[#FF8C90] dark:hover:bg-[#E5484D]/14 flex items-center gap-2.5 cursor-pointer transition-colors"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                      <span>حذف المنشور</span>
                                    </button>
                                  </>
                                )}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Text Content Body (Double-Tap Heart Burst) */}
                        <div
                          onDoubleClick={() => handleDoubleTapLike(m.id)}
                          className="relative select-text space-y-1.5"
                        >
                          <p
                            className={`text-[15px] text-[#22242E] dark:text-[#F2F4FA] leading-[1.72] whitespace-pre-wrap break-words max-w-[68ch] ${
                              long && !expanded ? 'line-clamp-5' : ''
                            }`}
                          >
                            {m.content}
                          </p>
                          {long && (
                            <button
                              type="button"
                              onClick={() => toggleExpand(m.id)}
                              className="text-xs font-bold text-[#0F766E] dark:text-[#5EEAD4] hover:opacity-80 cursor-pointer"
                            >
                              {expanded ? 'عرض أقل' : 'عرض المزيد'}
                            </button>
                          )}
                          {showBurst && (
                            <span
                              key={burstHeartId.nonce}
                              aria-hidden="true"
                              className="moment-heart-burst pointer-events-none absolute top-1/2 left-1/2 z-10 text-[#FB7185] drop-shadow-[0_6px_24px_rgba(251,113,133,0.65)]"
                            >
                              <Heart className="w-16 h-16 fill-current" />
                            </span>
                          )}
                        </div>

                        {/* Rich Image / GIF Attachment */}
                        {m.imageUrl && (
                          <button
                            type="button"
                            onClick={() => setLightboxMedia({ url: m.imageUrl!, caption: m.content })}
                            className="block w-full rounded-[20px] overflow-hidden border border-black/[0.06] dark:border-white/[0.1] bg-black/[0.04] dark:bg-black/30 cursor-pointer group"
                          >
                            <img
                              src={m.imageUrl}
                              alt={m.content}
                              loading="lazy"
                              className="w-full max-h-[420px] object-cover group-hover:scale-[1.015] transition-transform duration-300"
                            />
                          </button>
                        )}

                        {/* Rich Song Attachment */}
                        {m.songId && m.songTitle && (
                          <MomentSongCard
                            songId={m.songId}
                            title={m.songTitle}
                            artist={m.songArtist}
                            thumbnail={m.songThumbnail}
                            duration={m.songDuration}
                          />
                        )}

                        {/* Legacy Voice Note Attachment */}
                        {m.voiceUrl && (
                          <div className="rounded-[20px] p-2.5 bg-black/[0.03] dark:bg-black/36 border border-black/[0.07] dark:border-white/[0.09] w-fit max-w-full">
                            <VoiceMessagePlayer
                              mediaUrl={m.voiceUrl}
                              durationMs={m.voiceDurationMs}
                              waveform={m.voiceWaveform}
                            />
                          </div>
                        )}

                        {/* Interactive Poll Card */}
                        {m.pollOptions && m.pollOptions.length >= 2 && (
                          <MomentPollCard
                            moment={m}
                            userVoteIndex={myPollVotes[m.id]}
                            disabled={votingIds.has(m.id)}
                            onVote={(idx) => void handleVotePoll(m.id, idx)}
                          />
                        )}

                        {/* Interactive Voice-Room Invite Card */}
                        {m.inviteRoomId && m.inviteRoomTitle && (
                          <RoomInviteMessageCard
                            roomId={m.inviteRoomId}
                            title={m.inviteRoomTitle}
                            category={m.inviteRoomCategory}
                            coverUrl={m.inviteRoomCover}
                            onJoin={onOpenRoomById}
                          />
                        )}

                        {/* Gift Badge & Multi-Reaction Summary Row */}
                        {((m.giftsCount || 0) > 0 ||
                          (m.rxHeart || 0) + (m.rxFire || 0) + (m.rxLaugh || 0) + (m.rxCrown || 0) + (m.rxPray || 0) > 0) && (
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                            <MomentReactionSummary
                              moment={m}
                              myReaction={myRx}
                              onSelect={(emoji) => void handleReact(m.id, emoji)}
                            />
                            <MomentGiftBadge
                              moment={m}
                              onClick={!isOwner ? () => setGiftTarget(m) : undefined}
                            />
                          </div>
                        )}

                        {/* Minimal Action Bar */}
                        <div className="relative flex items-center justify-between gap-2 pt-0.5">
                          <div className="flex items-center gap-1" data-rx-picker>
                            <button
                              type="button"
                              onClick={() => void handleReact(m.id, myRx || '❤️')}
                              aria-label={isLiked ? 'إلغاء التفاعل' : 'تفاعل'}
                              className={`min-h-[36px] px-2.5 rounded-full inline-flex items-center gap-1.5 text-xs cursor-pointer transition-colors ${
                                isLiked
                                  ? 'text-[#E11D48] dark:text-[#FDA4AF]'
                                  : 'text-[#6E7282] hover:text-[#15161D] dark:text-[#8E96AD] dark:hover:text-white'
                              }`}
                            >
                              {myRx && myRx !== '❤️' ? (
                                <span className="text-[15px] leading-none">{myRx}</span>
                              ) : (
                                <Heart className={`w-[17px] h-[17px] ${isLiked ? 'fill-current' : ''}`} />
                              )}
                              <span className="tabular-nums font-bold">{displayLikes}</span>
                            </button>

                            <button
                              type="button"
                              aria-label="اختيار تفاعل"
                              onClick={() => setRxPickerId(rxOpen ? null : m.id)}
                              className="w-8 h-8 rounded-full text-[#8E93A6] hover:text-[#15161D] dark:hover:text-white inline-flex items-center justify-center cursor-pointer transition-colors"
                            >
                              <SmilePlus className="w-[16px] h-[16px]" />
                            </button>

                            {rxOpen && (
                              <div className="absolute right-0 bottom-11 z-30">
                                <MomentReactionPicker
                                  activeEmoji={myRx}
                                  onPick={(emoji) => void handleReact(m.id, emoji)}
                                />
                              </div>
                            )}

                            <button
                              type="button"
                              onClick={() => setActiveMoment(m)}
                              aria-label="التعليقات"
                              className="min-h-[36px] px-2.5 rounded-full text-[#6E7282] hover:text-[#0F766E] dark:text-[#8E96AD] dark:hover:text-[#2DD4BF] inline-flex items-center gap-1.5 text-xs cursor-pointer transition-colors"
                            >
                              <MessageCircle className="w-[17px] h-[17px]" />
                              <span className="tabular-nums font-bold">{m.commentsCount || 0}</span>
                            </button>

                            {!isOwner && (
                              <button
                                type="button"
                                onClick={() => setGiftTarget(m)}
                                aria-label="إرسال هدية"
                                className="w-9 h-9 rounded-full text-[#B47709]/85 hover:text-[#B47709] dark:text-[#F5B82E]/85 dark:hover:text-[#F5B82E] inline-flex items-center justify-center cursor-pointer transition-colors"
                              >
                                <Gift className="w-[17px] h-[17px]" />
                              </button>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => void handleToggleSave(m.id)}
                            aria-label={isSaved ? 'إزالة من المحفوظات' : 'حفظ اللحظة'}
                            className={`w-9 h-9 rounded-full inline-flex items-center justify-center cursor-pointer transition-colors ${
                              isSaved
                                ? 'text-[#B47709] dark:text-[#F5B82E]'
                                : 'text-[#8E93A6] hover:text-[#B47709] dark:hover:text-[#F5B82E]'
                            }`}
                          >
                            <Bookmark className={`w-[17px] h-[17px] ${isSaved ? 'fill-current' : ''}`} />
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </section>
              )}

              {hasMoreMoments && (
                <div className="pt-1 pb-2 flex justify-center">
                  <button
                    type="button"
                    disabled={loadingMoreMoments}
                    onClick={() => void handleLoadMoreMoments()}
                    className="min-h-[42px] px-6 rounded-full bg-white/80 hover:bg-white text-[#2D303A] dark:bg-[#0D101B]/62 dark:hover:bg-white/[0.1] border border-black/[0.07] dark:border-white/[0.11] text-xs font-bold dark:text-[#DCE0EE] cursor-pointer transition-colors disabled:opacity-60 inline-flex items-center gap-2 backdrop-blur-xl"
                  >
                    {loadingMoreMoments && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>{loadingMoreMoments ? 'جاري التحميل...' : 'تحميل المزيد'}</span>
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Desktop Sidebar Rail (Royal Translucent Glass) */}
        <aside className="hidden lg:block sticky top-[78px] space-y-4">
          {/* Author Summary Card */}
          <section className={`${glassCardClass} p-4 space-y-4`}>
            <button
              type="button"
              onClick={() => onOpenUserProfile(profile.id)}
              className="w-full flex items-center gap-3 text-right cursor-pointer group"
            >
              <GoldAvatar
                url={profile.avatarUrl}
                name={profile.displayName}
                size="md"
                frameId={profile.activeFrameId}
                vipLevel={vipLevelFor(profile.vipPoints)}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <VipUsername
                    name={profile.displayName}
                    vipLevel={vipLevelFor(profile.vipPoints)}
                    className="font-bold text-sm"
                  />
                  {vipLevelFor(profile.vipPoints) > 0 && (
                    <VipBadge level={vipLevelFor(profile.vipPoints)} size="sm" />
                  )}
                </div>
                <p className="text-[11px] text-[#5C6070] dark:text-[#969EB6] mt-0.5 tabular-nums">
                  {formatPublicId(profile.publicId)}
                </p>
              </div>
            </button>

            <div className="grid grid-cols-3 divide-x divide-x-reverse divide-black/[0.06] dark:divide-white/[0.08] border-t border-b border-black/[0.06] dark:border-white/[0.08] py-2.5 text-center">
              <button
                type="button"
                onClick={() => {
                  setFeedMode('suggested');
                  setOnlyMine(true);
                }}
                className="cursor-pointer hover:opacity-80 transition-opacity"
              >
                <p className="text-sm font-extrabold text-[#15161D] dark:text-white tabular-nums">{myMomentsCount}</p>
                <p className="text-[11px] text-[#5C6070] dark:text-[#8E96AD]">منشوراتي</p>
              </button>
              <button
                type="button"
                onClick={() => {
                  setFeedMode('saved');
                  setOnlyMine(false);
                }}
                className="cursor-pointer hover:opacity-80 transition-opacity"
              >
                <p className="text-sm font-extrabold text-[#15161D] dark:text-white tabular-nums">{savedIds.size}</p>
                <p className="text-[11px] text-[#5C6070] dark:text-[#8E96AD]">محفوظة</p>
              </button>
              <button
                type="button"
                onClick={() => setFeedMode('following')}
                className="cursor-pointer hover:opacity-80 transition-opacity"
              >
                <p className="text-sm font-extrabold text-[#15161D] dark:text-white tabular-nums">{followingIds.size}</p>
                <p className="text-[11px] text-[#5C6070] dark:text-[#8E96AD]">الأصدقاء</p>
              </button>
            </div>

            <GoldButton size="sm" className="w-full" onClick={() => openComposeModal()}>
              <SquarePen className="w-4 h-4" />
              <span>نشر لحظة جديدة</span>
            </GoldButton>
          </section>

          {/* Active Topics */}
          <section className={`${glassCardClass} p-4 space-y-2.5`}>
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-extrabold text-[#15161D] dark:text-white">المواضيع النشطة</h2>
              {selectedTag !== 'الكل' && (
                <button
                  type="button"
                  onClick={() => setSelectedTag('الكل')}
                  className="text-[11px] font-bold text-[#0F766E] dark:text-[#2DD4BF] cursor-pointer hover:opacity-80"
                >
                  إظهار الكل
                </button>
              )}
            </div>
            <div className="divide-y divide-black/[0.06] dark:divide-white/[0.06]">
              {MOMENT_TAGS.map((tag) => {
                const count = topicCounts[tag] || 0;
                const active = feedMode !== 'people' && selectedTag === tag;
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => {
                      setFeedMode('suggested');
                      setSelectedTag(active ? 'الكل' : tag);
                    }}
                    className={`w-full py-2.5 flex items-center justify-between text-xs cursor-pointer transition-colors ${
                      active ? 'text-[#0F766E] dark:text-[#5EEAD4] font-extrabold' : 'text-[#3C3F4D] dark:text-[#C8CEE2]'
                    }`}
                  >
                    <span className={active ? '' : tagAccentClass(tag)}>{tag}</span>
                    <span className="text-[11px] text-[#6B7080] dark:text-[#8E96AD] tabular-nums">{count} لحظة</span>
                  </button>
                );
              })}
            </div>
          </section>
        </aside>
      </main>

      {/* Hidden File Input for Compose Image/GIF */}
      <input
        ref={composeFileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          void handlePickComposeImage(f);
        }}
      />

      {/* Confirm Delete Moment */}
      <ConfirmDialogModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="حذف اللحظة"
        message="هل أنت متأكد من حذف هذا المنشور؟ لا يمكن التراجع بعد الحذف."
        confirmLabel="حذف"
        tone="danger"
        onConfirm={async () => {
          if (!deleteTarget) return;
          const id = deleteTarget.id;
          setDeleteTarget(null);
          await deleteMoment(id);
          setOlderMoments((prev) => prev.filter((item) => item.id !== id));
          showToast('تم حذف اللحظة.', 'gold');
        }}
      />

      {/* Report Moment Sheet */}
      <BottomSheetModal
        open={Boolean(reportTarget)}
        onClose={() => setReportTarget(null)}
        title="إبلاغ عن المنشور"
        subtitle="سيتم مراجعة البلاغ بسرية لحماية المجتمع"
        maxWidthClass="md:max-w-md"
      >
        <form onSubmit={handleSubmitReport} className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: 'spam', label: 'محتوى مزعج' },
                { id: 'harassment', label: 'إساءة أو مضايقة' },
                { id: 'hate', label: 'خطاب كراهية' },
                { id: 'sexual', label: 'محتوى غير لائق' },
                { id: 'violence', label: 'عنف أو تهديد' },
                { id: 'other', label: 'سبب آخر' },
              ] as Array<{ id: ReportReason; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setReportReason(opt.id)}
                className={`min-h-[40px] px-3 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                  reportReason === opt.id
                    ? 'bg-[#E5484D]/14 border-[#E5484D]/45 text-[#C82832] dark:text-[#FDA4AF]'
                    : 'bg-black/[0.03] dark:bg-white/[0.04] border-black/[0.07] dark:border-white/[0.08] text-[#4A4E5E] dark:text-[#C8CEE2]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <textarea
            rows={2}
            maxLength={300}
            value={reportDetails}
            onChange={(e) => setReportDetails(e.target.value)}
            placeholder="تفاصيل إضافية (اختياري)..."
            className="w-full rounded-2xl bg-black/[0.03] dark:bg-black/45 border border-black/[0.08] dark:border-white/[0.1] p-3 text-sm text-[#15161D] dark:text-white outline-none resize-none"
          />
          <div className="grid grid-cols-2 gap-2.5">
            <SecondaryButton variant="neutral" onClick={() => setReportTarget(null)}>
              إلغاء
            </SecondaryButton>
            <button
              type="submit"
              disabled={submittingReport}
              className="min-h-[42px] rounded-2xl bg-[#E5484D] hover:bg-[#DC2626] text-white text-xs font-black cursor-pointer disabled:opacity-50"
            >
              {submittingReport ? 'جاري الإرسال...' : 'إرسال البلاغ'}
            </button>
          </div>
        </form>
      </BottomSheetModal>

      {/* Rich Compose / Edit Moment Modal */}
      <BottomSheetModal
        open={composeOpen}
        onClose={closeComposeModal}
        title={editingMoment ? 'تعديل اللحظة' : 'نشر لحظة جديدة'}
      >
        {(() => {
          const myVip = vipLevelFor(profile.vipPoints);
          const [vipC1, vipC2] = vipColors(myVip);
          const hasVipAura = myVip >= 7;
          const liveTextStyle = vipChatTextStyle(myVip, isDark ? 'dark' : 'light');
          const liveBubbleStyle = vipChatBubbleStyle(myVip);

          const insertStarter = (starter: string) => {
            setNewContent((prev) => {
              const trimmed = prev.trim();
              if (!trimmed) return starter;
              if (prev.length + starter.length + 1 > MAX_MOMENT_CHARS) return prev;
              return `${prev.trimEnd()}\n${starter}`;
            });
            window.requestAnimationFrame(() => composeTextareaRef.current?.focus());
          };

          const insertMention = (name: string) => {
            setNewContent((prev) => {
              const tag = `@${name} `;
              if (prev.length + tag.length > MAX_MOMENT_CHARS) return prev;
              return prev ? `${prev.trimEnd()} ${tag}` : tag;
            });
            setMentionPickerOpen(false);
            window.requestAnimationFrame(() => composeTextareaRef.current?.focus());
          };

          return (
            <form onSubmit={handleSubmitMoment} className="space-y-3.5">
              {/* Compact Author Line */}
              <div className="flex items-center gap-2.5">
                <GoldAvatar
                  url={profile.avatarUrl}
                  name={profile.displayName}
                  size="sm"
                  frameId={profile.activeFrameId}
                  vipLevel={myVip}
                />
                <div className="flex items-center gap-1.5 min-w-0">
                  <VipUsername name={profile.displayName} vipLevel={myVip} className="font-bold text-sm" />
                  {myVip > 0 && <VipBadge level={myVip} size="xs" />}
                </div>
              </div>

              {/* Writing Surface */}
              <div className="rounded-2xl border bg-black/[0.025] dark:bg-black/42 border-black/[0.09] dark:border-white/[0.1] focus-within:border-[#0D9488]/65 dark:focus-within:border-[#2DD4BF]/65">
                <textarea
                  ref={composeTextareaRef}
                  rows={4}
                  maxLength={MAX_MOMENT_CHARS}
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  placeholder="اكتب لحظتك، فكرة اليوم، أو منشن أصدقاءك بـ @..."
                  style={
                    hasVipAura
                      ? { fontFamily: liveTextStyle?.fontFamily, fontWeight: liveTextStyle?.fontWeight }
                      : undefined
                  }
                  className="w-full bg-transparent p-3.5 text-[15px] leading-[1.65] text-[#15161D] dark:text-white placeholder:text-[#7C8090] dark:placeholder:text-[#868DA4] outline-none resize-none"
                />
                <div className="flex items-center justify-between gap-2 px-3 pb-2.5 pt-1 border-t border-black/[0.05] dark:border-white/[0.06]">
                  <span className="text-[11px] font-semibold text-[#5C6070] dark:text-[#8E96AD]">
                    الوسم: {newTag}
                  </span>
                  <CharProgressRing value={newContent.length} max={MAX_MOMENT_CHARS} />
                </div>
              </div>

              {/* VIP Preview */}
              {hasVipAura && newContent.trim().length > 0 && !editingMoment && (
                <div style={liveBubbleStyle} className="rounded-2xl px-3.5 py-2 text-[13px] max-h-[68px] overflow-hidden">
                  <p style={vipChatTextStyle(myVip, isDark ? 'dark' : 'light')} className="line-clamp-2">
                    {newContent.trim()}
                  </p>
                </div>
              )}

              {/* Rich Attachment Toolbar (Create Mode) */}
              {!editingMoment && (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                    <button
                      type="button"
                      disabled={processingImg}
                      onClick={() => composeFileRef.current?.click()}
                      className="min-h-[38px] px-3 rounded-xl bg-black/[0.045] dark:bg-white/[0.06] border border-black/[0.06] dark:border-white/[0.09] text-xs font-bold text-[#15161D] dark:text-[#E2E6F2] inline-flex items-center gap-1.5 shrink-0 cursor-pointer hover:border-[#2DD4BF]/50 transition-colors"
                    >
                      {processingImg ? <Loader2 className="w-4 h-4 animate-spin text-[#2DD4BF]" /> : <ImageIcon className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF]" />}
                      <span>صورة/GIF</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSongPickerOpen(true)}
                      className={`min-h-[38px] px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors ${
                        attachSong
                          ? 'bg-[#E11D48]/14 border-[#FB7185]/50 text-[#BE123C] dark:text-[#FECDD3]'
                          : 'bg-black/[0.045] dark:bg-white/[0.06] border-black/[0.06] dark:border-white/[0.09] text-[#15161D] dark:text-[#E2E6F2] hover:border-[#FB7185]/50'
                      }`}
                    >
                      <Music2 className="w-4 h-4 text-[#E11D48] dark:text-[#FB7185]" />
                      <span>أغنية</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPollEnabled((v) => !v)}
                      className={`min-h-[38px] px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors ${
                        pollEnabled
                          ? 'bg-[#7C3AED]/16 border-[#A78BFA]/50 text-[#6D28D9] dark:text-[#DDD6FE]'
                          : 'bg-black/[0.045] dark:bg-white/[0.06] border-black/[0.06] dark:border-white/[0.09] text-[#15161D] dark:text-[#E2E6F2]'
                      }`}
                    >
                      <BarChart3 className="w-4 h-4 text-[#7C3AED] dark:text-[#A78BFA]" />
                      <span>استطلاع</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRoomPickerOpen(true)}
                      className={`min-h-[38px] px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors ${
                        attachRoom
                          ? 'bg-[#F5B82E]/16 border-[#F5B82E]/50 text-[#9E6606] dark:text-[#FDE68A]'
                          : 'bg-black/[0.045] dark:bg-white/[0.06] border-black/[0.06] dark:border-white/[0.09] text-[#15161D] dark:text-[#E2E6F2]'
                      }`}
                    >
                      <Radio className="w-4 h-4 text-[#B47709] dark:text-[#F5B82E]" />
                      <span>غرفة</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setMentionPickerOpen((v) => !v)}
                      className="min-h-[38px] px-3 rounded-xl bg-black/[0.045] dark:bg-white/[0.06] border border-black/[0.06] dark:border-white/[0.09] text-xs font-bold text-[#15161D] dark:text-[#E2E6F2] inline-flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <AtSign className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF]" />
                      <span>منشن</span>
                    </button>
                  </div>

                  {/* Quick @Mention Chips */}
                  {mentionPickerOpen && people.length > 0 && (
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar p-2 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-black/[0.06] dark:border-white/[0.08]">
                      {people
                        .filter((p) => p.id !== profile.id)
                        .slice(0, 10)
                        .map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => insertMention(p.displayName)}
                            className="min-h-[32px] px-2.5 rounded-full bg-white dark:bg-white/[0.08] text-[11px] font-bold text-[#15161D] dark:text-white inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                          >
                            <span>@{p.displayName}</span>
                          </button>
                        ))}
                    </div>
                  )}

                  {/* Image Preview */}
                  {attachImage && (
                    <div className="relative rounded-2xl overflow-hidden border border-black/[0.08] dark:border-white/[0.12]">
                      <img src={attachImage} alt="معاينة الصورة" className="w-full max-h-52 object-cover" />
                      <button
                        type="button"
                        onClick={() => setAttachImage('')}
                        aria-label="إزالة الصورة"
                        className="absolute top-2 left-2 w-8 h-8 rounded-full bg-black/70 text-white flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  {/* Song Preview */}
                  {attachSong && (
                    <div className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-black/[0.03] dark:bg-white/[0.045] border border-black/[0.08] dark:border-white/[0.1]">
                      <img
                        src={attachSong.thumbnail || `https://i.ytimg.com/vi/${attachSong.videoId}/hqdefault.jpg`}
                        alt={attachSong.title}
                        className="w-11 h-11 rounded-xl object-cover shrink-0 bg-black/20"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-extrabold text-[#15161D] dark:text-white truncate">
                          {attachSong.title}
                        </p>
                        <p className="text-[11px] font-semibold text-[#6E7282] dark:text-[#98A0B8] truncate tabular-nums">
                          {attachSong.artist || 'أغنية'}
                          {attachSong.duration ? ` · ${attachSong.duration}` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setAttachSong(null)}
                        aria-label="إزالة الأغنية"
                        className="w-8 h-8 rounded-full bg-[#E5484D]/15 text-[#E11D48] dark:text-[#FB7185] flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  {/* Poll Builder */}
                  {pollEnabled && (
                    <div className="rounded-2xl p-3 bg-black/[0.03] dark:bg-black/40 border border-[#7C3AED]/28 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-[#6D28D9] dark:text-[#C4B5FD]">
                          إعداد استطلاع الرأي
                        </span>
                        <button
                          type="button"
                          onClick={() => setPollEnabled(false)}
                          className="text-[11px] font-bold text-[#8E96AD] hover:text-[#FB7185] cursor-pointer"
                        >
                          إزالة
                        </button>
                      </div>
                      <input
                        type="text"
                        maxLength={140}
                        value={pollQuestion}
                        onChange={(e) => setPollQuestion(e.target.value)}
                        placeholder="سؤال الاستطلاع (مثال: وش نلعب الليلة؟)"
                        className="w-full min-h-[38px] px-3 rounded-xl bg-white/80 dark:bg-white/[0.05] border border-black/[0.08] dark:border-white/[0.1] text-xs text-[#15161D] dark:text-white outline-none"
                      />
                      {pollOptions.map((opt, idx) => (
                        <div key={idx} className="flex items-center gap-1.5">
                          <input
                            type="text"
                            maxLength={60}
                            value={opt}
                            onChange={(e) =>
                              setPollOptions((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))
                            }
                            placeholder={`خيار ${idx + 1}`}
                            className="flex-1 min-h-[36px] px-3 rounded-xl bg-white/80 dark:bg-white/[0.05] border border-black/[0.08] dark:border-white/[0.1] text-xs text-[#15161D] dark:text-white outline-none"
                          />
                          {pollOptions.length > 2 && (
                            <button
                              type="button"
                              aria-label="حذف الخيار"
                              onClick={() => setPollOptions((prev) => prev.filter((_, i) => i !== idx))}
                              className="w-8 h-8 rounded-full hover:bg-[#E5484D]/15 text-[#8E96AD] hover:text-[#FB7185] flex items-center justify-center cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                      {pollOptions.length < 4 && (
                        <button
                          type="button"
                          onClick={() => setPollOptions((prev) => [...prev, ''])}
                          className="text-[11px] font-bold text-[#7C3AED] dark:text-[#C4B5FD] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>إضافة خيار</span>
                        </button>
                      )}
                    </div>
                  )}

                  {/* Room Invite Preview */}
                  {attachRoom && (
                    <div className="relative flex items-center justify-between gap-2 p-2.5 rounded-2xl bg-[#0D9488]/[0.08] dark:bg-[#2DD4BF]/[0.08] border border-[#0D9488]/28 dark:border-[#2DD4BF]/30">
                      <div className="flex items-center gap-2 min-w-0">
                        <Radio className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF] shrink-0" />
                        <span className="text-xs font-extrabold text-[#15161D] dark:text-white truncate">
                          دعوة لغرفة: {attachRoom.title}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setAttachRoom(null)}
                        className="w-7 h-7 rounded-full hover:bg-black/10 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Tag Selector */}
              <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                {MOMENT_TAGS.map((t) => {
                  const active = newTag === t;
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setNewTag(t)}
                      className={`min-h-[36px] px-3.5 rounded-full text-xs font-extrabold cursor-pointer active:scale-95 transition-all ${
                        active
                          ? 'bg-[#0D9488] text-white dark:bg-[#2DD4BF] dark:text-[#04201C] shadow-sm'
                          : 'bg-black/[0.045] text-[#5C6070] dark:bg-white/[0.06] dark:text-[#A8B0C6]'
                      }`}
                    >
                      {t}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <SecondaryButton variant="neutral" size="lg" onClick={closeComposeModal} className="min-h-[46px]">
                  إلغاء
                </SecondaryButton>
                <GoldButton
                  type="submit"
                  size="lg"
                  disabled={
                    posting ||
                    processingImg ||
                    (editingMoment
                      ? !newContent.trim() || isEditUnchanged
                      : !newContent.trim() && !hasComposeAttachment)
                  }
                  className="min-h-[46px]"
                >
                  {posting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  <span>
                    {posting
                      ? editingMoment
                        ? 'جاري الحفظ...'
                        : 'جاري النشر...'
                      : editingMoment
                        ? 'حفظ التعديل'
                        : 'نشر'}
                  </span>
                </GoldButton>
              </div>
            </form>
          );
        })()}
      </BottomSheetModal>

      {/* Upgraded Threaded Comments Sheet */}
      <BottomSheetModal
        open={Boolean(activeMoment)}
        onClose={() => setActiveMoment(null)}
        title={`التعليقات${activeMoment?.commentsCount ? ` (${activeMoment.commentsCount})` : ''}`}
      >
        <div className="space-y-3.5">
          {activeMoment && (
            <div className="bg-black/[0.03] dark:bg-white/[0.04] border border-black/[0.06] dark:border-white/[0.08] rounded-2xl p-3 space-y-1.5">
              <div className="flex items-center gap-2">
                <GoldAvatar
                  url={activeMoment.authorAvatar}
                  name={activeMoment.authorName}
                  size="xs"
                  frameId={activeMoment.authorFrameId}
                />
                <VipUsername name={activeMoment.authorName} vipLevel={activeMoment.authorVipLevel} className="font-bold text-xs" />
                <span className="text-[#6B7080] dark:text-[#8E96AD] text-[11px] tabular-nums">
                  · {formatTimeAgo(activeMoment.createdAt)}
                </span>
              </div>
              <p className="text-xs text-[#3C3F4D] dark:text-[#D8DCEB] line-clamp-2 leading-relaxed">
                {activeMoment.content}
              </p>
            </div>
          )}

          <div className="max-h-72 overflow-y-auto space-y-1 pr-0.5">
            {comments.length === 0 ? (
              <p className="text-center text-xs text-[#5C6070] dark:text-[#8E96AD] py-8">
                لا توجد تعليقات بعد. كن أول من يشارك رأيه.
              </p>
            ) : (
              comments.map((c) => {
                const isCmtLiked = likedCommentIds.has(c.id);
                return (
                  <div
                    key={c.id}
                    className={`p-2.5 rounded-2xl bg-black/[0.02] dark:bg-white/[0.035] flex items-start gap-2.5 ${
                      c.replyToId ? 'mr-6 border-r-2 border-[#0D9488]/40 dark:border-[#2DD4BF]/40' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setActiveMoment(null);
                        onOpenUserProfile(c.authorId);
                      }}
                      className="shrink-0 cursor-pointer rounded-full mt-0.5"
                    >
                      <GoldAvatar url={c.authorAvatar || ''} name={c.authorName} size="xs" />
                    </button>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                          <VipUsername name={c.authorName} vipLevel={c.authorVipLevel} className="font-bold text-xs" />
                          {c.authorVipLevel > 0 && <VipBadge level={c.authorVipLevel} size="xs" />}
                          {c.replyToName && (
                            <span className="text-[10px] font-bold text-[#0F766E] dark:text-[#5EEAD4]">
                              رد على {c.replyToName}
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-[#6B7080] dark:text-[#8E96AD] tabular-nums shrink-0">
                          {formatTimeAgo(c.createdAt)}
                        </span>
                      </div>
                      <p className="text-[13px] text-[#22242E] dark:text-[#ECEFF8] leading-relaxed break-words">
                        {c.text}
                      </p>
                      <div className="flex items-center gap-3 pt-0.5">
                        <button
                          type="button"
                          onClick={() => void handleToggleCommentLike(c.id)}
                          className={`inline-flex items-center gap-1 text-[11px] font-bold cursor-pointer transition-colors ${
                            isCmtLiked
                              ? 'text-[#E11D48] dark:text-[#FB7185]'
                              : 'text-[#6B7080] hover:text-[#15161D] dark:text-[#8E96AD] dark:hover:text-white'
                          }`}
                        >
                          <Heart className={`w-3.5 h-3.5 ${isCmtLiked ? 'fill-current' : ''}`} />
                          {(c.likesCount || 0) > 0 && <span className="tabular-nums">{c.likesCount}</span>}
                        </button>
                        <button
                          type="button"
                          onClick={() => setCommentReplyTo({ id: c.id, name: c.authorName })}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-[#6B7080] hover:text-[#0F766E] dark:text-[#8E96AD] dark:hover:text-[#5EEAD4] cursor-pointer transition-colors"
                        >
                          <CornerUpLeft className="w-3.5 h-3.5" />
                          <span>رد</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Quick Comment Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {QUICK_COMMENT_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() =>
                  setCommentInput((prev) => (prev.trim() ? `${prev.trim()} ${chip}` : chip).slice(0, 300))
                }
                className="min-h-[30px] px-3 rounded-full bg-black/[0.045] dark:bg-white/[0.06] text-[11px] font-bold text-[#3C3F4D] dark:text-[#C8CEE2] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {chip}
              </button>
            ))}
          </div>

          {/* Reply Indicator */}
          {commentReplyTo && (
            <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-[#0D9488]/10 dark:bg-[#2DD4BF]/12 text-[11.5px] font-bold text-[#0F766E] dark:text-[#99F6E4]">
              <span>جاري الرد على {commentReplyTo.name}</span>
              <button
                type="button"
                onClick={() => setCommentReplyTo(null)}
                aria-label="إلغاء الرد"
                className="cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <form onSubmit={handleAddComment} className="flex items-center gap-2">
            <input
              type="text"
              maxLength={300}
              value={commentInput}
              onChange={(e) => setCommentInput(e.target.value)}
              placeholder={commentReplyTo ? `اكتب ردك على ${commentReplyTo.name}...` : 'اكتب تعليقاً...'}
              className="flex-1 min-h-[44px] bg-black/[0.03] dark:bg-white/[0.05] border border-black/[0.1] dark:border-white/[0.1] focus:border-[#0D9488]/60 dark:focus:border-[#2DD4BF]/60 rounded-full px-4 text-sm text-[#15161D] dark:text-white placeholder:text-[#7C8090] dark:placeholder:text-[#868DA4] outline-none"
            />
            <button
              type="submit"
              disabled={!commentInput.trim() || sendingComment}
              aria-label="إرسال التعليق"
              className="w-11 h-11 rounded-full lux-teal-gradient text-black flex items-center justify-center cursor-pointer disabled:opacity-45 shrink-0"
            >
              {sendingComment ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </button>
          </form>
        </div>
      </BottomSheetModal>

      {/* Room Invite Picker for Compose */}
      <RoomInvitePickerSheet
        open={roomPickerOpen}
        onClose={() => setRoomPickerOpen(false)}
        activeRoom={activeRoom}
        onSendInvite={async (room) => {
          setAttachRoom(room);
        }}
      />

      {/* Song Picker Sheet */}
      <MomentSongPickerSheet
        open={songPickerOpen}
        onClose={() => setSongPickerOpen(false)}
        selectedSongId={attachSong?.videoId}
        onSelect={(song) => setAttachSong(song)}
      />

      {/* Moment Direct Gift Sheet */}
      <MomentGiftSheet
        open={Boolean(giftTarget)}
        onClose={() => setGiftTarget(null)}
        recipientName={giftTarget?.authorName || 'العضو'}
        wallet={wallet}
        onSend={async (gift) => {
          if (!giftTarget) return;
          await handleSendGiftToMoment(giftTarget, gift);
        }}
      />

      {/* Image / GIF Fullscreen Lightbox */}
      <MomentLightboxModal
        imageUrl={lightboxMedia?.url || null}
        caption={lightboxMedia?.caption}
        onClose={() => setLightboxMedia(null)}
      />

      {/* Stories Compose & Viewer */}
      <StoryComposeModal
        open={storyComposeOpen}
        onClose={() => setStoryComposeOpen(false)}
        onPublish={handlePublishStory}
      />

      <StoryViewerModal
        open={Boolean(storyViewerAuthorId)}
        groups={storyGroups}
        initialAuthorId={storyViewerAuthorId}
        currentProfile={profile}
        onClose={() => setStoryViewerAuthorId(null)}
        onSeen={handleMarkStorySeen}
        onDelete={handleDeleteStory}
        onHighlightToggled={handleStoryHighlightToggled}
        onReplyToAuthor={(uid, name, quickText) => void handleReplyToStoryAuthor(uid, name, quickText)}
        onOpenProfile={onOpenUserProfile}
      />
    </div>
  );
};
