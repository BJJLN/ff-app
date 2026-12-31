import React, { useEffect, useMemo, useRef, useState } from 'react';
import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  Image as ImageIcon,
  Loader2,
  MessageCircle,
  Pause,
  Play,
  Plus,
  Send,
  Star,
  Trash2,
  Type,
  X,
} from 'lucide-react';
import { auth, db } from '../../firebase';
import { processChatImageFile } from '../../services/avatarImageService';
import { toggleStoryHighlight } from '../../services/firestoreService';
import {
  STORY_BG_STYLES,
  StoryBgStyle,
  StoryItem,
  StoryViewerEntry,
  UserProfile,
  formatTimeAgo,
  isAppAdmin,
} from '../../types/app';
import {
  BottomSheetModal,
  GoldAvatar,
  GoldButton,
  SecondaryButton,
  VipBadge,
  VipUsername,
  useToast,
} from '../ui/LuxUI';

const STORY_DURATION_MS = 6000;
const QUICK_STORY_REACTIONS = ['❤️', '🔥', '😂', '👏', '👑'];

export const StoryComposeModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onPublish: (payload: { text: string; imageUrl: string; bgStyle: StoryBgStyle }) => Promise<void>;
}> = ({ open, onClose, onPublish }) => {
  const [mode, setMode] = useState<'text' | 'image'>('text');
  const [text, setText] = useState('');
  const [bgStyle, setBgStyle] = useState<StoryBgStyle>('teal');
  const [imageUrl, setImageUrl] = useState('');
  const [processingImg, setProcessingImg] = useState(false);
  const [posting, setPosting] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const { showToast } = useToast();

  useEffect(() => {
    if (!open) {
      setMode('text');
      setText('');
      setImageUrl('');
      setBgStyle('teal');
    }
  }, [open]);

  const activeBg = useMemo(
    () => STORY_BG_STYLES.find((s) => s.id === bgStyle) || STORY_BG_STYLES[0],
    [bgStyle]
  );

  const handlePickImage = async (file: File | undefined) => {
    if (!file) return;
    setProcessingImg(true);
    try {
      const processed = await processChatImageFile(file);
      setImageUrl(processed.dataUrl);
      setMode('image');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'تعذر تجهيز الصورة.', 'error');
    } finally {
      setProcessingImg(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanText = text.trim();
    const cleanImg = mode === 'image' ? imageUrl : '';
    if (!cleanText && !cleanImg) {
      showToast('اكتب رسالة قصيرة أو اختر صورة/GIF من جوالك.', 'error');
      return;
    }
    setPosting(true);
    try {
      await onPublish({ text: cleanText, imageUrl: cleanImg, bgStyle });
      onClose();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'تعذر نشر القصة.', 'error');
    } finally {
      setPosting(false);
    }
  };

  return (
    <BottomSheetModal
      open={open}
      onClose={onClose}
      title="إضافة قصة (24 ساعة)"
      subtitle="شارك صورة أو GIF أو نصاً مميزاً، ويمكنك تثبيتها في المميزة لاحقاً"
      maxWidthClass="md:max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            void handlePickImage(f);
          }}
        />

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 gap-1.5 bg-black/[0.04] dark:bg-black/45 border border-black/[0.08] dark:border-white/[0.1] p-1 rounded-2xl backdrop-blur-md">
          <button
            type="button"
            onClick={() => setMode('text')}
            className={`min-h-[40px] rounded-xl text-xs font-black inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              mode === 'text'
                ? 'bg-[#0D9488] dark:bg-[#2DD4BF] text-white dark:text-[#041D1A] shadow-sm'
                : 'text-[#6E7282] dark:text-[#9AA0B4] hover:text-[#15161D] dark:hover:text-white'
            }`}
          >
            <Type className="w-4 h-4" />
            <span>قصة نصية</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (!imageUrl) fileRef.current?.click();
              else setMode('image');
            }}
            className={`min-h-[40px] rounded-xl text-xs font-black inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              mode === 'image'
                ? 'bg-gradient-to-l from-[#D99B16] to-[#F5B82E] text-black shadow-sm'
                : 'text-[#6E7282] dark:text-[#9AA0B4] hover:text-[#15161D] dark:hover:text-white'
            }`}
          >
            <ImageIcon className="w-4 h-4" />
            <span>صورة أو GIF</span>
          </button>
        </div>

        {/* Live Story Preview Canvas */}
        <div
          className={`relative aspect-[4/5] max-h-[300px] w-full mx-auto rounded-[26px] overflow-hidden border border-white/15 shadow-[0_18px_40px_rgba(0,0,0,0.45)] flex items-center justify-center p-5 ${activeBg.className}`}
        >
          {mode === 'image' && imageUrl ? (
            <>
              <img
                src={imageUrl}
                alt="معاينة القصة"
                className="absolute inset-0 w-full h-full object-cover"
              />
              {text.trim() && (
                <div className="absolute inset-x-3 bottom-3 rounded-2xl bg-black/62 backdrop-blur-md border border-white/15 px-3.5 py-2.5 text-center">
                  <p className="text-xs font-extrabold text-white leading-relaxed whitespace-pre-wrap">
                    {text}
                  </p>
                </div>
              )}
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="absolute top-3 left-3 min-h-[34px] px-3 rounded-full bg-black/68 backdrop-blur-md border border-white/20 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>تغيير</span>
              </button>
            </>
          ) : mode === 'image' ? (
            <button
              type="button"
              disabled={processingImg}
              onClick={() => fileRef.current?.click()}
              className="flex flex-col items-center gap-2.5 text-center text-[#D4D4DC] cursor-pointer"
            >
              <span className="w-14 h-14 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center">
                {processingImg ? (
                  <Loader2 className="w-6 h-6 animate-spin text-[#F5B82E]" />
                ) : (
                  <Plus className="w-6 h-6 text-[#F5B82E]" />
                )}
              </span>
              <span className="text-sm font-extrabold">
                {processingImg ? 'جاري تجهيز الصورة...' : 'اضغط لاختيار صورة أو GIF'}
              </span>
              <span className="text-[11px] text-[#9A9AA6]">JPG / PNG / WEBP / GIF</span>
            </button>
          ) : (
            <p
              className={`text-center text-lg sm:text-xl font-black leading-relaxed whitespace-pre-wrap break-words ${activeBg.textClass}`}
            >
              {text.trim() || 'اكتب لحظتك السريعة هنا...'}
            </p>
          )}
        </div>

        {/* Color Theme Picker (for text mode) */}
        {mode === 'text' && (
          <div className="flex items-center justify-center gap-2.5">
            {STORY_BG_STYLES.map((s) => (
              <button
                key={s.id}
                type="button"
                aria-label={s.label}
                onClick={() => setBgStyle(s.id)}
                className={`w-8 h-8 rounded-full border-2 transition-transform cursor-pointer ${
                  bgStyle === s.id
                    ? 'scale-110 border-[#0D9488] dark:border-white shadow-[0_0_12px_rgba(255,255,255,0.45)]'
                    : 'border-black/15 dark:border-white/15 hover:scale-105'
                }`}
                style={{ backgroundColor: s.swatchHex }}
              />
            ))}
          </div>
        )}

        <textarea
          rows={2}
          maxLength={240}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={
            mode === 'image' ? 'إضافة تعليق اختياري على الصورة...' : 'اكتب نص القصة (حتى 240 حرفاً)...'
          }
          className="w-full bg-black/[0.03] dark:bg-black/45 border border-black/[0.09] dark:border-white/[0.12] focus:border-[#0D9488] dark:focus:border-[#2DD4BF] rounded-2xl p-3 text-sm text-[#15161D] dark:text-white outline-none resize-none"
        />

        <div className="grid grid-cols-2 gap-2.5">
          <SecondaryButton variant="neutral" size="lg" onClick={onClose}>
            إلغاء
          </SecondaryButton>
          <GoldButton
            type="submit"
            size="lg"
            disabled={posting || processingImg || (!text.trim() && !(mode === 'image' && imageUrl))}
          >
            <Send className="w-4 h-4" />
            <span>{posting ? 'جاري النشر...' : 'نشر القصة'}</span>
          </GoldButton>
        </div>
      </form>
    </BottomSheetModal>
  );
};

