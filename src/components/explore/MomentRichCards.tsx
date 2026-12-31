import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BarChart3, Check, Coins, Gift, Loader2, Music2, Play, Search, Sparkles, Square, X } from 'lucide-react';
import { auth } from '../../firebase';
import {
  GIFT_CATALOG,
  GiftDefinition,
  MOMENT_REACTION_EMOJIS,
  MOMENT_RX_FIELD_MAP,
  MomentPost,
  MomentReactionEmoji,
  MomentSongAttachment,
  WalletData,
  formatNum,
} from '../../types/app';
import { BottomSheetModal, SecondaryButton } from '../ui/LuxUI';

export const MomentPollCard: React.FC<{
  moment: MomentPost;
  userVoteIndex?: number;
  disabled?: boolean;
  onVote: (optionIndex: number) => void;
}> = ({ moment, userVoteIndex, disabled = false, onVote }) => {
  const options = moment.pollOptions || [];
  if (options.length < 2) return null;

  const counts = [
    moment.pollCount0 || 0,
    moment.pollCount1 || 0,
    moment.pollCount2 || 0,
    moment.pollCount3 || 0,
  ].slice(0, options.length);
  const totalVotes = counts.reduce((acc, n) => acc + n, 0);
  const hasVoted = typeof userVoteIndex === 'number' && userVoteIndex >= 0;

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="relative rounded-[20px] p-3.5 overflow-hidden bg-black/[0.03] dark:bg-black/38 border border-black/[0.08] dark:border-white/[0.1] space-y-2.5 backdrop-blur-md"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#2DD4BF]/50 to-transparent"
      />
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <BarChart3 className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF] shrink-0" />
          <p className="text-[13px] font-extrabold text-[#15161D] dark:text-white truncate">
            {moment.pollQuestion || 'استطلاع رأي'}
          </p>
        </div>
        <span className="text-[11px] font-bold text-[#6E7282] dark:text-[#9AA0B4] tabular-nums shrink-0">
          {formatNum(totalVotes)} صوت
        </span>
      </div>

      <div className="space-y-2">
        {options.map((label, idx) => {
          const count = counts[idx] || 0;
          const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
          const isMine = hasVoted && userVoteIndex === idx;
          const isWinner = hasVoted && totalVotes > 0 && count === Math.max(...counts);

          return (
            <button
              key={`${moment.id}_opt_${idx}`}
              type="button"
              disabled={disabled || hasVoted}
              onClick={() => onVote(idx)}
              className={`relative w-full min-h-[42px] rounded-xl overflow-hidden border text-right px-3 py-2 transition-all flex items-center justify-between gap-2 ${
                hasVoted
                  ? isMine
                    ? 'border-[#0D9488]/60 dark:border-[#2DD4BF]/65 bg-white/50 dark:bg-white/[0.04]'
                    : 'border-black/[0.06] dark:border-white/[0.08] bg-white/30 dark:bg-white/[0.02]'
                  : 'border-black/[0.08] dark:border-white/[0.1] bg-white/55 dark:bg-white/[0.04] hover:border-[#0D9488]/50 dark:hover:border-[#2DD4BF]/50 hover:bg-white/80 dark:hover:bg-white/[0.08] active:scale-[0.99] cursor-pointer'
              }`}
            >
              {hasVoted && (
                <span
                  aria-hidden="true"
                  style={{ width: `${pct}%` }}
                  className={`absolute inset-y-0 right-0 transition-[width] duration-500 ease-out ${
                    isMine
                      ? 'bg-gradient-to-l from-[#0D9488]/28 to-[#0D9488]/10 dark:from-[#2DD4BF]/32 dark:to-[#2DD4BF]/10'
                      : isWinner
                        ? 'bg-gradient-to-l from-[#B47709]/20 to-[#B47709]/6 dark:from-[#F5B82E]/22 dark:to-[#F5B82E]/6'
                        : 'bg-black/[0.06] dark:bg-white/[0.07]'
                  }`}
                />
              )}

              <span className="relative z-10 flex items-center gap-2 min-w-0">
                {isMine && (
                  <span className="w-4.5 h-4.5 rounded-full bg-[#0D9488] dark:bg-[#2DD4BF] text-white dark:text-[#041E1B] flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                )}
                <span
                  className={`text-[12.5px] truncate ${
                    isMine
                      ? 'font-black text-[#0F766E] dark:text-[#99F6E4]'
                      : 'font-bold text-[#15161D] dark:text-[#ECEDF4]'
                  }`}
                >
                  {label}
                </span>
              </span>

              {hasVoted && (
                <span
                  className={`relative z-10 text-[11.5px] font-black tabular-nums shrink-0 ${
                    isMine
                      ? 'text-[#0F766E] dark:text-[#2DD4BF]'
                      : isWinner
                        ? 'text-[#B47709] dark:text-[#F5B82E]'
                        : 'text-[#6E7282] dark:text-[#A4A9BC]'
                  }`}
                >
                  {pct}%
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const MomentGiftBadge: React.FC<{
  moment: MomentPost;
  onClick?: () => void;
}> = ({ moment, onClick }) => {
  const count = moment.giftsCount || 0;
  if (count <= 0) return null;
  const emoji = moment.lastGiftEmoji || '🎁';
  const totalCoins = moment.giftsCoinsTotal || 0;

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gradient-to-l from-[#F5B82E]/18 via-[#FDE68A]/10 to-[#F5B82E]/12 border border-[#F5B82E]/38 text-[#9E6606] dark:text-[#FDE68A] text-[11px] font-extrabold tabular-nums shadow-[0_2px_10px_rgba(245,184,46,0.12)] cursor-pointer hover:border-[#F5B82E]/60 transition-colors"
    >
      <span className="text-xs leading-none">{emoji}</span>
      <span>{formatNum(count)} هدية</span>
      {totalCoins > 0 && (
        <span className="text-[#B47709]/80 dark:text-[#F5B82E]/80">· {formatNum(totalCoins)}</span>
      )}
    </button>
  );
};

export const MomentReactionSummary: React.FC<{
  moment: MomentPost;
  myReaction?: MomentReactionEmoji;
  onSelect: (emoji: MomentReactionEmoji) => void;
}> = ({ moment, myReaction, onSelect }) => {
  const breakdown = useMemo(() => {
    const items: Array<{ emoji: MomentReactionEmoji; count: number }> = [];
    for (const emoji of MOMENT_REACTION_EMOJIS) {
      const key = MOMENT_RX_FIELD_MAP[emoji];
      const count = moment[key] || 0;
      if (count > 0) items.push({ emoji, count });
    }
    return items.sort((a, b) => b.count - a.count);
  }, [moment]);

  if (breakdown.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {breakdown.map(({ emoji, count }) => {
        const active = myReaction === emoji;
        return (
          <button
            key={emoji}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelect(emoji);
            }}
            className={`min-h-[28px] px-2 rounded-full inline-flex items-center gap-1 text-[11px] font-bold tabular-nums border transition-all active:scale-95 cursor-pointer ${
              active
                ? 'bg-[#0D9488]/14 dark:bg-[#2DD4BF]/16 border-[#0D9488]/40 dark:border-[#2DD4BF]/45 text-[#0F766E] dark:text-[#99F6E4]'
                : 'bg-black/[0.03] dark:bg-white/[0.05] border-black/[0.06] dark:border-white/[0.08] text-[#4A4E5E] dark:text-[#C5CAD9] hover:border-black/15 dark:hover:border-white/20'
            }`}
          >
            <span className="text-[12.5px] leading-none">{emoji}</span>
            <span>{formatNum(count)}</span>
          </button>
        );
      })}
    </div>
  );
};

export const MomentReactionPicker: React.FC<{
  activeEmoji?: MomentReactionEmoji;
  onPick: (emoji: MomentReactionEmoji) => void;
}> = ({ activeEmoji, onPick }) => {
  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="inline-flex items-center gap-1 p-1 rounded-full bg-white/95 dark:bg-[#14151F]/95 border border-black/[0.08] dark:border-white/[0.14] shadow-[0_12px_32px_rgba(0,0,0,0.22)] dark:shadow-[0_14px_38px_rgba(0,0,0,0.65)] backdrop-blur-xl animate-[lux-sheet-up_0.16s_ease-out]"
    >
      {MOMENT_REACTION_EMOJIS.map((emoji) => {
        const selected = activeEmoji === emoji;
        return (
          <button
            key={emoji}
            type="button"
            onClick={() => onPick(emoji)}
            aria-label={`تفاعل ${emoji}`}
            className={`w-10 h-10 rounded-full flex items-center justify-center text-[20px] transition-all hover:scale-125 active:scale-95 cursor-pointer ${
              selected ? 'bg-[#0D9488]/16 dark:bg-[#2DD4BF]/20 ring-1 ring-[#0D9488]/40 dark:ring-[#2DD4BF]/50' : 'hover:bg-black/[0.05] dark:hover:bg-white/[0.08]'
            }`}
          >
            {emoji}
          </button>
        );
      })}
    </div>
  );
};

export const MomentGiftSheet: React.FC<{
  open: boolean;
  onClose: () => void;
  recipientName: string;
  wallet?: WalletData | null;
  onSend: (gift: GiftDefinition) => Promise<void>;
}> = ({ open, onClose, recipientName, wallet, onSend }) => {
  const [sendingId, setSendingId] = useState<string | null>(null);
  const balance = wallet?.balance ?? 0;

  const quickGifts = useMemo(() => GIFT_CATALOG.slice(0, 12), []);

  const handleSend = async (gift: GiftDefinition) => {
    if (sendingId) return;
    setSendingId(gift.id);
    try {
      await onSend(gift);
      onClose();
    } finally {
      setSendingId(null);
    }
  };

  return (
    <BottomSheetModal
      open={open}
      onClose={onClose}
      title={`إهداء ${recipientName}`}
      subtitle="أرسل هدية فاخرة تضيء اللحظة وتضاف لرصيد الكاتب"
      maxWidthClass="md:max-w-md"
      footer={
        <SecondaryButton variant="neutral" className="w-full" onClick={onClose}>
          إغلاق
        </SecondaryButton>
      }
    >
      <div className="space-y-3.5">
        <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-[#F5B82E]/10 dark:bg-[#F5B82E]/[0.1] border border-[#F5B82E]/30">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#9E6606] dark:text-[#FDE68A]">
            <Coins className="w-4 h-4 text-[#D99B16] dark:text-[#F5B82E]" />
            <span>رصيدك الحالي</span>
          </span>
          <span className="text-sm font-black text-[#9E6606] dark:text-[#FEF3C7] tabular-nums">
            {formatNum(balance)} عملة
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {quickGifts.map((gift) => {
            const canAfford = !wallet || balance >= gift.coins;
            const busy = sendingId === gift.id;
            return (
              <button
                key={gift.id}
                type="button"
                disabled={Boolean(sendingId) || !canAfford}
                onClick={() => void handleSend(gift)}
                className={`p-2.5 rounded-2xl border text-center transition-all flex flex-col items-center gap-1 cursor-pointer active:scale-95 disabled:opacity-45 disabled:cursor-not-allowed ${
                  gift.coins >= 1000
                    ? 'bg-gradient-to-b from-[#F5B82E]/16 to-[#F5B82E]/[0.05] border-[#F5B82E]/35 hover:border-[#F5B82E]/65'
                    : gift.coins >= 250
                      ? 'bg-[#0D9488]/[0.08] dark:bg-[#2DD4BF]/[0.08] border-[#0D9488]/25 dark:border-[#2DD4BF]/25 hover:border-[#2DD4BF]/55'
                      : 'bg-black/[0.03] dark:bg-white/[0.04] border-black/[0.07] dark:border-white/[0.08] hover:border-white/25'
                }`}
              >
                <span className="text-2xl leading-none py-0.5">{gift.emoji}</span>
                <span className="text-[11px] font-extrabold text-[#15161D] dark:text-white truncate max-w-full">
                  {busy ? 'إرسال...' : gift.name}
                </span>
                <span className="text-[10.5px] font-bold text-[#B47709] dark:text-[#F5B82E] tabular-nums inline-flex items-center gap-0.5">
                  <Sparkles className="w-2.5 h-2.5" />
                  {formatNum(gift.coins)}
                </span>
              </button>
            );
          })}
        </div>

        {!wallet && (
          <p className="text-[11px] text-center text-[#6E7282] dark:text-[#8E93A6] flex items-center justify-center gap-1">
            <Gift className="w-3.5 h-3.5" />
            <span>سيتم التحقق من رصيد المحفظة تلقائياً عند الإرسال.</span>
          </p>
        )}
      </div>
    </BottomSheetModal>
  );
};

export const MomentLightboxModal: React.FC<{
  imageUrl: string | null;
  caption?: string;
  onClose: () => void;
}> = ({ imageUrl, caption, onClose }) => {
  if (!imageUrl) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="عرض الصورة"
      onClick={onClose}
      className="fixed inset-0 z-[80] bg-black/92 backdrop-blur-md flex flex-col items-center justify-center p-4"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="إغلاق"
        className="absolute top-[max(1rem,env(safe-area-inset-top))] left-4 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center border border-white/15 cursor-pointer"
      >
        <X className="w-5 h-5" />
      </button>
      <img
        src={imageUrl}
        alt={caption || 'صورة اللحظة'}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[82dvh] max-w-[94vw] rounded-2xl object-contain shadow-[0_24px_80px_rgba(0,0,0,0.85)]"
      />
      {caption && (
        <p className="mt-3 max-w-lg text-center text-xs font-bold text-white/85 line-clamp-2">
          {caption}
        </p>
      )}
    </div>
  );
};

const DEFAULT_SONG_QUERY = 'ترند السعودية أغاني';

export const MomentSongCard: React.FC<{
  songId: string;
  title: string;
  artist?: string;
  thumbnail?: string;
  duration?: string;
}> = ({ songId, title, artist, thumbnail, duration }) => {
  const [playing, setPlaying] = useState(false);
  const safeId = /^[a-zA-Z0-9_-]{11}$/.test(songId) ? songId : '';
  if (!safeId) return null;

  const thumbUrl =
    thumbnail && /^https:\/\/i\.ytimg\.com\/vi\/[a-zA-Z0-9_-]{11}\/[a-z0-9_]+\.jpg$/.test(thumbnail)
      ? thumbnail
      : `https://i.ytimg.com/vi/${safeId}/hqdefault.jpg`;

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="rounded-2xl overflow-hidden bg-black/[0.035] dark:bg-white/[0.045] border border-black/[0.07] dark:border-white/[0.09] backdrop-blur-md"
    >
      <div className="flex items-center gap-3 p-2.5">
        <button
          type="button"
          onClick={() => setPlaying((v) => !v)}
          aria-label={playing ? 'إيقاف الأغنية' : 'تشغيل الأغنية'}
          className="relative w-12 h-12 rounded-xl overflow-hidden shrink-0 bg-black/20 cursor-pointer group"
        >
          <img
            src={thumbUrl}
            alt={title}
            loading="lazy"
            className="w-full h-full object-cover"
          />
          <span
            className={`absolute inset-0 flex items-center justify-center transition-colors ${
              playing
                ? 'bg-black/55 text-[#2DD4BF]'
                : 'bg-black/35 group-hover:bg-black/50 text-white'
            }`}
          >
            {playing ? (
              <Square className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current mr-0.5" />
            )}
          </span>
        </button>

        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-extrabold text-[#15161D] dark:text-white truncate">
            {title}
          </p>
          <div className="flex items-center gap-1.5 mt-0.5">
            <Music2 className="w-3 h-3 text-[#0D9488] dark:text-[#2DD4BF] shrink-0" />
            <span className="text-[11px] font-semibold text-[#5C6070] dark:text-[#98A0B8] truncate">
              {artist || 'أغنية'}
            </span>
            {duration && (
              <span className="text-[10.5px] font-bold text-[#6E7282] dark:text-[#7E869E] tabular-nums shrink-0">
                · {duration}
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setPlaying((v) => !v)}
          className={`min-h-[38px] px-3 rounded-xl text-[11.5px] font-extrabold shrink-0 cursor-pointer transition-colors ${
            playing
              ? 'bg-[#E5484D]/14 text-[#E11D48] dark:text-[#FB7185]'
              : 'bg-[#0D9488]/12 text-[#0F766E] dark:bg-[#2DD4BF]/14 dark:text-[#2DD4BF] hover:bg-[#0D9488]/20 dark:hover:bg-[#2DD4BF]/22'
          }`}
        >
          {playing ? 'إيقاف' : 'تشغيل'}
        </button>
      </div>

      {playing && (
        <div className="px-2.5 pb-2.5">
          <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-black">
            <iframe
              src={`https://www.youtube.com/embed/${safeId}?autoplay=1&rel=0&modestbranding=1`}
              title={title}
              allow="autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
              className="w-full h-full border-0"
            />
          </div>
        </div>
      )}
    </div>
  );
};

interface SongSearchItem {
  videoId: string;
  title: string;
  channel: string;
  duration: string;
  thumbnail: string;
}

export const MomentSongPickerSheet: React.FC<{
  open: boolean;
  onClose: () => void;
  selectedSongId?: string;
  onSelect: (song: MomentSongAttachment) => void;
}> = ({ open, onClose, selectedSongId, onSelect }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SongSearchItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reqIdRef = useRef(0);

  const runSearch = async (term: string) => {
    const reqId = ++reqIdRef.current;
    setLoading(true);
    setError(null);
    try {
      const user = auth.currentUser;
      let token = user ? await user.getIdToken(false) : null;
      if (!token) {
        if (reqId === reqIdRef.current) setError('يلزم تسجيل الدخول للبحث عن الأغاني.');
        return;
      }

      const fetchWith = (bearer: string) =>
        fetch(`/api/youtube-search?q=${encodeURIComponent(term)}`, {
          headers: { Authorization: `Bearer ${bearer}` },
        });

      let resp = await fetchWith(token);
      if (resp.status === 401 && user) {
        token = await user.getIdToken(true);
        resp = await fetchWith(token);
      }

      const data = (await resp.json().catch(() => ({}))) as {
        items?: SongSearchItem[];
        error?: string;
      };
      if (reqId !== reqIdRef.current) return;

      if (!resp.ok) {
        setError(data.error || 'تعذر تحميل الأغاني حالياً.');
        return;
      }
      setResults(Array.isArray(data.items) ? data.items : []);
    } catch {
      if (reqId === reqIdRef.current) setError('تعذر الاتصال بخدمة البحث.');
    } finally {
      if (reqId === reqIdRef.current) setLoading(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    if (results.length === 0 && !loading) {
      void runSearch(DEFAULT_SONG_QUERY);
    }
  }, [open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const term = query.trim() || DEFAULT_SONG_QUERY;
    void runSearch(term);
  };

  return (
    <BottomSheetModal
      open={open}
      onClose={onClose}
      title="إضافة أغنية"
      subtitle="اختر أغنية أو شيلة لإرفاقها بلحظتك"
      maxWidthClass="md:max-w-md"
      footer={
        <SecondaryButton variant="neutral" className="w-full" onClick={onClose}>
          إغلاق
        </SecondaryButton>
      }
    >
      <div className="space-y-3">
        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#7C8090] dark:text-[#868DA4] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ابحث عن أغنية أو فنان..."
              className="w-full min-h-[42px] pr-9 pl-3 rounded-xl bg-black/[0.04] dark:bg-white/[0.06] border border-black/[0.07] dark:border-white/[0.1] text-xs font-semibold text-[#15161D] dark:text-white placeholder:text-[#7C8090] dark:placeholder:text-[#868DA4] outline-none focus:border-[#0D9488]/60 dark:focus:border-[#2DD4BF]/60"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="min-h-[42px] px-4 rounded-xl bg-[#0D9488] dark:bg-[#2DD4BF] text-white dark:text-[#04201C] text-xs font-extrabold cursor-pointer disabled:opacity-60 shrink-0"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'بحث'}
          </button>
        </form>

        <div className="max-h-[340px] overflow-y-auto space-y-2 pr-0.5">
          {loading && results.length === 0 ? (
            <div className="py-10 flex flex-col items-center gap-2 text-xs text-[#6E7282] dark:text-[#98A0B8]">
              <Loader2 className="w-5 h-5 animate-spin text-[#0D9488] dark:text-[#2DD4BF]" />
              <span>جاري البحث عن الأغاني...</span>
            </div>
          ) : error ? (
            <div className="py-8 text-center space-y-2">
              <p className="text-xs font-bold text-[#E11D48] dark:text-[#FB7185]">{error}</p>
              <button
                type="button"
                onClick={() => void runSearch(query.trim() || DEFAULT_SONG_QUERY)}
                className="min-h-[34px] px-3 rounded-xl bg-black/[0.05] dark:bg-white/[0.08] text-xs font-bold text-[#15161D] dark:text-white cursor-pointer"
              >
                إعادة المحاولة
              </button>
            </div>
          ) : results.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#6E7282] dark:text-[#98A0B8]">
              لا توجد نتائج مطابقة.
            </p>
          ) : (
            results.map((item) => {
              const selected = selectedSongId === item.videoId;
              return (
                <button
                  key={item.videoId}
                  type="button"
                  onClick={() => {
                    onSelect({
                      videoId: item.videoId,
                      title: item.title,
                      artist: item.channel,
                      thumbnail: item.thumbnail,
                      duration: item.duration,
                    });
                    onClose();
                  }}
                  className={`w-full flex items-center gap-2.5 p-2 rounded-2xl border text-right transition-all cursor-pointer active:scale-[0.99] ${
                    selected
                      ? 'bg-[#0D9488]/12 dark:bg-[#2DD4BF]/14 border-[#0D9488]/45 dark:border-[#2DD4BF]/45'
                      : 'bg-black/[0.025] dark:bg-white/[0.04] border-black/[0.06] dark:border-white/[0.08] hover:border-[#0D9488]/40 dark:hover:border-[#2DD4BF]/40'
                  }`}
                >
                  <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-black/20 shrink-0">
                    <img
                      src={item.thumbnail}
                      alt={item.title}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12.5px] font-extrabold text-[#15161D] dark:text-white line-clamp-1">
                      {item.title}
                    </p>
                    <p className="text-[11px] font-semibold text-[#6E7282] dark:text-[#98A0B8] truncate mt-0.5 tabular-nums">
                      {item.channel}
                      {item.duration ? ` · ${item.duration}` : ''}
                    </p>
                  </div>
                  <span
                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                      selected
                        ? 'bg-[#0D9488] dark:bg-[#2DD4BF] text-white dark:text-[#04201C]'
                        : 'bg-black/[0.06] dark:bg-white/[0.08] text-[#15161D] dark:text-white'
                    }`}
                  >
                    {selected ? <Check className="w-4 h-4 stroke-[3]" /> : <Music2 className="w-4 h-4" />}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </BottomSheetModal>
  );
};

