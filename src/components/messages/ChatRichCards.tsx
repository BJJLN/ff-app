import React, { useEffect, useMemo, useState } from 'react';
import { collection, getDocs, limit, orderBy, query, where } from 'firebase/firestore';
import { Gift, Image as ImageIcon, Loader2, Mic, Radio, Sparkles, Users } from 'lucide-react';
import { db } from '../../firebase';
import {
  DirectMessage,
  GIFT_CATALOG,
  VoiceRoom,
  formatNum,
  formatTimeAgo,
} from '../../types/app';
import { BottomSheetModal, SecondaryButton, SegmentedTabs } from '../ui/LuxUI';
import { VoiceMessagePlayer } from './VoiceMessagePlayer';

export const GiftMessageCard: React.FC<{
  message: DirectMessage;
  mine: boolean;
}> = ({ message, mine }) => {
  const matchedCatalog = useMemo(() => {
    if (message.giftId) {
      return GIFT_CATALOG.find((g) => g.id === message.giftId) || null;
    }
    return GIFT_CATALOG.find((g) => message.text.includes(g.name)) || null;
  }, [message.giftId, message.text]);

  const emoji = message.giftEmoji || matchedCatalog?.emoji || '🎁';
  const name = message.giftName || matchedCatalog?.name || 'هدية فاخرة';
  const coins = message.giftCoins || matchedCatalog?.coins || 0;

  return (
    <div className="relative min-w-[205px] max-w-[260px] rounded-[18px] p-3.5 overflow-hidden bg-gradient-to-br from-[#231B0E]/92 via-[#15121B]/92 to-[#0D0E17]/95 border border-[#F5B82E]/40 shadow-[0_10px_28px_rgba(0,0,0,0.42),inset_0_1px_0_rgba(253,230,138,0.3)]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-10 -left-10 w-28 h-28 rounded-full bg-[#F5B82E]/18 blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#FDE68A]/65 to-transparent"
      />

      <div className="relative flex items-center gap-3">
        <div className="w-12 h-12 rounded-2xl bg-[#F5B82E]/14 border border-[#F5B82E]/35 flex items-center justify-center text-[28px] shrink-0 shadow-[0_6px_18px_rgba(245,184,46,0.22)]">
          <span className="animate-[pulse_3.2s_ease-in-out_infinite]">{emoji}</span>
        </div>
        <div className="min-w-0 flex-1 text-right">
          <p className="text-[10.5px] font-bold text-[#F5B82E]/90 flex items-center gap-1">
            <Sparkles className="w-3 h-3 shrink-0" />
            <span>{mine ? 'أرسلت هدية' : 'وصلك إهداء خاص'}</span>
          </p>
          <p className="text-[14px] font-extrabold text-[#FEF3C7] truncate mt-0.5">{name}</p>
          {coins > 0 && (
            <p className="text-[11px] font-bold text-[#FDE68A]/80 tabular-nums mt-0.5">
              {formatNum(coins)} عملة
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export const RoomInviteMessageCard: React.FC<{
  roomId: string;
  title: string;
  category?: string;
  coverUrl?: string;
  onJoin?: (roomId: string) => void;
}> = ({ roomId, title, category, coverUrl, onJoin }) => {
  return (
    <div className="relative min-w-[220px] max-w-[270px] rounded-[18px] overflow-hidden bg-black/55 backdrop-blur-md border border-[#2DD4BF]/32 shadow-[0_10px_28px_rgba(0,0,0,0.42),inset_0_1px_0_rgba(255,255,255,0.14)]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#2DD4BF]/60 to-transparent"
      />
      <div className="p-3 flex items-center gap-3">
        <div className="relative w-12 h-12 rounded-2xl overflow-hidden bg-[#102628] border border-[#2DD4BF]/30 shrink-0 flex items-center justify-center">
          {coverUrl ? (
            <img
              src={coverUrl}
              alt={title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <Radio className="w-5 h-5 text-[#2DD4BF]" />
          )}
        </div>
        <div className="min-w-0 flex-1 text-right">
          <p className="text-[10.5px] font-bold text-[#5EEAD4]">
            دعوة لغرفة صوتية{category ? ` · ${category}` : ''}
          </p>
          <p className="text-[13.5px] font-extrabold text-white truncate mt-0.5">{title}</p>
        </div>
      </div>

      {onJoin && (
        <div className="px-3 pb-3">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onJoin(roomId);
            }}
            className="w-full min-h-[36px] rounded-xl bg-[#2DD4BF] hover:bg-[#5EEAD4] text-[#05201D] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all cursor-pointer"
          >
            <Radio className="w-3.5 h-3.5" />
            <span>انضم الآن</span>
          </button>
        </div>
      )}
    </div>
  );
};

export interface InviteRoomOption {
  id: string;
  title: string;
  category?: string;
  coverUrl?: string;
  memberCount?: number;
}

export const RoomInvitePickerSheet: React.FC<{
  open: boolean;
  onClose: () => void;
  activeRoom?: InviteRoomOption | null;
  onSendInvite: (room: InviteRoomOption) => Promise<void>;
}> = ({ open, onClose, activeRoom, onSendInvite }) => {
  const [rooms, setRooms] = useState<InviteRoomOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [sendingId, setSendingId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    void getDocs(
      query(
        collection(db, 'voiceRooms'),
        where('isActive', '==', true),
        where('isPrivate', '==', false),
        orderBy('memberCount', 'desc'),
        limit(12)
      )
    )
      .then((snap) => {
        if (cancelled) return;
        const list = snap.docs.map((d) => {
          const data = d.data() as Partial<VoiceRoom>;
          return {
            id: d.id,
            title: data.title || 'غرفة صوتية',
            category: data.category || '',
            coverUrl: data.coverUrl || '',
            memberCount: data.memberCount || 0,
          };
        });
        setRooms(list);
      })
      .catch(() => {
        if (!cancelled) setRooms([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  const handlePick = async (room: InviteRoomOption) => {
    if (sendingId) return;
    setSendingId(room.id);
    try {
      await onSendInvite(room);
      onClose();
    } finally {
      setSendingId(null);
    }
  };

  return (
    <BottomSheetModal
      open={open}
      onClose={onClose}
      title="دعوة لغرفة صوتية"
      subtitle="أرسل بطاقة دعوة تفاعلية للانضمام المباشر"
      footer={
        <SecondaryButton variant="neutral" className="w-full" onClick={onClose}>
          إغلاق
        </SecondaryButton>
      }
    >
      <div className="space-y-3">
        {activeRoom && (
          <div className="space-y-1.5">
            <p className="text-[11px] font-bold text-[#2DD4BF] px-1">غرفتك الحالية</p>
            <button
              type="button"
              disabled={sendingId === activeRoom.id}
              onClick={() => void handlePick(activeRoom)}
              className="w-full p-3 rounded-2xl bg-[#2DD4BF]/[0.1] hover:bg-[#2DD4BF]/[0.16] border border-[#2DD4BF]/35 flex items-center justify-between gap-3 text-right transition-colors cursor-pointer disabled:opacity-50"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl overflow-hidden bg-[#0E2829] border border-[#2DD4BF]/30 flex items-center justify-center shrink-0">
                  {activeRoom.coverUrl ? (
                    <img
                      src={activeRoom.coverUrl}
                      alt={activeRoom.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Radio className="w-5 h-5 text-[#2DD4BF]" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-[13.5px] font-extrabold text-white truncate">
                    {activeRoom.title}
                  </p>
                  <p className="text-[11px] text-[#99F6E4]/80 truncate">
                    {activeRoom.category || 'غرفة نشطة'}
                    {typeof activeRoom.memberCount === 'number'
                      ? ` · ${activeRoom.memberCount} متواجد`
                      : ''}
                  </p>
                </div>
              </div>
              <span className="text-xs font-extrabold text-[#2DD4BF] shrink-0">
                {sendingId === activeRoom.id ? 'إرسال...' : 'دعوة'}
              </span>
            </button>
          </div>
        )}

        <div className="space-y-1.5">
          <p className="text-[11px] font-bold text-[#9BA1B8] px-1">الغرف النشطة الآن</p>
          {loading ? (
            <div className="py-8 flex items-center justify-center text-[#8E93A6] gap-2 text-xs">
              <Loader2 className="w-4 h-4 animate-spin text-[#2DD4BF]" />
              <span>جاري جلب الغرف...</span>
            </div>
          ) : rooms.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#8E93A6]">
              لا توجد غرف عامة نشطة حالياً.
            </p>
          ) : (
            <div className="divide-y divide-white/[0.06] rounded-2xl border border-white/[0.08] bg-black/28 overflow-hidden max-h-64 overflow-y-auto">
              {rooms
                .filter((r) => r.id !== activeRoom?.id)
                .map((room) => (
                  <button
                    key={room.id}
                    type="button"
                    disabled={sendingId === room.id}
                    onClick={() => void handlePick(room)}
                    className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-white/[0.05] text-right transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl overflow-hidden bg-white/[0.06] border border-white/[0.08] flex items-center justify-center shrink-0">
                        {room.coverUrl ? (
                          <img
                            src={room.coverUrl}
                            alt={room.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Radio className="w-4 h-4 text-[#2DD4BF]" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-[13px] font-bold text-white truncate">{room.title}</p>
                        <p className="text-[11px] text-[#9BA1B8] truncate tabular-nums">
                          {room.category || 'عامة'}
                          <span className="mx-1">·</span>
                          <Users className="w-3 h-3 inline -mt-0.5 ml-0.5" />
                          {room.memberCount || 0}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-extrabold text-[#2DD4BF] shrink-0">
                      {sendingId === room.id ? 'إرسال...' : 'إرسال'}
                    </span>
                  </button>
                ))}
            </div>
          )}
        </div>
      </div>
    </BottomSheetModal>
  );
};

export const ChatMediaGallerySheet: React.FC<{
  open: boolean;
  onClose: () => void;
  messages: DirectMessage[];
  myUid: string;
  onPreviewImage: (url: string) => void;
  onOpenRoomById?: (roomId: string) => void;
}> = ({ open, onClose, messages, myUid, onPreviewImage, onOpenRoomById }) => {
  const [tab, setTab] = useState<'media' | 'voice' | 'gifts' | 'invites'>('media');

  const mediaItems = useMemo(
    () => messages.filter((m) => m.mediaType === 'image' && Boolean(m.mediaUrl)),
    [messages]
  );
  const voiceItems = useMemo(
    () => messages.filter((m) => m.mediaType === 'voice' && Boolean(m.mediaUrl)),
    [messages]
  );
  const giftItems = useMemo(
    () => messages.filter((m) => m.mediaType === 'gift' || m.text.includes('أرسلت لك هدية:')),
    [messages]
  );
  const inviteItems = useMemo(
    () => messages.filter((m) => m.mediaType === 'room_invite' && Boolean(m.inviteRoomId)),
    [messages]
  );

  return (
    <BottomSheetModal
      open={open}
      onClose={onClose}
      title="الوسائط والهدايا"
      subtitle="أرشيف المحادثة من الصور والصوتيات والهدايا"
      footer={
        <SecondaryButton variant="neutral" className="w-full" onClick={onClose}>
          إغلاق
        </SecondaryButton>
      }
    >
      <div className="space-y-3">
        <SegmentedTabs
          fullWidth
          value={tab}
          onChange={setTab}
          options={[
            { id: 'media', label: 'الصور', badge: mediaItems.length },
            { id: 'voice', label: 'الصوتيات', badge: voiceItems.length },
            { id: 'gifts', label: 'الهدايا', badge: giftItems.length },
            { id: 'invites', label: 'الدعوات', badge: inviteItems.length },
          ]}
        />

        <div className="max-h-80 overflow-y-auto pl-0.5">
          {tab === 'media' &&
            (mediaItems.length === 0 ? (
              <div className="py-12 text-center text-[#9BA1B8]">
                <ImageIcon className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="text-xs font-semibold">لا توجد صور أو ملصقات بعد.</p>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {mediaItems.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => m.mediaUrl && onPreviewImage(m.mediaUrl)}
                    className="aspect-square rounded-2xl overflow-hidden bg-black/40 border border-white/[0.08] cursor-pointer active:scale-95 transition-transform"
                  >
                    <img
                      src={m.mediaUrl}
                      alt={m.text || 'صورة'}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            ))}

          {tab === 'voice' &&
            (voiceItems.length === 0 ? (
              <div className="py-12 text-center text-[#9BA1B8]">
                <Mic className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="text-xs font-semibold">لا توجد رسائل صوتية بعد.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {voiceItems.map((m) => (
                  <div
                    key={m.id}
                    className="p-3 rounded-2xl bg-black/32 border border-white/[0.08] space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-[11px] text-[#9BA1B8]">
                      <span className="font-bold text-white/85">
                        {m.senderId === myUid ? 'أنت' : 'الطرف الآخر'}
                      </span>
                      <span className="tabular-nums">{formatTimeAgo(m.createdAt)}</span>
                    </div>
                    <VoiceMessagePlayer
                      mediaUrl={m.mediaUrl!}
                      durationMs={m.voiceDurationMs}
                      waveform={m.voiceWaveform}
                      mine={m.senderId === myUid}
                    />
                  </div>
                ))}
              </div>
            ))}

          {tab === 'gifts' &&
            (giftItems.length === 0 ? (
              <div className="py-12 text-center text-[#9BA1B8]">
                <Gift className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="text-xs font-semibold">لا توجد هدايا متبادلة بعد.</p>
              </div>
            ) : (
              <div className="space-y-2.5 flex flex-col items-center">
                {giftItems.map((m) => (
                  <div key={m.id} className="w-full flex justify-center">
                    <GiftMessageCard message={m} mine={m.senderId === myUid} />
                  </div>
                ))}
              </div>
            ))}

          {tab === 'invites' &&
            (inviteItems.length === 0 ? (
              <div className="py-12 text-center text-[#9BA1B8]">
                <Radio className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="text-xs font-semibold">لا توجد دعوات غرف بعد.</p>
              </div>
            ) : (
              <div className="space-y-2.5 flex flex-col items-center">
                {inviteItems.map((m) => (
                  <RoomInviteMessageCard
                    key={m.id}
                    roomId={m.inviteRoomId!}
                    title={m.inviteRoomTitle || 'غرفة صوتية'}
                    category={m.inviteRoomCategory}
                    coverUrl={m.inviteRoomCover}
                    onJoin={
                      onOpenRoomById
                        ? (rid) => {
                            onClose();
                            onOpenRoomById(rid);
                          }
                        : undefined
                    }
                  />
                ))}
              </div>
            ))}
        </div>
      </div>
    </BottomSheetModal>
  );
};