export interface StoryAuthorGroup {
  authorId: string;
  authorName: string;
  authorAvatar: string;
  authorVipLevel: number;
  authorFrameId: string;
  hasHighlight?: boolean;
  stories: StoryItem[];
}

export const StoryViewerModal: React.FC<{
  open: boolean;
  groups: StoryAuthorGroup[];
  initialAuthorId: string | null;
  currentProfile: UserProfile;
  onClose: () => void;
  onSeen: (storyId: string) => void;
  onDelete: (storyId: string) => Promise<void>;
  onHighlightToggled?: (storyId: string, isHighlight: boolean) => void;
  onReplyToAuthor: (authorId: string, authorName: string, quickText?: string) => void;
  onOpenProfile: (authorId: string) => void;
}> = ({
  open,
  groups,
  initialAuthorId,
  currentProfile,
  onClose,
  onSeen,
  onDelete,
  onHighlightToggled,
  onReplyToAuthor,
  onOpenProfile,
}) => {
  const [groupIdx, setGroupIdx] = useState(0);
  const [storyIdx, setStoryIdx] = useState(0);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [togglingHighlight, setTogglingHighlight] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [reactionFlash, setReactionFlash] = useState<string | null>(null);
  const [viewersOpen, setViewersOpen] = useState(false);
  const [viewersLoading, setViewersLoading] = useState(false);
  const [viewers, setViewers] = useState<StoryViewerEntry[]>([]);
  const { showToast } = useToast();

  useEffect(() => {
    if (!open || !initialAuthorId) return;
    const found = groups.findIndex((g) => g.authorId === initialAuthorId);
    setGroupIdx(found >= 0 ? found : 0);
    setStoryIdx(0);
    setProgress(0);
    setPaused(false);
    setReplyText('');
    setViewersOpen(false);
    setViewers([]);
  }, [open, initialAuthorId, groups.length]);

  const activeGroup = groups[groupIdx] || null;
  const activeStory = activeGroup?.stories[storyIdx] || null;

  useEffect(() => {
    if (!open || !activeStory) return;
    onSeen(activeStory.id);
    setViewersOpen(false);
    setViewers([]);
  }, [open, activeStory?.id]);

  const goNext = () => {
    if (!activeGroup) {
      onClose();
      return;
    }
    if (storyIdx + 1 < activeGroup.stories.length) {
      setStoryIdx((i) => i + 1);
      setProgress(0);
    } else if (groupIdx + 1 < groups.length) {
      setGroupIdx((g) => g + 1);
      setStoryIdx(0);
      setProgress(0);
    } else {
      onClose();
    }
  };

  const goPrev = () => {
    if (storyIdx > 0) {
      setStoryIdx((i) => i - 1);
      setProgress(0);
    } else if (groupIdx > 0) {
      const prevGroup = groups[groupIdx - 1];
      setGroupIdx((g) => g - 1);
      setStoryIdx(Math.max(0, prevGroup.stories.length - 1));
      setProgress(0);
    } else {
      setProgress(0);
    }
  };

  useEffect(() => {
    if (!open || !activeStory || paused || deleting || viewersOpen || replyText.length > 0) return;
    const stepMs = 80;
    const inc = (stepMs / STORY_DURATION_MS) * 100;
    const timer = window.setInterval(() => {
      setProgress((prev) => {
        if (prev + inc >= 100) {
          goNext();
          return 0;
        }
        return prev + inc;
      });
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [open, activeStory?.id, paused, deleting, viewersOpen, replyText.length, groupIdx, storyIdx, groups.length]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (viewersOpen && e.key === 'Escape') {
        setViewersOpen(false);
        return;
      }
      if (e.key === 'Escape') onClose();
      if (document.activeElement?.tagName === 'INPUT') return;
      if (e.key === 'ArrowLeft') goNext();
      if (e.key === 'ArrowRight') goPrev();
      if (e.key === ' ') setPaused((p) => !p);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, viewersOpen, groupIdx, storyIdx, groups.length]);

  if (!open || !activeGroup || !activeStory) return null;

  const bgSpec = STORY_BG_STYLES.find((s) => s.id === activeStory.bgStyle) || STORY_BG_STYLES[0];
  const isAdmin = isAppAdmin(currentProfile, auth.currentUser?.email);
  const canDelete = activeStory.authorId === currentProfile.id || isAdmin;
  const isOwn = activeStory.authorId === currentProfile.id;
  const canViewList = isOwn || isAdmin;

  const handleDeleteCurrent = async () => {
    setDeleting(true);
    try {
      await onDelete(activeStory.id);
      if (activeGroup.stories.length <= 1 && groups.length <= 1) {
        onClose();
      } else {
        setStoryIdx(0);
        setProgress(0);
      }
    } finally {
      setDeleting(false);
    }
  };

  const handleToggleHighlight = async () => {
    if (!isOwn || togglingHighlight) return;
    const next = !activeStory.isHighlight;
    setTogglingHighlight(true);
    try {
      await toggleStoryHighlight(activeStory.id, next, next ? 'قصة مميزة' : '');
      onHighlightToggled?.(activeStory.id, next);
      showToast(
        next ? 'تم تثبيت القصة في المميزة لتبقى ظاهرة بعد 24 ساعة.' : 'تمت إزالة القصة من المميزة.',
        'success'
      );
    } catch {
      showToast('تعذر تحديث حالة القصة المميزة.', 'error');
    } finally {
      setTogglingHighlight(false);
    }
  };

  const handleOpenViewers = async () => {
    if (!canViewList) return;
    setPaused(true);
    setViewersOpen(true);
    setViewersLoading(true);
    try {
      const snap = await getDocs(
        query(collection(db, 'stories', activeStory.id, 'views'), orderBy('createdAt', 'desc'), limit(50))
      );
      setViewers(
        snap.docs.map((d) => {
          const data = d.data() as Record<string, unknown>;
          return {
            userId: (data.userId as string) || d.id,
            viewerName: (data.viewerName as string) || 'عضو',
            viewerAvatar: (data.viewerAvatar as string) || '',
            viewerVipLevel: typeof data.viewerVipLevel === 'number' ? data.viewerVipLevel : 0,
            createdAt: data.createdAt,
          };
        })
      );
    } catch {
      setViewers([]);
    } finally {
      setViewersLoading(false);
    }
  };

  const handleSendQuickReply = (textToSend: string) => {
    const clean = textToSend.trim();
    if (!clean) return;
    onClose();
    onReplyToAuthor(activeStory.authorId, activeStory.authorName, clean);
  };

  const handleReactionTap = (emoji: string) => {
    setReactionFlash(emoji);
    window.setTimeout(() => setReactionFlash(null), 650);
    window.setTimeout(() => {
      handleSendQuickReply(`تفاعل على قصتك: ${emoji}`);
    }, 320);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="عرض القصة"
      className="dark fixed inset-0 z-[70] obsidian-backdrop flex items-center justify-center p-0 sm:p-4"
    >
      <div
        className={`relative w-full h-dvh sm:h-[86dvh] sm:max-w-[430px] sm:rounded-[30px] overflow-hidden border-0 sm:border sm:border-white/[0.18] shadow-[0_28px_90px_rgba(0,0,0,0.92),0_0_32px_rgba(45,212,191,0.12)] flex flex-col ${bgSpec.className}`}
      >
        {/* Background Photo or GIF */}
        {activeStory.imageUrl && (
          <img
            src={activeStory.imageUrl}
            alt={activeStory.text || activeStory.authorName}
            className="absolute inset-0 w-full h-full object-cover"
          />
        )}

        {/* Top / Bottom gradient scrims for crisp readability */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-black/80 via-black/35 to-transparent z-10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-black/88 via-black/48 to-transparent z-10"
        />

        {/* Reaction Burst Overlay */}
        {reactionFlash && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center"
          >
            <span className="text-7xl animate-ping drop-shadow-[0_10px_28px_rgba(0,0,0,0.6)]">
              {reactionFlash}
            </span>
          </div>
        )}

        {/* Progress Bars + Header */}
        <header className="relative z-20 pt-[max(0.85rem,env(safe-area-inset-top))] px-3.5 space-y-2.5">
          <div className="flex items-center gap-1.5">
            {activeGroup.stories.map((st, idx) => (
              <div key={st.id} className="flex-1 h-1 rounded-full bg-white/25 overflow-hidden">
                <div
                  className="h-full bg-white rounded-full transition-[width] duration-75 ease-linear"
                  style={{
                    width:
                      idx < storyIdx
                        ? '100%'
                        : idx === storyIdx
                          ? `${Math.min(100, progress)}%`
                          : '0%',
                  }}
                />
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenProfile(activeStory.authorId);
              }}
              className="flex items-center gap-2.5 text-right min-w-0 cursor-pointer"
            >
              <GoldAvatar
                url={activeStory.authorAvatar}
                name={activeStory.authorName}
                size="xs"
                frameId={activeStory.authorFrameId}
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <VipUsername
                    name={activeStory.authorName}
                    vipLevel={activeStory.authorVipLevel}
                    className="font-extrabold text-xs"
                  />
                  <VipBadge level={activeStory.authorVipLevel} size="xs" />
                </div>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <p className="text-[10px] text-white/75">{formatTimeAgo(activeStory.createdAt)}</p>
                  {activeStory.isHighlight && (
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#F5B82E]/25 border border-[#F5B82E]/45 text-[9.5px] font-black text-[#FDE68A]">
                      <Star className="w-2.5 h-2.5 fill-current" />
                      مميزة
                    </span>
                  )}
                </div>
              </div>
            </button>

            <div className="flex items-center gap-1.5 shrink-0">
              {isOwn && (
                <button
                  type="button"
                  disabled={togglingHighlight}
                  onClick={() => void handleToggleHighlight()}
                  aria-label={activeStory.isHighlight ? 'إزالة من المميزة' : 'تثبيت كمميزة'}
                  className={`w-9 h-9 rounded-full backdrop-blur-md flex items-center justify-center cursor-pointer transition-colors disabled:opacity-50 ${
                    activeStory.isHighlight
                      ? 'bg-[#F5B82E]/30 border border-[#F5B82E]/60 text-[#FDE68A]'
                      : 'bg-black/45 text-white/90 hover:bg-black/65'
                  }`}
                >
                  <Star className={`w-4 h-4 ${activeStory.isHighlight ? 'fill-current' : ''}`} />
                </button>
              )}
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-label={paused ? 'متابعة' : 'إيقاف مؤقت'}
                className="w-9 h-9 rounded-full bg-black/45 backdrop-blur-md text-white flex items-center justify-center cursor-pointer"
              >
                {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
              </button>
              {canDelete && (
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => void handleDeleteCurrent()}
                  aria-label="حذف القصة"
                  className="w-9 h-9 rounded-full bg-black/45 backdrop-blur-md text-[#FF8C90] hover:bg-[#EF4444]/30 flex items-center justify-center cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="إغلاق"
                className="w-9 h-9 rounded-full bg-black/45 backdrop-blur-md text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>

        {/* Center Content + Tap Zones */}
        <div className="relative z-10 flex-1 flex items-center justify-center px-6">
          {!activeStory.imageUrl && activeStory.text && (
            <p
              className={`text-center text-2xl font-black leading-relaxed whitespace-pre-wrap break-words drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)] ${bgSpec.textClass}`}
            >
              {activeStory.text}
            </p>
          )}

          {activeStory.imageUrl && activeStory.text && (
            <div className="self-end mb-4 w-full rounded-2xl bg-black/62 backdrop-blur-md border border-white/15 px-4 py-3 text-center">
              <p className="text-sm font-extrabold text-white leading-relaxed whitespace-pre-wrap">
                {activeStory.text}
              </p>
            </div>
          )}

          {/* RTL-aware Prev / Next Tap Targets */}
          <button
            type="button"
            aria-label="القصة السابقة"
            onClick={goPrev}
            className="hidden sm:flex absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/38 hover:bg-black/65 text-white items-center justify-center cursor-pointer z-20"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
          <button
            type="button"
            aria-label="القصة التالية"
            onClick={goNext}
            className="hidden sm:flex absolute left-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/38 hover:bg-black/65 text-white items-center justify-center cursor-pointer z-20"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          {/* Invisible tap zones for mobile */}
          <button
            type="button"
            aria-label="السابقة"
            onClick={goPrev}
            className="sm:hidden absolute inset-y-0 right-0 w-1/3 z-10 cursor-pointer"
          />
          <button
            type="button"
            aria-label="التالية"
            onClick={goNext}
            className="sm:hidden absolute inset-y-0 left-0 w-2/3 z-10 cursor-pointer"
          />
        </div>

        {/* Footer: Viewers / Quick Reactions + Direct DM Reply */}
        <footer className="relative z-20 px-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2 space-y-2.5">
          {!isOwn && (
            <div className="flex items-center justify-center gap-2">
              {QUICK_STORY_REACTIONS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => handleReactionTap(emoji)}
                  aria-label={`تفاعل ${emoji}`}
                  className="w-10 h-10 rounded-full bg-black/45 hover:bg-black/70 backdrop-blur-md border border-white/15 flex items-center justify-center text-lg transition-transform hover:scale-115 active:scale-90 cursor-pointer"
                >
                  {emoji}
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center gap-2">
            {canViewList ? (
              <button
                type="button"
                onClick={() => void handleOpenViewers()}
                className="min-h-[42px] px-3.5 rounded-full bg-black/55 hover:bg-black/75 backdrop-blur-md border border-white/15 text-xs font-extrabold text-white/95 inline-flex items-center gap-1.5 tabular-nums cursor-pointer"
              >
                <Eye className="w-4 h-4 text-[#2DD4BF]" />
                <span>{activeStory.viewsCount || 0} مشاهدة</span>
              </button>
            ) : (
              <div className="min-h-[42px] px-3 rounded-full bg-black/45 backdrop-blur-md border border-white/10 text-[11px] font-bold text-white/85 inline-flex items-center gap-1.5 tabular-nums shrink-0">
                <Eye className="w-3.5 h-3.5 text-[#2DD4BF]" />
                <span>{activeStory.viewsCount || 0}</span>
              </div>
            )}

            {!isOwn && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (replyText.trim()) handleSendQuickReply(replyText);
                  else {
                    onClose();
                    onReplyToAuthor(activeStory.authorId, activeStory.authorName);
                  }
                }}
                className="flex-1 flex items-center gap-1.5 bg-black/50 backdrop-blur-md border border-white/18 rounded-full pr-3.5 pl-1.5 min-h-[42px]"
              >
                <input
                  type="text"
                  maxLength={200}
                  value={replyText}
                  onFocus={() => setPaused(true)}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder={`رد سريع على ${activeStory.authorName}...`}
                  className="flex-1 min-w-0 bg-transparent text-xs text-white placeholder:text-white/60 outline-none"
                />
                <button
                  type="submit"
                  aria-label="إرسال رد في الخاص"
                  className="w-8 h-8 rounded-full bg-[#2DD4BF] text-[#05201D] flex items-center justify-center shrink-0 active:scale-95 transition-transform cursor-pointer"
                >
                  {replyText.trim() ? (
                    <Send className="w-3.5 h-3.5" />
                  ) : (
                    <MessageCircle className="w-3.5 h-3.5" />
                  )}
                </button>
              </form>
            )}
          </div>
        </footer>

        {/* Story Viewers List Sheet (Owner / Admin) */}
        {viewersOpen && (
          <div
            onClick={() => setViewersOpen(false)}
            className="absolute inset-0 z-40 bg-black/55 backdrop-blur-sm flex items-end"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-h-[62%] rounded-t-[28px] bg-[#101119]/95 border-t border-white/14 backdrop-blur-xl flex flex-col overflow-hidden animate-[lux-sheet-up_0.18s_ease-out]"
            >
              <div className="px-4 py-3.5 border-b border-white/[0.08] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Eye className="w-4 h-4 text-[#2DD4BF]" />
                  <h3 className="text-sm font-black text-white">قائمة المشاهدين</h3>
                  <span className="text-xs font-bold text-[#9AA0B4] tabular-nums">
                    ({activeStory.viewsCount || viewers.length})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setViewersOpen(false)}
                  aria-label="إغلاق قائمة المشاهدين"
                  className="w-8 h-8 rounded-full bg-white/[0.08] text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
                {viewersLoading ? (
                  <div className="py-10 flex items-center justify-center gap-2 text-xs text-[#9AA0B4]">
                    <Loader2 className="w-4 h-4 animate-spin text-[#2DD4BF]" />
                    <span>جاري تحميل المشاهدين...</span>
                  </div>
                ) : viewers.length === 0 ? (
                  <p className="py-10 text-center text-xs text-[#8E93A6]">
                    لا توجد مشاهدات مسجّلة حتى الآن.
                  </p>
                ) : (
                  viewers.map((v) => (
                    <button
                      key={v.userId}
                      type="button"
                      onClick={() => {
                        setViewersOpen(false);
                        onClose();
                        onOpenProfile(v.userId);
                      }}
                      className="w-full p-2.5 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] flex items-center justify-between gap-2.5 text-right transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <GoldAvatar
                          url={v.viewerAvatar || ''}
                          name={v.viewerName || 'عضو'}
                          size="xs"
                          vipLevel={v.viewerVipLevel || 0}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <VipUsername
                              name={v.viewerName || 'عضو'}
                              vipLevel={v.viewerVipLevel || 0}
                              className="text-xs font-extrabold"
                            />
                            <VipBadge level={v.viewerVipLevel || 0} size="xs" />
                          </div>
                          {Boolean(v.createdAt) && (
                            <p className="text-[10px] text-[#8E93A6]">
                              {formatTimeAgo(v.createdAt)}
                            </p>
                          )}
                        </div>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
