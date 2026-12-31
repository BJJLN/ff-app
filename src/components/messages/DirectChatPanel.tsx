import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import {
  ArrowDown,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Copy,
  CornerUpLeft,
  Flag,
  Gift,
  Image as ImageIcon,
  Images,
  Loader2,
  Mic,
  MoreHorizontal,
  Pencil,
  Pin,
  Plus,
  Radio,
  Search,
  Send,
  ShieldBan,
  Smile,
  SmilePlus,
  Sticker,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { db } from '../../firebase';
import { processChatImageFile, processChatStickerFile } from '../../services/avatarImageService';
import {
  CustomSticker,
  loadLocalStickers,
  removeLocalSticker,
  saveLocalSticker,
} from '../../services/localStickerStore';
import {
  DM_REACTION_EMOJIS,
  blockUser,
  deleteDirectMessage,
  editDirectMessage,
  pinDirectMessage,
  sendDirectMessage,
  sendGift,
  setConversationTyping,
  submitReport,
  toggleDirectMessageReaction,
  unpinDirectMessage,
} from '../../services/firestoreService';
import {
  Conversation,
  DirectMessage,
  GIFT_CATALOG,
  GiftDefinition,
  UserProfile,
  WalletData,
  formatNum,
  formatPublicId,
  formatTimeAgo,
  getDmStickerById,
  tsMillis,
  vipChatBubbleStyle,
  vipChatTextStyle,
  vipColors,
  vipLevelFor,
} from '../../types/app';
import { useTheme } from '../../context/ThemeContext';
import {
  ActionSheetOption,
  BottomSheetModal,
  ConfirmDialogModal,
  GoldAvatar,
  SecondaryButton,
  VipBadge,
  VipUsername,
  useToast,
} from '../ui/LuxUI';
import {
  ChatMediaGallerySheet,
  GiftMessageCard,
  InviteRoomOption,
  RoomInviteMessageCard,
  RoomInvitePickerSheet,
} from './ChatRichCards';
import {
  VoiceMessagePlayer,
  VoiceRecorderBar,
  useVoiceRecorder,
} from './VoiceMessagePlayer';

const QUICK_EMOJIS = ['👋', '❤️', '🔥', '😂', '🌹', '👑', '💎', '🙏', '✨', '🎉'];
const EDIT_WINDOW_MS = 15 * 60 * 1000;

function formatMessageTime(ts: unknown): string {
  const ms = tsMillis(ts);
  if (!ms) return 'الآن';
  return new Date(ms).toLocaleTimeString('ar-SA', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getDayKey(ts: unknown): string {
  const ms = tsMillis(ts);
  if (!ms) return 'today';
  const d = new Date(ms);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

function formatDayLabel(ts: unknown): string {
  const ms = tsMillis(ts);
  if (!ms) return 'اليوم';
  const d = new Date(ms);
  const now = new Date();
  const todayKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
  const yest = new Date(now);
  yest.setDate(now.getDate() - 1);
  const yestKey = `${yest.getFullYear()}-${yest.getMonth()}-${yest.getDate()}`;
  const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  if (key === todayKey) return 'اليوم';
  if (key === yestKey) return 'أمس';
  return d.toLocaleDateString('ar-SA', { day: 'numeric', month: 'long' });
}

function highlightMatchText(text: string, query: string): React.ReactNode {
  const q = query.trim();
  if (!q) return text;
  const lower = text.toLowerCase();
  const qLower = q.toLowerCase();
  const parts: React.ReactNode[] = [];
  let cursor = 0;
  let idx = lower.indexOf(qLower, cursor);
  let keyIdx = 0;
  while (idx !== -1) {
    if (idx > cursor) parts.push(text.slice(cursor, idx));
    parts.push(
      <mark
        key={`hl-${keyIdx++}`}
        className="bg-[#2DD4BF]/35 dark:bg-[#2DD4BF]/40 text-inherit rounded px-0.5"
      >
        {text.slice(idx, idx + q.length)}
      </mark>
    );
    cursor = idx + q.length;
    idx = lower.indexOf(qLower, cursor);
  }
  if (cursor < text.length) parts.push(text.slice(cursor));
  return parts;
}

export const DirectChatPanel: React.FC<{
  conversationId: string;
  conversation?: Conversation | null;
  partnerId: string;
  partnerName: string;
  partnerAvatar: string;
  isFriend: boolean;
  profile: UserProfile;
  wallet: WalletData | null;
  messages: DirectMessage[];
  activeRoom?: InviteRoomOption | null;
  hasMoreOlder?: boolean;
  loadingOlder?: boolean;
  onLoadOlder?: () => void;
  onBack: () => void;
  onOpenUserProfile: (uid: string) => void;
  onOpenRoomById?: (roomId: string) => void;
}> = ({
  conversationId,
  conversation = null,
  partnerId,
  partnerName,
  partnerAvatar,
  isFriend,
  profile,
  wallet,
  messages,
  activeRoom = null,
  hasMoreOlder = false,
  loadingOlder = false,
  onLoadOlder,
  onBack,
  onOpenUserProfile,
  onOpenRoomById,
}) => {
  const { isDark } = useTheme();
  const { showToast } = useToast();

  const [partnerProfile, setPartnerProfile] = useState<UserProfile | null>(null);
  const [dmInput, setDmInput] = useState('');
  const [sending, setSending] = useState(false);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [pickerTab, setPickerTab] = useState<'stickers' | 'emoji'>('stickers');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [addingSticker, setAddingSticker] = useState(false);
  const [customStickers, setCustomStickers] = useState<CustomSticker[]>([]);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const [giftSheetOpen, setGiftSheetOpen] = useState(false);
  const [roomInviteOpen, setRoomInviteOpen] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [sendingGift, setSendingGift] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [blockConfirmOpen, setBlockConfirmOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState<'spam' | 'harassment' | 'hate' | 'other'>('harassment');
  const [reportDetails, setReportDetails] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [replyingTo, setReplyingTo] = useState<{
    id: string;
    senderName: string;
    text: string;
  } | null>(null);
  const [editingMsg, setEditingMsg] = useState<{ id: string; originalText: string } | null>(null);
  const [reactionBarMsgId, setReactionBarMsgId] = useState<string | null>(null);
  const [highlightedMsgId, setHighlightedMsgId] = useState<string | null>(null);
  const [reactingMsgId, setReactingMsgId] = useState<string | null>(null);
  const [isScrolledUp, setIsScrolledUp] = useState(false);
  const [unseenNewCount, setUnseenNewCount] = useState(0);

  // In-chat search state
  const [searchOpen, setSearchOpen] = useState(false);
  const [inChatQuery, setInChatQuery] = useState('');
  const [activeMatchIdx, setActiveMatchIdx] = useState(0);

  // Swipe-to-reply visual state
  const [swipeState, setSwipeState] = useState<{ id: string; offset: number } | null>(null);

  // Live clock tick (for typing & presence expiry)
  const [nowTick, setNowTick] = useState(() => Date.now());

  const threadRef = useRef<HTMLDivElement | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const stickerInputRef = useRef<HTMLInputElement | null>(null);
  const msgRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const longPressTimerRef = useRef<number | null>(null);
  const highlightTimerRef = useRef<number | null>(null);
  const lastTailMsgIdRef = useRef<string | null>(null);
  const isNearBottomRef = useRef(true);
  const lastTypingPingRef = useRef(0);
  const typingStopTimerRef = useRef<number | null>(null);
  const swipeTouchRef = useRef<{
    id: string;
    startX: number;
    startY: number;
    moved: boolean;
  } | null>(null);

  const handleVoiceError = useCallback(
    (msg: string) => {
      showToast(msg, 'error');
    },
    [showToast]
  );

  const {
    isRecording,
    elapsedMs: recElapsedMs,
    levels: recLevels,
    startRecording,
    stopRecording,
  } = useVoiceRecorder(handleVoiceError);

  useEffect(() => {
    const id = window.setInterval(() => setNowTick(Date.now()), 5000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    let active = true;
    void loadLocalStickers(profile.id).then((list) => {
      if (active) setCustomStickers(list);
    });
    return () => {
      active = false;
    };
  }, [profile.id]);

  // Auto-resize textarea up to 4 lines
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 112)}px`;
  }, [dmInput, isRecording]);

  const clearLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  useEffect(() => {
    setEmojiOpen(false);
    setPickerTab('stickers');
    setPreviewImageUrl(null);
    setDmInput('');
    setReplyingTo(null);
    setEditingMsg(null);
    setReactionBarMsgId(null);
    setHighlightedMsgId(null);
    setSearchOpen(false);
    setInChatQuery('');
    setActiveMatchIdx(0);
    setIsScrolledUp(false);
    setUnseenNewCount(0);
    isNearBottomRef.current = true;
    lastTailMsgIdRef.current = null;
    lastTypingPingRef.current = 0;
    if (!partnerId) {
      setPartnerProfile(null);
      return;
    }
    let cancelled = false;
    void getDoc(doc(db, 'profiles', partnerId))
      .then((snap) => {
        if (!cancelled && snap.exists()) {
          setPartnerProfile(snap.data() as UserProfile);
        }
      })
      .catch(() => {
        // Fallback to conversation header name/avatar
      });
    return () => {
      cancelled = true;
    };
  }, [partnerId, conversationId]);

  // Clear typing status on unmount / conversation switch
  useEffect(() => {
    const userA = conversation?.userA || '';
    return () => {
      if (typingStopTimerRef.current !== null) {
        window.clearTimeout(typingStopTimerRef.current);
      }
      if (userA && lastTypingPingRef.current > 0) {
        void setConversationTyping(conversationId, userA, profile.id, false);
      }
    };
  }, [conversationId, conversation?.userA, profile.id]);

  const latestMsg = messages.length > 0 ? messages[messages.length - 1] : null;
  const latestMsgId = latestMsg ? latestMsg.id : null;
  const latestSenderId = latestMsg ? latestMsg.senderId : null;
  useEffect(() => {
    if (!latestMsgId || latestMsgId === lastTailMsgIdRef.current) return;
    const isInitialLoad = lastTailMsgIdRef.current === null;
    const sentByMe = latestSenderId === profile.id;
    lastTailMsgIdRef.current = latestMsgId;

    if (isInitialLoad || sentByMe || isNearBottomRef.current) {
      endRef.current?.scrollIntoView({
        behavior: isInitialLoad ? 'auto' : 'smooth',
      });
      isNearBottomRef.current = true;
      setIsScrolledUp(false);
      setUnseenNewCount(0);
    } else {
      setUnseenNewCount((prev) => prev + 1);
    }
  }, [latestMsgId, latestSenderId, profile.id, conversationId]);

  useEffect(() => {
    return () => {
      clearLongPress();
      if (highlightTimerRef.current !== null) {
        window.clearTimeout(highlightTimerRef.current);
      }
    };
  }, []);

  const resolvedName = partnerProfile?.displayName || partnerName;
  const resolvedAvatar = partnerProfile?.avatarUrl ?? partnerAvatar;
  const partnerVip = partnerProfile ? vipLevelFor(partnerProfile.vipPoints) : 0;
  const [partnerVipC1, partnerVipC2] = vipColors(partnerVip);
  const myVip = vipLevelFor(profile.vipPoints);

  // Real read receipts, typing status & presence from Conversation doc
  const isUserA = Boolean(conversation?.userA && conversation.userA === profile.id);
  const partnerReadAtMs = conversation
    ? (isUserA ? conversation.readAtB : conversation.readAtA) || 0
    : 0;
  const partnerTypingAtMs = conversation
    ? (isUserA ? conversation.typingAtB : conversation.typingAtA) || 0
    : 0;
  const isPartnerTyping = partnerTypingAtMs > 0 && nowTick - partnerTypingAtMs < 6500;
  const partnerLastActivityMs = Math.max(
    partnerReadAtMs,
    partnerTypingAtMs,
    conversation?.lastSenderId === partnerId ? tsMillis(conversation.updatedAt) : 0
  );
  const isPartnerOnline =
    isPartnerTyping || (partnerLastActivityMs > 0 && nowTick - partnerLastActivityMs < 120000);

  const presenceSubtitle = useMemo(() => {
    if (isPartnerTyping) return 'يكتب الآن...';
    if (isPartnerOnline) return 'متصل الآن';
    if (partnerLastActivityMs > 0) {
      return `آخر ظهور ${formatTimeAgo(partnerLastActivityMs)}`;
    }
    return partnerProfile ? `ID ${formatPublicId(partnerProfile.publicId)}` : 'محادثة خاصة';
  }, [isPartnerTyping, isPartnerOnline, partnerLastActivityMs, partnerProfile]);

  const pingTyping = useCallback(
    (nextValue: string) => {
      const userA = conversation?.userA;
      if (!userA) return;
      if (!nextValue.trim()) {
        if (typingStopTimerRef.current !== null) {
          window.clearTimeout(typingStopTimerRef.current);
          typingStopTimerRef.current = null;
        }
        if (lastTypingPingRef.current > 0) {
          lastTypingPingRef.current = 0;
          void setConversationTyping(conversationId, userA, profile.id, false);
        }
        return;
      }

      const now = Date.now();
      if (now - lastTypingPingRef.current > 3500) {
        lastTypingPingRef.current = now;
        void setConversationTyping(conversationId, userA, profile.id, true);
      }

      if (typingStopTimerRef.current !== null) {
        window.clearTimeout(typingStopTimerRef.current);
      }
      typingStopTimerRef.current = window.setTimeout(() => {
        lastTypingPingRef.current = 0;
        void setConversationTyping(conversationId, userA, profile.id, false);
      }, 4500);
    },
    [conversation?.userA, conversationId, profile.id]
  );

  const searchMatches = useMemo(() => {
    const q = inChatQuery.trim().toLowerCase();
    if (!q) return [];
    return messages
      .filter((m) => m.text.toLowerCase().includes(q) || m.inviteRoomTitle?.toLowerCase().includes(q) || m.giftName?.toLowerCase().includes(q))
      .map((m) => m.id);
  }, [messages, inChatQuery]);

  const handleJumpToMessage = useCallback(
    (targetId: string) => {
      const el = msgRefs.current[targetId];
      if (!el) {
        showToast('الرسالة الأصلية غير معروضة أو تم حذفها.', 'gold');
        return;
      }
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setHighlightedMsgId(targetId);
      if (highlightTimerRef.current !== null) {
        window.clearTimeout(highlightTimerRef.current);
      }
      highlightTimerRef.current = window.setTimeout(() => {
        setHighlightedMsgId(null);
      }, 1700);
    },
    [showToast]
  );

  useEffect(() => {
    if (!searchOpen || searchMatches.length === 0) return;
    const safeIdx = Math.min(activeMatchIdx, searchMatches.length - 1);
    if (safeIdx !== activeMatchIdx) setActiveMatchIdx(safeIdx);
    const id = searchMatches[searchMatches.length - 1 - safeIdx];
    if (id) handleJumpToMessage(id);
  }, [activeMatchIdx, searchMatches, searchOpen, handleJumpToMessage]);

  const messageRows = useMemo(() => {
    return messages.map((m, idx) => {
      const prev = idx > 0 ? messages[idx - 1] : null;
      const next = idx < messages.length - 1 ? messages[idx + 1] : null;
      const dayKey = getDayKey(m.createdAt);
      const prevDayKey = prev ? getDayKey(prev.createdAt) : '';
      const showDayDivider = idx === 0 || dayKey !== prevDayKey;

      const closeToPrev =
        !showDayDivider &&
        prev?.senderId === m.senderId &&
        Math.abs(tsMillis(m.createdAt) - tsMillis(prev?.createdAt)) < 3 * 60 * 1000;
      const closeToNext =
        Boolean(next) &&
        getDayKey(next?.createdAt) === dayKey &&
        next?.senderId === m.senderId &&
        Math.abs(tsMillis(next?.createdAt) - tsMillis(m.createdAt)) < 3 * 60 * 1000;

      return { m, showDayDivider, closeToPrev, closeToNext };
    });
  }, [messages]);

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const text = dmInput.trim();
    if (!text || sending) return;
    setSending(true);

    if (editingMsg) {
      try {
        await editDirectMessage(conversationId, editingMsg.id, text);
        setDmInput('');
        setEditingMsg(null);
        showToast('تم تعديل الرسالة', 'success');
      } catch {
        showToast('تعذر تعديل الرسالة (ربما انتهت مهلة الـ 15 دقيقة).', 'error');
      } finally {
        setSending(false);
      }
      return;
    }

    const replySnapshot = replyingTo;
    try {
      lastTypingPingRef.current = 0;
      if (typingStopTimerRef.current !== null) {
        window.clearTimeout(typingStopTimerRef.current);
        typingStopTimerRef.current = null;
      }
      await sendDirectMessage(
        conversationId,
        profile.id,
        text,
        replySnapshot,
        null,
        { userA: conversation?.userA }
      );
      setDmInput('');
      setReplyingTo(null);
      setEmojiOpen(false);
    } catch {
      showToast('تعذر إرسال الرسالة.', 'error');
    } finally {
      setSending(false);
    }
  };

  const handleSendVoiceNote = async () => {
    if (sending) return;
    setSending(true);
    const replySnapshot = replyingTo;
    try {
      const note = await stopRecording(false);
      if (!note) return;
      await sendDirectMessage(
        conversationId,
        profile.id,
        '🎤 رسالة صوتية',
        replySnapshot,
        {
          mediaType: 'voice',
          mediaUrl: note.dataUrl,
          voiceDurationMs: note.durationMs,
          voiceWaveform: note.waveform,
        },
        { userA: conversation?.userA }
      );
      setReplyingTo(null);
      showToast('تم إرسال الرسالة الصوتية', 'success');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'تعذر إرسال الرسالة الصوتية.',
        'error'
      );
    } finally {
      setSending(false);
    }
  };

  const handleSendRoomInvite = async (room: InviteRoomOption) => {
    if (sending) return;
    setSending(true);
    try {
      await sendDirectMessage(
        conversationId,
        profile.id,
        `🎙️ دعوة لغرفة: ${room.title}`,
        null,
        {
          mediaType: 'room_invite',
          inviteRoomId: room.id,
          inviteRoomTitle: room.title,
          inviteRoomCategory: room.category,
          inviteRoomCover: room.coverUrl,
        },
        { userA: conversation?.userA }
      );
      showToast(`تم إرسال دعوة غرفة "${room.title}"`, 'success');
    } catch {
      showToast('تعذر إرسال دعوة الغرفة.', 'error');
    } finally {
      setSending(false);
    }
  };

  const handleAddCustomSticker = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || addingSticker) return;
    setAddingSticker(true);
    try {
      const processed = await processChatStickerFile(file);
      const saved = await saveLocalSticker({
        ownerUid: profile.id,
        dataUrl: processed.dataUrl,
        isGif: processed.isGif,
      });
      setCustomStickers((prev) => [saved, ...prev]);
      showToast('تمت إضافة الملصق من جوالك.', 'success');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'تعذر إضافة الملصق.',
        'error'
      );
    } finally {
      setAddingSticker(false);
    }
  };

  const handleRemoveCustomSticker = async (stickerId: string) => {
    setCustomStickers((prev) => prev.filter((s) => s.id !== stickerId));
    await removeLocalSticker(stickerId);
  };

  const handleSendCustomSticker = async (sticker: CustomSticker) => {
    if (sending) return;
    setSending(true);
    const replySnapshot = replyingTo;
    try {
      await sendDirectMessage(
        conversationId,
        profile.id,
        '✨ ملصق',
        replySnapshot,
        {
          mediaType: 'image',
          mediaUrl: sticker.dataUrl,
          previewLabel: '✨ ملصق',
        },
        { userA: conversation?.userA }
      );
      setReplyingTo(null);
      setEmojiOpen(false);
    } catch {
      showToast('تعذر إرسال الملصق.', 'error');
    } finally {
      setSending(false);
    }
  };

  const handlePickImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || uploadingImage || sending) return;
    setUploadingImage(true);
    const replySnapshot = replyingTo;
    try {
      const processed = await processChatImageFile(file);
      const caption = dmInput.trim();
      await sendDirectMessage(
        conversationId,
        profile.id,
        caption || (processed.isGif ? 'GIF متحركة' : '📷 صورة'),
        replySnapshot,
        {
          mediaType: 'image',
          mediaUrl: processed.dataUrl,
          previewLabel: processed.isGif ? 'GIF متحركة' : '📷 صورة',
        },
        { userA: conversation?.userA }
      );
      setDmInput('');
      setReplyingTo(null);
      setEmojiOpen(false);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'تعذر معالجة الصورة أو إرسالها.',
        'error'
      );
    } finally {
      setUploadingImage(false);
    }
  };

  const handleStartReply = (m: DirectMessage) => {
    const senderName = m.senderId === profile.id ? profile.displayName || 'أنت' : resolvedName;
    const replySnippet =
      m.mediaType === 'image' && m.text === '📷 صورة'
        ? '📷 صورة'
        : m.mediaType === 'voice'
          ? '🎤 رسالة صوتية'
          : m.mediaType === 'room_invite'
            ? `🎙️ ${m.inviteRoomTitle || 'دعوة لغرفة'}`
            : m.text.slice(0, 140);
    setEditingMsg(null);
    setReplyingTo({
      id: m.id,
      senderName: senderName.slice(0, 40),
      text: replySnippet,
    });
    setReactionBarMsgId(null);
    window.setTimeout(() => textareaRef.current?.focus(), 20);
  };

  const handleStartEdit = (m: DirectMessage) => {
    setReplyingTo(null);
    setReactionBarMsgId(null);
    setEditingMsg({ id: m.id, originalText: m.text });
    setDmInput(m.text);
    window.setTimeout(() => textareaRef.current?.focus(), 20);
  };

  const handleCopyMessage = async (text: string) => {
    setReactionBarMsgId(null);
    try {
      await navigator.clipboard.writeText(text);
      showToast('تم نسخ النص', 'success');
    } catch {
      showToast('تعذر النسخ حالياً.', 'error');
    }
  };

  const handlePinMessage = async (m: DirectMessage) => {
    setReactionBarMsgId(null);
    try {
      if (conversation?.pinnedMsgId === m.id) {
        await unpinDirectMessage(conversationId);
        showToast('تم إلغاء تثبيت الرسالة', 'gold');
      } else {
        const senderName = m.senderId === profile.id ? profile.displayName || 'أنت' : resolvedName;
        await pinDirectMessage(conversationId, {
          id: m.id,
          text: m.text,
          senderName,
        });
        showToast('تم تثبيت الرسالة أعلى المحادثة', 'success');
      }
    } catch {
      showToast('تعذر تحديث الرسالة المثبتة.', 'error');
    }
  };

  const handleToggleReaction = async (messageId: string, emoji: string) => {
    if (reactingMsgId === messageId) return;
    setReactingMsgId(messageId);
    setReactionBarMsgId(null);
    try {
      await toggleDirectMessageReaction({
        conversationId,
        messageId,
        uid: profile.id,
        emoji,
      });
    } catch {
      showToast('تعذر حفظ التفاعل.', 'error');
    } finally {
      setReactingMsgId(null);
    }
  };

  const handleSendGiftInDm = async (gift: GiftDefinition) => {
    if (!partnerId || sendingGift) return;
    setSendingGift(true);
    try {
      await sendGift({
        sender: profile,
        recipientId: partnerId,
        recipientName: resolvedName,
        roomId: '',
        gift,
      });
      await sendDirectMessage(
        conversationId,
        profile.id,
        `${gift.emoji} أرسلت لك هدية: ${gift.name} (${formatNum(gift.coins)} عملة)`,
        null,
        {
          mediaType: 'gift',
          giftId: gift.id,
          giftName: gift.name,
          giftEmoji: gift.emoji,
          giftCoins: gift.coins,
        },
        { userA: conversation?.userA }
      );
      setGiftSheetOpen(false);
      showToast(`تم إرسال ${gift.name} إلى ${resolvedName}`, 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'تعذر إرسال الهدية.';
      showToast(msg, 'error');
    } finally {
      setSendingGift(false);
    }
  };

  const handleDeleteMessage = async (msgId: string) => {
    if (deletingId) return;
    setDeletingId(msgId);
    setReactionBarMsgId(null);
    try {
      await deleteDirectMessage(conversationId, msgId);
      showToast('تم حذف الرسالة', 'gold');
    } catch {
      showToast('تعذر حذف الرسالة.', 'error');
    } finally {
      setDeletingId(null);
    }
  };

  const handleBlockPartner = async () => {
    if (!partnerId) return;
    const targetObj: UserProfile = partnerProfile || {
      id: partnerId,
      publicId: 10000,
      displayName: resolvedName,
      avatarUrl: resolvedAvatar,
      bio: '',
      vipPoints: 0,
      role: 'member',
      isBanned: false,
      activeFrameId: '',
      activeEntryEffectId: '',
    };
    await blockUser(profile.id, targetObj);
    showToast(`تم حظر ${resolvedName}`, 'gold');
    onBack();
  };

  const mediaCount = useMemo(
    () =>
      messages.filter(
        (m) =>
          m.mediaType === 'image' ||
          m.mediaType === 'voice' ||
          m.mediaType === 'gift' ||
          m.mediaType === 'room_invite' ||
          m.text.includes('أرسلت لك هدية:')
      ).length,
    [messages]
  );

  return (
    <div className="relative flex flex-col h-full min-h-0 overflow-hidden bg-[#F5F3EE] dark:bg-[#05060B] text-[#181A22] dark:text-[#ECEEF5]">
      {/* Subtle Ambient Obsidian + Partner VIP Glow Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none hidden dark:block absolute inset-0 overflow-hidden"
      >
        <div
          className="absolute -top-24 right-1/4 w-80 h-80 rounded-full blur-[96px] opacity-90"
          style={{
            background:
              partnerVip > 0
                ? `radial-gradient(circle, ${partnerVipC1}22, transparent 70%)`
                : 'radial-gradient(circle, rgba(45,212,191,0.11), transparent 70%)',
          }}
        />
        <div className="absolute top-1/2 -left-16 w-72 h-72 rounded-full bg-[#7C3AED]/[0.055] blur-[96px]" />
        <div
          className="absolute bottom-14 left-12 w-72 h-72 rounded-full blur-[88px] opacity-85"
          style={{
            background:
              partnerVip > 0
                ? `radial-gradient(circle, ${partnerVipC2}1C, transparent 70%)`
                : 'radial-gradient(circle, rgba(245,184,46,0.06), transparent 70%)',
          }}
        />
      </div>

      {/* Floating Royal Smoked-Glass Header */}
      <header className="relative z-20 shrink-0 mx-2.5 sm:mx-4 mt-[calc(8px+env(safe-area-inset-top))] h-[60px] px-3 sm:px-4 rounded-[24px] overflow-hidden bg-white/88 dark:bg-[#0B0E18]/60 backdrop-blur-2xl border border-black/[0.06] dark:border-white/[0.13] flex items-center justify-between gap-2 shadow-[0_8px_28px_rgba(15,23,42,0.06)] dark:shadow-[0_14px_38px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.12)]">
        <span
          aria-hidden="true"
          className="hidden dark:block pointer-events-none absolute top-0 inset-x-8 h-px opacity-85"
          style={{
            background:
              partnerVip > 0
                ? `linear-gradient(90deg, transparent, ${partnerVipC1}AA, ${partnerVipC2}AA, transparent)`
                : 'linear-gradient(90deg, transparent, rgba(255,255,255,0.28), transparent)',
          }}
        />
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="رجوع إلى المحادثات"
            className="lg:hidden min-w-[40px] min-h-[40px] rounded-full hover:bg-black/[0.05] dark:hover:bg-white/[0.08] text-[#181A22] dark:text-[#ECEEF5] flex items-center justify-center shrink-0 lux-press cursor-pointer"
          >
            <ChevronRight className="w-[22px] h-[22px]" />
          </button>

          <button
            type="button"
            onClick={() => partnerId && onOpenUserProfile(partnerId)}
            className="flex items-center gap-2.5 min-w-0 text-right hover:opacity-90 active:scale-[0.99] transition-all cursor-pointer"
          >
            <div className="relative shrink-0">
              <GoldAvatar
                url={resolvedAvatar}
                name={resolvedName}
                size="sm"
                frameId={partnerProfile?.activeFrameId}
                vipLevel={partnerVip}
              />
              {isPartnerOnline && (
                <span
                  aria-label="متصل الآن"
                  className="absolute -bottom-0.5 -left-0.5 w-2.5 h-2.5 rounded-full bg-[#22C55E] border-2 border-white dark:border-[#0B0C14]"
                />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <VipUsername
                  name={resolvedName}
                  vipLevel={partnerVip}
                  className="text-[14px] sm:text-[15px] font-extrabold max-w-[140px] sm:max-w-[240px]"
                />
                {partnerVip > 0 && <VipBadge level={partnerVip} size="sm" />}
              </div>
              <p
                className={`text-[11px] truncate tabular-nums transition-colors ${
                  isPartnerTyping
                    ? 'text-[#0D9488] dark:text-[#2DD4BF] font-bold'
                    : isPartnerOnline
                      ? 'text-[#15803D] dark:text-[#4ADE80] font-semibold'
                      : 'text-[#686D7E] dark:text-[#98A0B8]'
                }`}
              >
                {presenceSubtitle}
                {isFriend && !isPartnerTyping ? ' · صديق' : ''}
              </p>
            </div>
          </button>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setSearchOpen((prev) => {
                const next = !prev;
                if (next) {
                  window.setTimeout(() => searchInputRef.current?.focus(), 40);
                } else {
                  setInChatQuery('');
                  setActiveMatchIdx(0);
                }
                return next;
              });
            }}
            aria-label="بحث داخل المحادثة"
            className={`min-w-[38px] min-h-[38px] rounded-full flex items-center justify-center transition-colors lux-press cursor-pointer ${
              searchOpen
                ? 'bg-[#0D9488]/14 text-[#0D9488] dark:bg-[#2DD4BF]/18 dark:text-[#2DD4BF]'
                : 'hover:bg-black/[0.05] dark:hover:bg-white/[0.08] text-[#4B5060] dark:text-[#C5CBE0]'
            }`}
          >
            <Search className="w-[17px] h-[17px]" />
          </button>
          <button
            type="button"
            onClick={() => setGiftSheetOpen(true)}
            aria-label="إرسال هدية"
            className="min-w-[38px] min-h-[38px] rounded-full hover:bg-black/[0.05] dark:hover:bg-white/[0.08] text-[#B47709] dark:text-[#F5B82E] flex items-center justify-center transition-colors lux-press cursor-pointer"
          >
            <Gift className="w-[18px] h-[18px]" />
          </button>
          <button
            type="button"
            onClick={() => setOptionsOpen(true)}
            aria-label="خيارات المحادثة"
            className="min-w-[38px] min-h-[38px] rounded-full hover:bg-black/[0.05] dark:hover:bg-white/[0.08] text-[#4B5060] dark:text-[#C5CBE0] flex items-center justify-center transition-colors lux-press cursor-pointer"
          >
            <MoreHorizontal className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Toggleable Floating In-Chat Search Bar */}
      {searchOpen && (
        <div className="relative z-10 shrink-0 mx-2.5 sm:mx-4 mt-1.5 px-3 py-2 rounded-2xl bg-white/88 dark:bg-[#0B0E18]/58 backdrop-blur-xl border border-black/[0.06] dark:border-white/[0.11] flex items-center gap-2 shadow-[0_6px_20px_rgba(15,23,42,0.05)] dark:shadow-[0_10px_28px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.09)]">
          <div className="relative flex-1 min-w-0">
            <Search className="w-3.5 h-3.5 text-[#787D8E] dark:text-[#8E93A6] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={inChatQuery}
              onChange={(e) => {
                setInChatQuery(e.target.value);
                setActiveMatchIdx(0);
              }}
              placeholder="ابحث داخل الرسائل..."
              className="w-full h-9 bg-black/[0.04] dark:bg-white/[0.06] border border-black/[0.07] dark:border-white/[0.10] focus:border-[#0D9488]/50 dark:focus:border-[#2DD4BF]/50 rounded-xl pr-8 pl-3 text-xs text-[#181A22] dark:text-white placeholder:text-[#787D8E] dark:placeholder:text-[#8E93A6] outline-none"
            />
          </div>
          {inChatQuery.trim() && (
            <div className="flex items-center gap-1 shrink-0 text-[11px] font-bold text-[#686D7E] dark:text-[#B4BACF] tabular-nums">
              <span>
                {searchMatches.length === 0
                  ? '0 نتيجة'
                  : `${activeMatchIdx + 1}/${searchMatches.length}`}
              </span>
              <button
                type="button"
                disabled={searchMatches.length === 0}
                onClick={() =>
                  setActiveMatchIdx((prev) => (prev + 1) % searchMatches.length)
                }
                aria-label="النتيجة السابقة"
                className="w-7 h-7 rounded-lg hover:bg-black/[0.06] dark:hover:bg-white/[0.08] flex items-center justify-center disabled:opacity-35 cursor-pointer"
              >
                <ChevronUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={searchMatches.length === 0}
                onClick={() =>
                  setActiveMatchIdx(
                    (prev) => (prev - 1 + searchMatches.length) % searchMatches.length
                  )
                }
                aria-label="النتيجة التالية"
                className="w-7 h-7 rounded-lg hover:bg-black/[0.06] dark:hover:bg-white/[0.08] flex items-center justify-center disabled:opacity-35 cursor-pointer"
              >
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              setSearchOpen(false);
              setInChatQuery('');
              setActiveMatchIdx(0);
            }}
            aria-label="إغلاق البحث"
            className="w-8 h-8 rounded-full hover:bg-black/[0.06] dark:hover:bg-white/[0.08] text-[#686D7E] dark:text-[#98A0B8] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Pinned Message Floating Slim Glass Banner */}
      {conversation?.pinnedMsgId && conversation?.pinnedMsgText && (
        <div className="relative z-10 shrink-0 mx-2.5 sm:mx-4 mt-1.5 px-3.5 py-2 rounded-2xl bg-[#EAF7F4]/92 dark:bg-[#0D1F25]/62 backdrop-blur-xl border border-[#0D9488]/22 dark:border-[#2DD4BF]/30 flex items-center justify-between gap-2.5 shadow-[0_6px_18px_rgba(13,148,136,0.06)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(94,234,212,0.16)]">
          <button
            type="button"
            onClick={() => conversation.pinnedMsgId && handleJumpToMessage(conversation.pinnedMsgId)}
            className="flex items-center gap-2.5 min-w-0 flex-1 text-right cursor-pointer"
          >
            <Pin className="w-3.5 h-3.5 text-[#0D9488] dark:text-[#2DD4BF] shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-[10.5px] font-extrabold text-[#0F766E] dark:text-[#5EEAD4] truncate">
                رسالة مثبتة · {conversation.pinnedMsgSender || 'عضو'}
              </p>
              <p className="text-xs text-[#2D3140] dark:text-white/85 truncate">
                {conversation.pinnedMsgText}
              </p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => void unpinDirectMessage(conversationId)}
            aria-label="إلغاء تثبيت الرسالة"
            className="w-7 h-7 rounded-full hover:bg-black/[0.06] dark:hover:bg-white/[0.10] text-[#686D7E] dark:text-[#98A0B8] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Scrollable Message Thread */}
      <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden">
        <div
          ref={threadRef}
          onScroll={(e) => {
            const el = e.currentTarget;
            const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight <= 90;
            isNearBottomRef.current = nearBottom;
            setIsScrolledUp(!nearBottom);
            if (nearBottom) setUnseenNewCount(0);
          }}
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3.5 sm:px-6 py-4 space-y-1"
          onClick={() => {
            if (reactionBarMsgId) setReactionBarMsgId(null);
          }}
        >
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-6 py-12">
              <GoldAvatar
                url={resolvedAvatar}
                name={resolvedName}
                size="lg"
                frameId={partnerProfile?.activeFrameId}
                vipLevel={partnerVip}
              />
              <div className="mt-4 flex items-center justify-center gap-1.5">
                <VipUsername
                  name={resolvedName}
                  vipLevel={partnerVip}
                  className="text-base font-extrabold"
                />
                {partnerVip > 0 && <VipBadge level={partnerVip} size="sm" />}
              </div>
              <p className="mt-1.5 text-[12.5px] text-[#686D7E] dark:text-[#98A0B8] max-w-xs leading-relaxed">
                لا توجد رسائل بعد في هذه المحادثة. ابدأ التحية أو أرسل رسالة صوتية أو هدية ترحيبية.
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setDmInput('السلام عليكم 👋');
                    textareaRef.current?.focus();
                  }}
                  className="min-h-[40px] px-4 rounded-2xl bg-white dark:bg-black/38 dark:backdrop-blur-md border border-black/[0.07] dark:border-white/[0.12] hover:border-[#0D9488]/45 dark:hover:border-[#2DD4BF]/45 text-xs font-bold text-[#181A22] dark:text-[#ECEEF5] lux-press cursor-pointer transition-colors"
                >
                  👋 السلام عليكم
                </button>
                <button
                  type="button"
                  onClick={() => setGiftSheetOpen(true)}
                  className="min-h-[40px] px-4 rounded-2xl bg-[#F5B82E]/12 border border-[#B47709]/25 dark:border-[#F5B82E]/35 text-xs font-bold text-[#92580A] dark:text-[#FDE68A] lux-press cursor-pointer transition-colors"
                >
                  🎁 إرسال هدية
                </button>
              </div>
            </div>
          ) : (
            <>
              {hasMoreOlder && onLoadOlder && (
                <div className="flex justify-center pb-2.5">
                  <button
                    type="button"
                    disabled={loadingOlder}
                    onClick={onLoadOlder}
                    className="min-h-[34px] px-4 rounded-full bg-white dark:bg-black/38 dark:backdrop-blur-md border border-black/[0.07] dark:border-white/[0.12] hover:border-[#0D9488]/40 dark:hover:border-[#2DD4BF]/40 text-xs font-bold text-[#0D9488] dark:text-[#2DD4BF] disabled:opacity-50 lux-press cursor-pointer transition-colors"
                  >
                    {loadingOlder ? 'جاري التحميل...' : 'تحميل رسائل أقدم'}
                  </button>
                </div>
              )}

              {messageRows.map(({ m, showDayDivider, closeToPrev, closeToNext }) => {
                const mine = m.senderId === profile.id;
                const isGiftMsg = m.mediaType === 'gift' || m.text.includes('أرسلت لك هدية:');
                const isVoiceMsg = m.mediaType === 'voice' && Boolean(m.mediaUrl);
                const isRoomInviteMsg = m.mediaType === 'room_invite' && Boolean(m.inviteRoomId);
                const stickerSpec = m.mediaType === 'sticker' ? getDmStickerById(m.stickerId) : null;
                const isImageMsg = m.mediaType === 'image' && Boolean(m.mediaUrl);
                const isCustomSticker = isImageMsg && m.text === '✨ ملصق';
                const isBarOpen = reactionBarMsgId === m.id;
                const isHighlighted = highlightedMsgId === m.id;
                const isPinnedMsg = conversation?.pinnedMsgId === m.id;
                const msgMs = tsMillis(m.createdAt);
                const canEdit =
                  mine &&
                  !m.mediaType &&
                  !isGiftMsg &&
                  msgMs > 0 &&
                  nowTick - msgMs < EDIT_WINDOW_MS;
                const isReadByPartner = mine && msgMs > 0 && partnerReadAtMs >= msgMs;
                const swipeOffset = swipeState?.id === m.id ? swipeState.offset : 0;

                const reactionEntries = Object.entries(m.reactions || {});
                const myReaction = m.reactions?.[profile.id] || null;
                const groupedReactions: Array<{
                  emoji: string;
                  count: number;
                  reactedByMe: boolean;
                }> = [];
                reactionEntries.forEach(([uid, em]) => {
                  const existing = groupedReactions.find((r) => r.emoji === em);
                  if (existing) {
                    existing.count += 1;
                    if (uid === profile.id) existing.reactedByMe = true;
                  } else {
                    groupedReactions.push({
                      emoji: em,
                      count: 1,
                      reactedByMe: uid === profile.id,
                    });
                  }
                });

                const isPlainBubble =
                  !isGiftMsg && !isRoomInviteMsg && !stickerSpec && !isCustomSticker;

                return (
                  <React.Fragment key={m.id}>
                    {showDayDivider && (
                      <div className="py-3.5 flex items-center justify-center gap-3">
                        <span
                          className="flex-1 max-w-[72px] h-px bg-black/[0.07] dark:bg-white/[0.08]"
                          aria-hidden="true"
                        />
                        <span className="text-[11px] font-semibold text-[#6E7385] dark:text-[#8E95AC] whitespace-nowrap">
                          {formatDayLabel(m.createdAt)}
                        </span>
                        <span
                          className="flex-1 max-w-[72px] h-px bg-black/[0.07] dark:bg-white/[0.08]"
                          aria-hidden="true"
                        />
                      </div>
                    )}

                    <div
                      ref={(el) => {
                        msgRefs.current[m.id] = el;
                      }}
                      className={`group relative flex flex-col ${
                        mine ? 'items-start' : 'items-end'
                      } ${closeToPrev ? 'mt-0.5' : 'mt-2.5'}`}
                    >
                      {/* Floating Reaction + Quick Action Picker */}
                      {isBarOpen && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className={`mb-1.5 z-20 flex items-center gap-0.5 sm:gap-1 px-2 py-1.5 rounded-full bg-white/95 dark:bg-[#0F111A]/88 backdrop-blur-2xl border border-black/[0.08] dark:border-white/[0.14] shadow-[0_8px_24px_rgba(15,23,42,0.12)] dark:shadow-[0_10px_28px_rgba(0,0,0,0.55)] max-w-full overflow-x-auto ${
                            mine ? 'self-start' : 'self-end'
                          }`}
                        >
                          {DM_REACTION_EMOJIS.map((em) => {
                            const active = myReaction === em;
                            return (
                              <button
                                key={em}
                                type="button"
                                onClick={() => void handleToggleReaction(m.id, em)}
                                aria-label={`تفاعل بـ ${em}`}
                                className={`w-8 h-8 rounded-full text-base flex items-center justify-center shrink-0 transition-transform active:scale-90 cursor-pointer ${
                                  active
                                    ? 'bg-[#0D9488]/20 dark:bg-[#2DD4BF]/25 ring-1 ring-[#0D9488] dark:ring-[#2DD4BF] scale-110'
                                    : 'hover:bg-black/[0.06] dark:hover:bg-white/10'
                                }`}
                              >
                                {em}
                              </button>
                            );
                          })}
                          <span className="w-px h-5 bg-black/[0.08] dark:bg-white/12 mx-0.5 shrink-0" />
                          <button
                            type="button"
                            onClick={() => handleStartReply(m)}
                            aria-label="رد على الرسالة"
                            title="رد"
                            className="h-8 px-2 rounded-full bg-black/[0.04] dark:bg-white/[0.06] hover:bg-[#0D9488]/15 dark:hover:bg-[#2DD4BF]/20 text-[11px] font-bold text-[#15161D] dark:text-[#E4E4EA] inline-flex items-center gap-1 shrink-0 cursor-pointer"
                          >
                            <CornerUpLeft className="w-3.5 h-3.5" />
                            <span>رد</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleCopyMessage(m.text)}
                            aria-label="نسخ النص"
                            title="نسخ"
                            className="w-8 h-8 rounded-full hover:bg-black/[0.06] dark:hover:bg-white/10 text-[#4B5060] dark:text-[#C5CBE0] flex items-center justify-center shrink-0 cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handlePinMessage(m)}
                            aria-label={isPinnedMsg ? 'إلغاء التثبيت' : 'تثبيت الرسالة'}
                            title={isPinnedMsg ? 'إلغاء التثبيت' : 'تثبيت'}
                            className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 cursor-pointer ${
                              isPinnedMsg
                                ? 'bg-[#2DD4BF]/20 text-[#0D9488] dark:text-[#2DD4BF]'
                                : 'hover:bg-black/[0.06] dark:hover:bg-white/10 text-[#4B5060] dark:text-[#C5CBE0]'
                            }`}
                          >
                            <Pin className="w-3.5 h-3.5" />
                          </button>
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => handleStartEdit(m)}
                              aria-label="تعديل الرسالة"
                              title="تعديل"
                              className="w-8 h-8 rounded-full hover:bg-black/[0.06] dark:hover:bg-white/10 text-[#0D9488] dark:text-[#5EEAD4] flex items-center justify-center shrink-0 cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {mine && (
                            <button
                              type="button"
                              onClick={() => void handleDeleteMessage(m.id)}
                              aria-label="حذف الرسالة"
                              title="حذف"
                              className="w-8 h-8 rounded-full hover:bg-[#E5484D]/15 text-[#DC2626] dark:text-[#FB7185] flex items-center justify-center shrink-0 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      )}

                      <div
                        className={`relative flex items-end gap-1.5 max-w-[92%] sm:max-w-[78%] ${
                          mine ? 'flex-row' : 'flex-row-reverse'
                        }`}
                      >
                        {/* Swipe-to-Reply Hint Icon */}
                        {Math.abs(swipeOffset) > 12 && (
                          <div
                            aria-hidden="true"
                            style={{ opacity: Math.min(1, Math.abs(swipeOffset) / 52) }}
                            className={`absolute top-1/2 -translate-y-1/2 ${
                              mine ? '-left-9' : '-right-9'
                            } w-7 h-7 rounded-full bg-[#2DD4BF]/20 border border-[#2DD4BF]/40 text-[#0D9488] dark:text-[#2DD4BF] flex items-center justify-center pointer-events-none`}
                          >
                            <CornerUpLeft className="w-3.5 h-3.5" />
                          </div>
                        )}

                        {/* Message Bubble (Swipeable on Touch) */}
                        <div
                          onDoubleClick={() => void handleToggleReaction(m.id, '❤️')}
                          onTouchStart={(e) => {
                            const t = e.touches[0];
                            swipeTouchRef.current = {
                              id: m.id,
                              startX: t.clientX,
                              startY: t.clientY,
                              moved: false,
                            };
                            clearLongPress();
                            longPressTimerRef.current = window.setTimeout(() => {
                              setReactionBarMsgId(m.id);
                            }, 420);
                          }}
                          onTouchMove={(e) => {
                            const st = swipeTouchRef.current;
                            if (!st || st.id !== m.id) return;
                            const t = e.touches[0];
                            const dx = t.clientX - st.startX;
                            const dy = Math.abs(t.clientY - st.startY);
                            if (Math.abs(dx) > 10 || dy > 10) {
                              clearLongPress();
                            }
                            if (dy < 22 && Math.abs(dx) > 10 && Math.abs(dx) > dy * 1.4) {
                              st.moved = true;
                              const clamped = Math.max(-72, Math.min(72, dx * 0.72));
                              setSwipeState({ id: m.id, offset: clamped });
                            }
                          }}
                          onTouchEnd={() => {
                            clearLongPress();
                            const st = swipeTouchRef.current;
                            swipeTouchRef.current = null;
                            if (st && st.id === m.id && swipeState?.id === m.id) {
                              if (Math.abs(swipeState.offset) >= 48) {
                                handleStartReply(m);
                              }
                            }
                            setSwipeState(null);
                          }}
                          onTouchCancel={() => {
                            clearLongPress();
                            swipeTouchRef.current = null;
                            setSwipeState(null);
                          }}
                          style={{
                            transform: swipeOffset ? `translateX(${swipeOffset}px)` : undefined,
                            transition: swipeOffset ? 'none' : 'transform 180ms cubic-bezier(0.16,1,0.3,1)',
                            ...(isPlainBubble && !isVoiceMsg
                              ? vipChatBubbleStyle(mine ? myVip : partnerVip)
                              : stickerSpec
                                ? {
                                    background: stickerSpec.gradient,
                                    border: `1px solid ${stickerSpec.borderHex}`,
                                  }
                                : undefined),
                          }}
                          className={`relative min-w-0 text-[13.5px] leading-[1.65] ${
                            isHighlighted
                              ? 'ring-2 ring-[#0D9488] dark:ring-[#2DD4BF] shadow-[0_0_20px_rgba(45,212,191,0.32)]'
                              : ''
                          } ${
                            stickerSpec
                              ? 'px-4 py-3 rounded-3xl shadow-[0_8px_22px_rgba(0,0,0,0.3)]'
                              : isCustomSticker
                                ? 'p-1 rounded-2xl bg-transparent'
                                : isGiftMsg || isRoomInviteMsg
                                  ? 'p-0 bg-transparent'
                                  : isImageMsg
                                    ? `p-1.5 rounded-[18px] ${
                                        mine
                                          ? 'bg-[#E3F5F1] dark:bg-[#0E3130]/75 dark:backdrop-blur-md border border-[#0D9488]/20 dark:border-[#2DD4BF]/28 text-[#0F2E2B] dark:text-[#E8F6F4]'
                                          : 'bg-white dark:bg-black/40 dark:backdrop-blur-md border border-black/[0.06] dark:border-white/[0.11] text-[#181A22] dark:text-[#E8EAF2]'
                                      }`
                                      : mine
                                        ? `px-3.5 py-2.5 bg-[#E3F5F1] dark:bg-[#0D2E30]/68 dark:backdrop-blur-xl border border-[#0D9488]/22 dark:border-[#2DD4BF]/30 text-[#0F2E2B] dark:text-[#EAF9F7] shadow-[0_2px_10px_rgba(13,148,136,0.06)] dark:shadow-[0_6px_18px_rgba(0,0,0,0.28),inset_0_1px_0_rgba(153,246,228,0.18)] rounded-[20px] ${
                                            closeToPrev ? 'rounded-tr-md' : ''
                                          } ${closeToNext ? 'rounded-br-md' : 'rounded-br-sm'}`
                                        : `px-3.5 py-2.5 bg-white/94 dark:bg-[#0D101B]/58 dark:backdrop-blur-xl border border-black/[0.06] dark:border-white/[0.12] text-[#181A22] dark:text-[#ECEEF5] shadow-[0_2px_12px_rgba(15,23,42,0.045)] dark:shadow-[0_6px_18px_rgba(0,0,0,0.3),inset_0_1px_0_rgba(255,255,255,0.13)] rounded-[20px] ${
                                            closeToPrev ? 'rounded-tl-md' : ''
                                          } ${closeToNext ? 'rounded-bl-md' : 'rounded-bl-sm'}`
                          }`}
                        >
                          {/* Quoted Message Snippet */}
                          {m.replyToId && m.replyToText && !isGiftMsg && !isRoomInviteMsg && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (m.replyToId) handleJumpToMessage(m.replyToId);
                              }}
                              className={`w-full mb-2 px-2.5 py-1.5 rounded-xl text-right border-r-2 transition-colors cursor-pointer ${
                                mine
                                  ? 'bg-[#0D9488]/10 hover:bg-[#0D9488]/15 dark:bg-black/30 dark:hover:bg-black/42 border-[#0D9488] dark:border-[#5EEAD4]'
                                  : 'bg-black/[0.04] hover:bg-black/[0.07] dark:bg-white/[0.06] dark:hover:bg-white/[0.1] border-[#B47709] dark:border-[#F5B82E]'
                              }`}
                            >
                              <p
                                className={`text-[10.5px] font-extrabold truncate ${
                                  mine
                                    ? 'text-[#0F766E] dark:text-[#5EEAD4]'
                                    : 'text-[#92580A] dark:text-[#F5B82E]'
                                }`}
                              >
                                {m.replyToSenderName || 'رسالة'}
                              </p>
                              <p className="text-[11.5px] text-[#3F4352] dark:text-white/75 truncate mt-0.5">
                                {m.replyToText}
                              </p>
                            </button>
                          )}

                          {isGiftMsg ? (
                            <GiftMessageCard message={m} mine={mine} />
                          ) : isRoomInviteMsg ? (
                            <RoomInviteMessageCard
                              roomId={m.inviteRoomId!}
                              title={m.inviteRoomTitle || 'غرفة صوتية'}
                              category={m.inviteRoomCategory}
                              coverUrl={m.inviteRoomCover}
                              onJoin={onOpenRoomById}
                            />
                          ) : isVoiceMsg ? (
                            <VoiceMessagePlayer
                              mediaUrl={m.mediaUrl!}
                              durationMs={m.voiceDurationMs}
                              waveform={m.voiceWaveform}
                              mine={mine}
                            />
                          ) : stickerSpec ? (
                            <div className="flex flex-col items-center justify-center min-w-[96px] gap-1 select-none">
                              <span className="text-5xl leading-none drop-shadow-[0_4px_10px_rgba(0,0,0,0.35)]">
                                {stickerSpec.emoji}
                              </span>
                              <span
                                className="text-xs font-black tracking-tight"
                                style={{ color: stickerSpec.textHex }}
                              >
                                {stickerSpec.label}
                              </span>
                            </div>
                          ) : isCustomSticker ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setPreviewImageUrl(m.mediaUrl || null);
                              }}
                              className="block cursor-pointer active:scale-95 transition-transform"
                            >
                              <img
                                src={m.mediaUrl}
                                alt="ملصق"
                                loading="lazy"
                                decoding="async"
                                className="w-[132px] h-[132px] sm:w-[148px] sm:h-[148px] object-contain drop-shadow-[0_6px_16px_rgba(0,0,0,0.45)] block"
                              />
                            </button>
                          ) : isImageMsg ? (
                            <div className="space-y-1.5">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setPreviewImageUrl(m.mediaUrl || null);
                                }}
                                className="block rounded-xl overflow-hidden bg-black/30 max-w-[240px] sm:max-w-[280px] cursor-pointer active:opacity-90"
                              >
                                <img
                                  src={m.mediaUrl}
                                  alt={m.text || 'صورة'}
                                  loading="lazy"
                                  decoding="async"
                                  className="w-full max-h-[280px] object-cover block"
                                />
                              </button>
                              {m.text && m.text !== '📷 صورة' && m.text !== 'GIF متحركة' && (
                                <p
                                  style={vipChatTextStyle(
                                    mine ? myVip : partnerVip,
                                    isDark ? 'dark' : 'light'
                                  )}
                                  className="px-2 pt-0.5 break-words whitespace-pre-wrap text-[13px]"
                                >
                                  {highlightMatchText(m.text, inChatQuery)}
                                </p>
                              )}
                            </div>
                          ) : (
                            <p
                              style={vipChatTextStyle(
                                mine ? myVip : partnerVip,
                                isDark ? 'dark' : 'light'
                              )}
                              className="break-words whitespace-pre-wrap"
                            >
                              {highlightMatchText(m.text, inChatQuery)}
                            </p>
                          )}

                          {/* Timestamp + Edited Label + Real Read Receipts */}
                          <div
                            className={`mt-1 flex items-center gap-1.5 text-[10px] tabular-nums ${
                              isImageMsg && !isCustomSticker
                                ? 'px-2 pb-0.5'
                                : isGiftMsg || isRoomInviteMsg
                                  ? 'px-1.5'
                                  : ''
                            } ${
                              stickerSpec
                                ? 'justify-center text-white/70'
                                : isGiftMsg || isRoomInviteMsg
                                  ? 'text-[#7C8296] dark:text-white/55'
                                  : mine
                                    ? 'text-[#0F766E]/75 dark:text-[#99DFD4]/75'
                                    : 'text-[#5C6070] dark:text-[#8E95AC]'
                            }`}
                          >
                            {isPinnedMsg && <Pin className="w-2.5 h-2.5 text-[#2DD4BF]" />}
                            <span>{formatMessageTime(m.createdAt)}</span>
                            {Boolean(m.editedAt) && <span className="opacity-80">· معدّلة</span>}
                            {mine && (
                              <span
                                aria-label={isReadByPartner ? 'تمت القراءة' : 'تم الإرسال'}
                                className={`inline-flex items-center ${
                                  isReadByPartner
                                    ? 'text-[#0D9488] dark:text-[#2DD4BF]'
                                    : 'opacity-65'
                                }`}
                              >
                                {isReadByPartner ? (
                                  <CheckCheck className="w-3.5 h-3.5" />
                                ) : (
                                  <Check className="w-3.5 h-3.5" />
                                )}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Desktop Hover / Quick Action Buttons */}
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className={`flex items-center gap-0.5 shrink-0 transition-opacity ${
                            isBarOpen
                              ? 'opacity-100'
                              : 'opacity-0 group-hover:opacity-100'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setReactionBarMsgId((prev) => (prev === m.id ? null : m.id))
                            }
                            aria-label="خيارات وتفاعل"
                            title="تفاعل وخيارات"
                            className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                              isBarOpen
                                ? 'bg-[#0D9488]/15 text-[#0D9488] dark:bg-[#2DD4BF]/20 dark:text-[#2DD4BF]'
                                : 'text-[#6B7080] hover:text-[#15161D] hover:bg-black/[0.06] dark:text-[#8E95AC] dark:hover:text-white dark:hover:bg-white/[0.10]'
                            }`}
                          >
                            <SmilePlus className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStartReply(m)}
                            aria-label="اقتباس والرد"
                            title="رد"
                            className="w-7 h-7 rounded-full text-[#6B7080] hover:text-[#0D9488] hover:bg-black/[0.06] dark:text-[#8E95AC] dark:hover:text-[#2DD4BF] dark:hover:bg-white/[0.10] flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <CornerUpLeft className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Reactions Pills */}
                      {groupedReactions.length > 0 && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className={`mt-1 flex flex-wrap items-center gap-1 ${
                            mine ? 'justify-start' : 'justify-end'
                          }`}
                        >
                          {groupedReactions.map((r) => (
                            <button
                              key={r.emoji}
                              type="button"
                              onClick={() => void handleToggleReaction(m.id, r.emoji)}
                              className={`h-[24px] px-2 rounded-full border text-[12px] inline-flex items-center gap-1 transition-all active:scale-95 cursor-pointer ${
                                r.reactedByMe
                                  ? 'bg-[#0D9488]/14 border-[#0D9488]/50 text-[#0F766E] dark:bg-[#2DD4BF]/18 dark:border-[#2DD4BF]/60 dark:text-white shadow-[0_2px_8px_rgba(45,212,191,0.18)]'
                                  : 'bg-white border-black/[0.09] text-[#15161D] hover:border-black/20 dark:bg-black/45 dark:backdrop-blur-md dark:border-white/12 dark:text-[#E4E4EA] dark:hover:border-white/25'
                              }`}
                            >
                              <span className="leading-none">{r.emoji}</span>
                              {r.count > 1 && (
                                <span className="text-[10.5px] font-extrabold tabular-nums">
                                  {r.count}
                                </span>
                              )}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </React.Fragment>
                );
              })}

              {/* Live Typing Indicator Bubble */}
              {isPartnerTyping && (
                <div className="flex items-end justify-end mt-2.5">
                  <div className="px-3.5 py-2.5 rounded-[18px] rounded-bl-sm bg-white dark:bg-black/42 dark:backdrop-blur-md border border-black/[0.06] dark:border-white/[0.11] flex items-center gap-1.5">
                    <span className="text-[11px] font-semibold text-[#0D9488] dark:text-[#5EEAD4]">
                      يكتب
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#0D9488] dark:bg-[#2DD4BF] animate-bounce [animation-delay:-0.24s]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-[#0D9488] dark:bg-[#2DD4BF] animate-bounce [animation-delay:-0.12s]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-[#0D9488] dark:bg-[#2DD4BF] animate-bounce" />
                    </span>
                  </div>
                </div>
              )}
            </>
          )}
          <div ref={endRef} />
        </div>

        {(isScrolledUp || unseenNewCount > 0) && messages.length > 0 && (
          <button
            type="button"
            onClick={() => {
              endRef.current?.scrollIntoView({ behavior: 'smooth' });
              isNearBottomRef.current = true;
              setIsScrolledUp(false);
              setUnseenNewCount(0);
            }}
            aria-label="الانتقال إلى أحدث الرسائل"
            className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 min-h-[34px] px-3.5 rounded-full bg-white/95 dark:bg-black/58 backdrop-blur-xl border border-[#0D9488]/30 dark:border-[#2DD4BF]/38 text-[#0F766E] dark:text-[#2DD4BF] text-xs font-bold inline-flex items-center gap-1.5 shadow-[0_6px_20px_rgba(15,23,42,0.12)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.45)] active:scale-95 transition-transform cursor-pointer"
          >
            <ArrowDown className="w-3.5 h-3.5" />
            <span>
              {unseenNewCount > 0
                ? unseenNewCount === 1
                  ? 'رسالة جديدة'
                  : `${unseenNewCount} رسائل جديدة`
                : 'أحدث الرسائل'}
            </span>
          </button>
        )}
      </div>

      {/* Stickers & Emoji Drawer */}
      {emojiOpen && (
        <div className="relative z-10 shrink-0 mx-2.5 sm:mx-4 mb-2 bg-white/94 dark:bg-[#0B0E18]/74 dark:backdrop-blur-2xl border border-black/[0.07] dark:border-white/[0.13] rounded-[24px] p-2.5 space-y-2.5 shadow-[0_10px_28px_rgba(15,23,42,0.08)] dark:shadow-[0_14px_38px_rgba(0,0,0,0.52),inset_0_1px_0_rgba(255,255,255,0.11)]">
          <input
            ref={stickerInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={handleAddCustomSticker}
            className="hidden"
          />

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPickerTab('stickers')}
                className={`min-h-[34px] px-3 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  pickerTab === 'stickers'
                    ? 'bg-[#0D9488]/15 text-[#0F766E] border border-[#0D9488]/35 dark:bg-[#2DD4BF]/20 dark:text-[#2DD4BF] dark:border-[#2DD4BF]/40'
                    : 'bg-black/[0.04] text-[#5C6070] hover:text-[#15161D] dark:bg-white/[0.05] dark:text-[#9A9AA6] dark:hover:text-white border border-transparent'
                }`}
              >
                <Sticker className="w-3.5 h-3.5" />
                <span>ملصقاتي</span>
              </button>
              <button
                type="button"
                onClick={() => setPickerTab('emoji')}
                className={`min-h-[34px] px-3 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  pickerTab === 'emoji'
                    ? 'bg-[#0D9488]/15 text-[#0F766E] border border-[#0D9488]/35 dark:bg-[#2DD4BF]/20 dark:text-[#2DD4BF] dark:border-[#2DD4BF]/40'
                    : 'bg-black/[0.04] text-[#5C6070] hover:text-[#15161D] dark:bg-white/[0.05] dark:text-[#9A9AA6] dark:hover:text-white border border-transparent'
                }`}
              >
                <Smile className="w-3.5 h-3.5" />
                <span>إيموجي</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => setEmojiOpen(false)}
              aria-label="إغلاق لوحة الملصقات"
              className="min-w-[32px] min-h-[32px] rounded-full text-[#6B7080] hover:text-[#15161D] dark:text-[#8E95AC] dark:hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {pickerTab === 'stickers' ? (
            customStickers.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-black/15 dark:border-white/15 bg-black/[0.02] dark:bg-white/[0.03] px-4 py-5 flex flex-col items-center justify-center text-center gap-2.5">
                <p className="text-xs font-bold text-[#15161D] dark:text-[#DCE0EC]">
                  لا توجد ملصقات مضافة بعد
                </p>
                <p className="text-[11px] text-[#5C6070] dark:text-[#98A0B8] max-w-[240px]">
                  أضف صوراً أو GIF من جوالك لاستخدامها كملصقات خاصة بك في المحادثات.
                </p>
                <button
                  type="button"
                  disabled={addingSticker}
                  onClick={() => stickerInputRef.current?.click()}
                  className="min-h-[40px] px-4 rounded-xl lux-teal-gradient text-black text-xs font-black inline-flex items-center gap-1.5 active:scale-95 transition-transform disabled:opacity-50 cursor-pointer"
                >
                  {addingSticker ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                  <span>{addingSticker ? 'جاري الإضافة...' : 'إضافة ملصق من الجوال'}</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 max-h-[200px] overflow-y-auto pl-0.5">
                <button
                  type="button"
                  disabled={addingSticker}
                  onClick={() => stickerInputRef.current?.click()}
                  aria-label="إضافة ملصق من الجوال"
                  title="إضافة ملصق من الجوال"
                  className="aspect-square rounded-2xl border border-dashed border-[#0D9488]/45 dark:border-[#2DD4BF]/50 bg-[#0D9488]/[0.06] hover:bg-[#0D9488]/[0.12] dark:bg-[#2DD4BF]/[0.08] dark:hover:bg-[#2DD4BF]/[0.14] text-[#0D9488] dark:text-[#2DD4BF] flex flex-col items-center justify-center gap-1 active:scale-95 transition-all disabled:opacity-50 cursor-pointer"
                >
                  {addingSticker ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Plus className="w-5 h-5" />
                  )}
                  <span className="text-[10px] font-black">إضافة</span>
                </button>

                {customStickers.map((stk) => (
                  <div
                    key={stk.id}
                    className="relative group aspect-square rounded-2xl bg-black/[0.03] dark:bg-white/[0.05] border border-black/[0.07] dark:border-white/[0.1] p-1.5 flex items-center justify-center"
                  >
                    <button
                      type="button"
                      disabled={sending}
                      onClick={() => void handleSendCustomSticker(stk)}
                      aria-label="إرسال الملصق"
                      className="w-full h-full flex items-center justify-center active:scale-90 transition-transform disabled:opacity-50 cursor-pointer"
                    >
                      <img
                        src={stk.dataUrl}
                        alt="ملصق"
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-contain"
                      />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleRemoveCustomSticker(stk.id);
                      }}
                      aria-label="حذف الملصق"
                      title="حذف الملصق"
                      className="absolute -top-1.5 -left-1.5 w-5 h-5 rounded-full bg-white dark:bg-[#171926] border border-black/15 dark:border-white/20 text-[#5C6070] dark:text-[#9A9AA6] hover:text-[#DC2626] dark:hover:text-[#FB7185] flex items-center justify-center shadow-md cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )
          ) : (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {QUICK_EMOJIS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => {
                    setDmInput((prev) => `${prev}${em}`);
                    textareaRef.current?.focus();
                  }}
                  className="min-w-[40px] min-h-[40px] rounded-xl hover:bg-black/[0.06] dark:hover:bg-white/[0.1] text-xl flex items-center justify-center shrink-0 cursor-pointer"
                >
                  {em}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Quoted Reply / Edit Banner */}
      {(replyingTo || editingMsg) && (
        <div className="relative z-10 shrink-0 mx-2.5 sm:mx-4 mb-1.5 px-3.5 py-2 rounded-2xl bg-white/92 dark:bg-[#0B0E18]/66 dark:backdrop-blur-xl border border-[#0D9488]/25 dark:border-[#2DD4BF]/34 flex items-center justify-between gap-2.5 shadow-[0_6px_18px_rgba(15,23,42,0.05)] dark:shadow-[0_10px_28px_rgba(0,0,0,0.42),inset_0_1px_0_rgba(255,255,255,0.09)]">
          <div className="min-w-0 flex-1 border-r-2 border-[#0D9488] dark:border-[#2DD4BF] pr-2.5">
            <p className="text-[11px] font-extrabold text-[#0F766E] dark:text-[#2DD4BF] truncate">
              {editingMsg ? 'تعديل الرسالة' : `رد على ${replyingTo?.senderName}`}
            </p>
            <p className="text-xs text-[#4B5060] dark:text-[#C5CBE0] truncate mt-0.5">
              {editingMsg ? editingMsg.originalText : replyingTo?.text}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (editingMsg) {
                setEditingMsg(null);
                setDmInput('');
              } else {
                setReplyingTo(null);
              }
            }}
            aria-label={editingMsg ? 'إلغاء التعديل' : 'إلغاء الرد'}
            className="min-w-[34px] min-h-[34px] rounded-full hover:bg-black/[0.06] dark:hover:bg-white/[0.1] text-[#686D7E] dark:text-[#98A0B8] hover:text-[#181A22] dark:hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Floating Airy Smoked-Glass Bottom Composer Dock (Option 3 Touch) */}
      <footer className="relative z-20 shrink-0 mx-2.5 sm:mx-4 mb-[max(10px,env(safe-area-inset-bottom))] px-2.5 sm:px-3 py-2 rounded-[28px] bg-white/90 dark:bg-[#0B0E18]/64 backdrop-blur-2xl border border-black/[0.07] dark:border-white/[0.14] shadow-[0_10px_32px_rgba(15,23,42,0.08)] dark:shadow-[0_16px_44px_rgba(0,0,0,0.56),inset_0_1px_0_rgba(255,255,255,0.13)]">
        <input
          ref={imageInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          onChange={handlePickImage}
          className="hidden"
        />

        {isRecording ? (
          <VoiceRecorderBar
            elapsedMs={recElapsedMs}
            levels={recLevels}
            sending={sending}
            onCancel={() => void stopRecording(true)}
            onSend={() => void handleSendVoiceNote()}
          />
        ) : (
          <form onSubmit={handleSend} className="flex items-end gap-1 sm:gap-1.5">
            <button
              type="button"
              onClick={() => setEmojiOpen((v) => !v)}
              aria-label="ملصقات وإيموجي"
              className={`min-w-[38px] min-h-[42px] rounded-full flex items-center justify-center transition-colors shrink-0 lux-press cursor-pointer ${
                emojiOpen
                  ? 'bg-[#0D9488]/12 text-[#0D9488] dark:bg-[#2DD4BF]/18 dark:text-[#2DD4BF]'
                  : 'text-[#686D7E] hover:text-[#181A22] hover:bg-black/[0.05] dark:text-[#A4A8BC] dark:hover:text-white dark:hover:bg-white/[0.08]'
              }`}
            >
              <Smile className="w-[19px] h-[19px]" />
            </button>

            <button
              type="button"
              disabled={uploadingImage || sending}
              onClick={() => imageInputRef.current?.click()}
              aria-label="إرسال صورة أو GIF"
              title="صورة أو GIF"
              className="min-w-[38px] min-h-[42px] rounded-full flex items-center justify-center text-[#686D7E] hover:text-[#0D9488] hover:bg-black/[0.05] dark:text-[#A4A8BC] dark:hover:text-[#2DD4BF] dark:hover:bg-white/[0.08] disabled:opacity-50 transition-colors shrink-0 lux-press cursor-pointer"
            >
              {uploadingImage ? (
                <Loader2 className="w-[19px] h-[19px] animate-spin text-[#0D9488] dark:text-[#2DD4BF]" />
              ) : (
                <ImageIcon className="w-[19px] h-[19px]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setRoomInviteOpen(true)}
              aria-label="إرسال دعوة لغرفة صوتية"
              title="دعوة لغرفة"
              className="min-w-[38px] min-h-[42px] rounded-full flex items-center justify-center text-[#686D7E] hover:text-[#0D9488] hover:bg-black/[0.05] dark:text-[#A4A8BC] dark:hover:text-[#2DD4BF] dark:hover:bg-white/[0.08] transition-colors shrink-0 lux-press cursor-pointer"
            >
              <Radio className="w-[18px] h-[18px]" />
            </button>

            <textarea
              ref={textareaRef}
              rows={1}
              maxLength={1000}
              enterKeyHint="send"
              value={dmInput}
              onChange={(e) => {
                setDmInput(e.target.value);
                if (!editingMsg) pingTyping(e.target.value);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void handleSend();
                } else if (e.key === 'Escape') {
                  if (editingMsg) {
                    setEditingMsg(null);
                    setDmInput('');
                  } else if (replyingTo) {
                    setReplyingTo(null);
                  }
                }
              }}
              placeholder={
                uploadingImage
                  ? 'جاري تجهيز الصورة...'
                  : editingMsg
                    ? 'عدّل رسالتك...'
                    : replyingTo
                      ? `ردك على ${replyingTo.senderName}...`
                      : 'اكتب رسالة...'
              }
              className="flex-1 min-w-0 min-h-[42px] max-h-[112px] py-2.5 leading-[1.45] resize-none bg-black/[0.04] dark:bg-white/[0.06] border border-black/[0.06] dark:border-white/[0.12] focus:border-[#0D9488]/50 dark:focus:border-[#2DD4BF]/50 rounded-[22px] px-4 text-[15px] sm:text-[13.5px] text-[#181A22] dark:text-[#F0F2F7] placeholder:text-[#828798] dark:placeholder:text-[#8C93AC] outline-none transition-colors"
            />

            {dmInput.trim() || editingMsg ? (
              <button
                type="submit"
                disabled={sending || uploadingImage || !dmInput.trim()}
                aria-label={editingMsg ? 'حفظ التعديل' : 'إرسال الرسالة'}
                className="min-w-[42px] min-h-[42px] rounded-full bg-[#0D9488] dark:bg-[#2DD4BF] text-white dark:text-[#05201D] shadow-[0_4px_14px_rgba(45,212,191,0.28)] flex items-center justify-center shrink-0 disabled:opacity-30 active:scale-95 transition-all cursor-pointer"
              >
                {editingMsg ? (
                  <Check className="w-[18px] h-[18px]" />
                ) : (
                  <Send className="w-[17px] h-[17px]" />
                )}
              </button>
            ) : (
              <button
                type="button"
                disabled={sending || uploadingImage}
                onClick={() => void startRecording()}
                aria-label="تسجيل رسالة صوتية"
                title="رسالة صوتية"
                className="min-w-[42px] min-h-[42px] rounded-full bg-[#0D9488]/12 hover:bg-[#0D9488]/20 dark:bg-[#2DD4BF]/18 dark:hover:bg-[#2DD4BF]/28 border border-[#0D9488]/25 dark:border-[#2DD4BF]/38 text-[#0D9488] dark:text-[#2DD4BF] flex items-center justify-center shrink-0 active:scale-95 transition-all cursor-pointer"
              >
                <Mic className="w-[19px] h-[19px]" />
              </button>
            )}
          </form>
        )}
      </footer>

      {/* Chat Options Sheet */}
      <BottomSheetModal
        open={optionsOpen}
        onClose={() => setOptionsOpen(false)}
        title={resolvedName}
        subtitle="إجراءات المحادثة الخاصة"
        footer={
          <SecondaryButton variant="neutral" className="w-full" onClick={() => setOptionsOpen(false)}>
            إغلاق
          </SecondaryButton>
        }
      >
        <div className="space-y-2.5">
          <ActionSheetOption
            icon={<UserCheck className="w-4 h-4 text-[#2DD4BF]" />}
            label="عرض الملف الشخصي"
            hint="زيارة الحساب، الأصدقاء، ومستوى VIP"
            onClick={() => {
              setOptionsOpen(false);
              if (partnerId) onOpenUserProfile(partnerId);
            }}
          />
          <ActionSheetOption
            icon={<Images className="w-4 h-4 text-[#38BDF8]" />}
            label="الوسائط والهدايا"
            hint={
              mediaCount > 0
                ? `${mediaCount} عنصر من الصور والصوتيات والهدايا`
                : 'تصفح الصور والصوتيات والهدايا المتبادلة'
            }
            onClick={() => {
              setOptionsOpen(false);
              setGalleryOpen(true);
            }}
          />
          <ActionSheetOption
            icon={<Radio className="w-4 h-4 text-[#2DD4BF]" />}
            label="دعوة لغرفة صوتية"
            hint={activeRoom ? `غرفتك الحالية: ${activeRoom.title}` : 'إرسال دعوة لأحد الغرف النشطة'}
            onClick={() => {
              setOptionsOpen(false);
              setRoomInviteOpen(true);
            }}
          />
          <ActionSheetOption
            variant="gold"
            icon={<Gift className="w-4 h-4" />}
            label="إرسال هدية فاخرة"
            hint="تظهر كبطاقة فاخرة متحركة داخل المحادثة"
            onClick={() => {
              setOptionsOpen(false);
              setGiftSheetOpen(true);
            }}
          />
          <ActionSheetOption
            icon={<Flag className="w-4 h-4 text-[#F5B82E]" />}
            label="إبلاغ عن إساءة"
            onClick={() => {
              setOptionsOpen(false);
              setReportOpen(true);
            }}
          />
          <ActionSheetOption
            variant="danger"
            icon={<ShieldBan className="w-4 h-4" />}
            label="حظر المستخدم"
            hint="إخفاء محادثاته ومنع تواصله معك"
            onClick={() => {
              setOptionsOpen(false);
              setBlockConfirmOpen(true);
            }}
          />
        </div>
      </BottomSheetModal>

      {/* Media & Gifts Archive Gallery */}
      <ChatMediaGallerySheet
        open={galleryOpen}
        onClose={() => setGalleryOpen(false)}
        messages={messages}
        myUid={profile.id}
        onPreviewImage={(url) => setPreviewImageUrl(url)}
        onOpenRoomById={onOpenRoomById}
      />

      {/* Room Invite Picker Sheet */}
      <RoomInvitePickerSheet
        open={roomInviteOpen}
        onClose={() => setRoomInviteOpen(false)}
        activeRoom={activeRoom}
        onSendInvite={handleSendRoomInvite}
      />

      {/* In-Chat Gift Sheet */}
      <BottomSheetModal
        open={giftSheetOpen}
        onClose={() => setGiftSheetOpen(false)}
        title={`إرسال هدية إلى ${resolvedName}`}
        subtitle={`رصيدك الحالي: ${formatNum(wallet?.balance || 0)} عملة`}
        footer={
          <SecondaryButton variant="neutral" className="w-full" onClick={() => setGiftSheetOpen(false)}>
            إغلاق
          </SecondaryButton>
        }
      >
        <div className="grid grid-cols-3 gap-2.5">
          {GIFT_CATALOG.map((g) => (
            <button
              key={g.id}
              type="button"
              disabled={sendingGift}
              onClick={() => void handleSendGiftInDm(g)}
              className="bg-white dark:bg-black/38 border border-black/[0.07] dark:border-white/[0.10] hover:border-[#B47709]/50 dark:hover:border-[#F5B82E]/60 rounded-2xl p-3 flex flex-col items-center gap-1.5 active:scale-[0.96] transition-all cursor-pointer disabled:opacity-50"
            >
              <span className="text-3xl">{g.emoji}</span>
              <span className="font-bold text-xs text-[#181A22] dark:text-[#ECEEF5] truncate max-w-full">
                {g.name}
              </span>
              <span className="text-[11px] font-extrabold text-[#B47709] dark:text-[#F5B82E] tabular-nums">
                {formatNum(g.coins)}
              </span>
            </button>
          ))}
        </div>
      </BottomSheetModal>

      {/* Block Confirmation */}
      <ConfirmDialogModal
        open={blockConfirmOpen}
        onClose={() => setBlockConfirmOpen(false)}
        title={`حظر ${resolvedName}؟`}
        message="سيتم إخفاء هذه المحادثة من قائمتك ولن تتلقى رسائل منه بعد الحظر."
        confirmLabel="تأكيد الحظر"
        cancelLabel="إلغاء"
        tone="danger"
        onConfirm={handleBlockPartner}
      />

      {/* Report User Modal */}
      <BottomSheetModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        title={`الإبلاغ عن ${resolvedName}`}
        subtitle="اختر السبب لإرساله لفريق المراجعة"
      >
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: 'harassment', label: 'تحرش أو إساءة' },
                { id: 'spam', label: 'إزعاج أو احتيال' },
                { id: 'hate', label: 'خطاب كراهية' },
                { id: 'other', label: 'سبب آخر' },
              ] as const
            ).map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setReportReason(r.id)}
                className={`min-h-[42px] rounded-xl text-xs font-extrabold border transition-colors cursor-pointer ${
                  reportReason === r.id
                    ? 'bg-[#E5484D]/14 border-[#E5484D]/70 text-[#DC2626] dark:text-[#FF8C90]'
                    : 'bg-white dark:bg-black/38 border-black/[0.08] dark:border-white/[0.1] text-[#181A22] dark:text-[#ECEEF5]'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
          <textarea
            rows={3}
            maxLength={400}
            value={reportDetails}
            onChange={(e) => setReportDetails(e.target.value)}
            placeholder="تفاصيل إضافية (اختياري)..."
            className="w-full bg-black/[0.03] dark:bg-black/38 border border-black/[0.08] dark:border-white/[0.1] rounded-2xl p-3 text-sm text-[#181A22] dark:text-[#ECEEF5] placeholder:text-[#7A7F90] dark:placeholder:text-[#8E95AC] outline-none resize-none"
          />
          <SecondaryButton
            variant="danger"
            className="w-full"
            onClick={async () => {
              await submitReport({
                reporterId: profile.id,
                targetUserId: partnerId,
                reason: reportReason,
                details: reportDetails,
              });
              setReportDetails('');
              setReportOpen(false);
              showToast('تم إرسال البلاغ للمراجعة بنجاح.', 'success');
            }}
          >
            إرسال البلاغ
          </SecondaryButton>
        </div>
      </BottomSheetModal>

      {/* Fullscreen Image Lightbox */}
      {previewImageUrl && (
        <div
          onClick={() => setPreviewImageUrl(null)}
          className="fixed inset-0 z-[120] bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
        >
          <button
            type="button"
            onClick={() => setPreviewImageUrl(null)}
            aria-label="إغلاق معاينة الصورة"
            className="absolute top-4 left-4 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={previewImageUrl}
            alt="معاينة الصورة"
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[85vh] rounded-2xl object-contain shadow-2xl"
          />
        </div>
      )}
    </div>
  );
};
