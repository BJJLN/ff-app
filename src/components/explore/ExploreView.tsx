import React, { useState } from 'react';
import { Compass, Lock } from 'lucide-react';
import { createVoiceRoom, describeRoomJoinError, joinRoom } from '../../services/firestoreService';
import { UserProfile, VoiceRoom, WalletData } from '../../types/app';
import { GamesLobbyView } from '../games/GamesLobbyView';
import {
  BottomSheetModal,
  GoldButton,
  SecondaryButton,
  SegmentedTabs,
  useToast,
} from '../ui/LuxUI';
import { MomentsView } from './MomentsView';

export const ExploreView: React.FC<{
  profile: UserProfile;
  wallet?: WalletData | null;
  blockedIds: Set<string>;
  isActive?: boolean;
  onOpenUserProfile: (userId: string) => void;
  onOpenConversation: (conversationId: string, partnerName: string) => void;
  onEnterRoom?: (room: VoiceRoom) => void;
}> = ({ profile, wallet = null, blockedIds, isActive = true, onOpenUserProfile, onOpenConversation, onEnterRoom }) => {
  const [section, setSection] = useState<'games' | 'moments'>('games');
  const [privateRoomOpen, setPrivateRoomOpen] = useState(false);
  const [privateRoomTitle, setPrivateRoomTitle] = useState('');
  const [privateRoomPin, setPrivateRoomPin] = useState('');
  const [creatingRoom, setCreatingRoom] = useState(false);

  const { showToast } = useToast();

  const handleCreatePrivateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = privateRoomTitle.trim() || `غرفة ${profile.displayName} الخاصة`;
    const pin = privateRoomPin.trim();
    if (pin.length < 4 || pin.length > 12) {
      showToast('كلمة المرور يجب أن تكون 4 إلى 12 حرفاً.', 'error');
      return;
    }
    setCreatingRoom(true);
    try {
      const id = await createVoiceRoom({
        owner: profile,
        title,
        category: 'Room عام',
        announcement: 'غرفة صوتية خاصة',
        isFeatured: false,
        password: pin,
      });
      const newRoom: VoiceRoom = {
        id,
        title,
        category: 'Room عام',
        coverUrl: '',
        announcement: 'غرفة صوتية خاصة',
        ownerId: profile.id,
        ownerName: profile.displayName,
        isActive: true,
        isFeatured: false,
        isPrivate: true,
        lockedSeats: [],
        memberCount: 0,
      };
      const status = await joinRoom({
        roomId: id,
        profile,
        password: pin,
        isPrivate: true,
        ownerId: profile.id,
      });
      setPrivateRoomOpen(false);
      setPrivateRoomTitle('');
      setPrivateRoomPin('');
      if (status === 'ok' && onEnterRoom) {
        onEnterRoom(newRoom);
        showToast('تم إنشاء الغرفة الخاصة ودخولها!', 'success');
      } else {
        showToast('تم إنشاء الغرفة الخاصة.', 'success');
      }
    } catch (err) {
      showToast(describeRoomJoinError(err), 'error');
    } finally {
      setCreatingRoom(false);
    }
  };

  if (section === 'moments') {
    return (
      <MomentsView
        profile={profile}
        wallet={wallet}
        blockedIds={blockedIds}
        isActive={isActive}
        onOpenUserProfile={onOpenUserProfile}
        onOpenConversation={onOpenConversation}
        onBack={() => setSection('games')}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#09090D] pb-28 lg:pb-10">
      <header className="sticky top-0 z-30 bg-[#09090D]/90 backdrop-blur-xl border-b border-white/[0.07] pt-[env(safe-area-inset-top)]">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 min-h-[56px] py-2 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 shrink-0">
            <span className="w-8 h-8 rounded-xl bg-white/[0.07] border border-white/[0.12] flex items-center justify-center">
              <Compass className="w-4 h-4 text-[#F4F4F7]" />
            </span>
            <h1 className="font-display text-base sm:text-lg font-black text-white leading-none">
              استكشاف
            </h1>
          </div>

          <SegmentedTabs
            value={section}
            onChange={(v) => setSection(v)}
            options={[
              { id: 'games', label: 'الرومات والمجتمع' },
              { id: 'moments', label: 'لحظاتي' },
            ]}
          />
        </div>
      </header>

      <GamesLobbyView
        embedded
        isActive={isActive}
        profile={profile}
        wallet={wallet}
        onEnterRoom={(room) => onEnterRoom?.(room)}
        onOpenExplore={() => setSection('moments')}
        onCreatePrivateRoom={() => setPrivateRoomOpen(true)}
        onOpenUserProfile={onOpenUserProfile}
      />

      <BottomSheetModal
        open={privateRoomOpen}
        onClose={() => setPrivateRoomOpen(false)}
        title="إنشاء غرفة لعب خاصة"
      >
        <form onSubmit={handleCreatePrivateRoom} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#9A9CAE] mb-1.5">
              اسم الغرفة الخاصة
            </label>
            <input
              type="text"
              maxLength={60}
              value={privateRoomTitle}
              onChange={(e) => setPrivateRoomTitle(e.target.value)}
              placeholder={`غرفة ${profile.displayName} الخاصة`}
              className="w-full min-h-[46px] bg-[#13141C] border border-white/[0.1] focus:border-white/[0.32] rounded-2xl px-4 text-sm text-white placeholder:text-[#7E8094] outline-none transition-colors"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#9A9CAE] mb-1.5">
              كلمة المرور (4-12 حرفاً)
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#9A9CAE] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="password"
                required
                minLength={4}
                maxLength={12}
                value={privateRoomPin}
                onChange={(e) => setPrivateRoomPin(e.target.value)}
                placeholder="أدخل رمز الغرفة"
                className="w-full min-h-[46px] bg-[#13141C] border border-white/[0.1] focus:border-white/[0.32] rounded-2xl pr-10 pl-4 text-sm text-white placeholder:text-[#7E8094] outline-none transition-colors"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <SecondaryButton variant="neutral" size="lg" onClick={() => setPrivateRoomOpen(false)}>
              إلغاء
            </SecondaryButton>
            <GoldButton type="submit" size="lg" disabled={creatingRoom}>
              {creatingRoom ? 'جاري الإنشاء...' : 'إنشاء ودخول الغرفة'}
            </GoldButton>
          </div>
        </form>
      </BottomSheetModal>
    </div>
  );
};
