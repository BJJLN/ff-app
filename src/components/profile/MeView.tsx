import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import {
  Camera,
  ChevronLeft,
  Coins,
  Crown,
  Edit3,
  Eye,
  Gift,
  Heart,
  HelpCircle,
  Info,
  Mail,
  MessageCircle,
  Settings,
  ShieldCheck,
  Shirt,
  ShoppingBag,
  Sparkles,
  Star,
  Trophy,
  UserPlus,
  Users,
  Wallet,
  Zap,
} from 'lucide-react';
import { OperationType, auth, db, handleFirestoreError } from '../../firebase';
import { deleteMyAccount, updateProfile } from '../../services/firestoreService';
import {
  Club,
  Friendship,
  MomentPost,
  ProfileVisit,
  Relationship,
  SUBSCRIPTION_PLANS,
  UserBlock,
  UserProfile,
  VIP_LEVELS,
  WalletData,
  formatNum,
  formatPublicId,
  getKeepsakeById,
  isAppAdmin,
  matchesPublicIdQuery,
  relationLevelProgress,
  tsMillis,
  vipLevelFor,
} from '../../types/app';
import { AdminPanelModal } from '../admin/AdminPanelModal';
import { MomentsView } from '../explore/MomentsView';
import { ClubsModal, DailyCheckInModal, LeaderboardModal } from '../games/TopTopSocialModals';
import {
  BottomSheetModal,
  ConfirmDialogModal,
  GoldAvatar,
  GoldButton,
  MenuGroup,
  MenuListItem,
  PublicIdBadge,
  SecondaryButton,
  StaffProfileBanner,
  VipUsername,
  useToast,
} from '../ui/LuxUI';
import { PWAInstallButton } from '../ui/PWAInstallButton';
import {
  StoreDecorationsModal,
  SubscriptionModal,
  VipModal,
  WalletModal,
} from '../wallet/WalletAndVipModals';
import {
  AboutSubView,
  AddFriendSheet,
  EditProfileModal,
  FriendsRelationsSubView,
  HelpSubView,
  InviteShareSheet,
  SettingsSubView,
  VisitorsSubView,
} from './MeSubViews';
import {
  ProfileAvatarWithCpStrip,
  ProfileHonorsMedalRow,
  ProfileJewelBadgesRow,
  ProfileMetaStrip,
  ProfileMomentsPreviewStrip,
  ProfileOutfitShowcaseRow,
  ProfileStageBackdrop,
  computeAccountDisplayLevel,
} from './ProfileShowcaseParts';

export { UserProfileModal } from './UserProfileModal';

export const MeView: React.FC<{
  profile: UserProfile;
  wallet: WalletData | null;
  blockedList: UserBlock[];
  isActive?: boolean;
  onOpenConversation: (conversationId: string, partnerName: string) => void;
  onOpenUserProfile?: (userId: string) => void;
}> = ({ profile, wallet, blockedList, isActive = true, onOpenConversation, onOpenUserProfile }) => {
  const [walletOpen, setWalletOpen] = useState(false);
  const [subOpen, setSubOpen] = useState(false);
  const [vipOpen, setVipOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [storeModal, setStoreModal] = useState<'store' | 'decorations' | 'keepsakes' | null>(null);

  const [editOpen, setEditOpen] = useState(false);
  const [visitorsOpen, setVisitorsOpen] = useState(false);
  const [visitors, setVisitors] = useState<ProfileVisit[]>([]);

  const [myMomentsOpen, setMyMomentsOpen] = useState(false);
  const [friendsModal, setFriendsModal] = useState<'friends' | 'relations' | 'invitations' | null>(
    null
  );
  const [friendships, setFriendships] = useState<Friendship[]>([]);
  const [friendProfiles, setFriendProfiles] = useState<Record<string, UserProfile>>({});
  const [relationships, setRelationships] = useState<Relationship[]>([]);
  const [relationProfiles, setRelationProfiles] = useState<Record<string, UserProfile>>({});

  const [addFriendOpen, setAddFriendOpen] = useState(false);
  const [addSearch, setAddSearch] = useState('');
  const [searchResults, setSearchResults] = useState<UserProfile[]>([]);
  const [searchingFriends, setSearchingFriends] = useState(false);

  const [inviteShareOpen, setInviteShareOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [phoneValue, setPhoneValue] = useState(
    () => localStorage.getItem(`fff_phone_${profile.id}`) || ''
  );
  const [generalSoundOn, setGeneralSoundOn] = useState(
    () => localStorage.getItem(`fff_sound_${profile.id}`) !== 'off'
  );
  const [notifEnabled, setNotifEnabled] = useState(
    () => localStorage.getItem(`fff_notif_${profile.id}`) !== 'off'
  );
  const [pingResult, setPingResult] = useState<number | null>(null);
  const [testingPing, setTestingPing] = useState(false);

  const [checkInOpen, setCheckInOpen] = useState(false);
  const [clubsOpen, setClubsOpen] = useState(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [featuredClub, setFeaturedClub] = useState<Club | null>(null);
  const [myMoments, setMyMoments] = useState<MomentPost[]>([]);
  const [coverFailed, setCoverFailed] = useState(false);
  const [historicalReceivedCoins, setHistoricalReceivedCoins] = useState(0);

  const { showToast } = useToast();
  const canManageApp = isAppAdmin(profile, auth.currentUser?.email);
  const vip = vipLevelFor(profile.vipPoints);
  const points = profile.vipPoints || 0;
  const nextVip = VIP_LEVELS.find((v) => v.level === vip + 1) || null;
  const fromPoints = vip === 0 ? 0 : VIP_LEVELS[vip - 1].totalPoints;
  const vipProgressPct = nextVip
    ? Math.max(
        4,
        Math.min(100, Math.round(((points - fromPoints) / (nextVip.totalPoints - fromPoints)) * 100))
      )
    : 100;

  const activeSubPlan = useMemo(() => {
    if (!wallet || wallet.subscriptionTier === 'none') return null;
    if ((wallet.subscriptionExpiresAtMs || 0) <= Date.now()) return null;
    return SUBSCRIPTION_PLANS.find((p) => p.tier === wallet.subscriptionTier) || null;
  }, [wallet]);

  const blockedIds = useMemo(() => new Set(blockedList.map((b) => b.blockedId)), [blockedList]);

  const profileCacheRef = useRef<Record<string, UserProfile>>({});
  const clubFetchedRef = useRef(false);

  useEffect(() => {
    if (!isActive) return;
    let active = true;
    const q = query(
      collection(db, 'friendships'),
      where('users', 'array-contains', profile.id),
      orderBy('updatedAt', 'desc'),
      limit(60)
    );
    const unsub = onSnapshot(
      q,
      async (snap) => {
        const list = snap.docs.map((d) => ({ ...(d.data() as Omit<Friendship, 'id'>), id: d.id }));
        setFriendships(list);
        const otherIds = Array.from(
          new Set(list.map((f) => (f.requesterId === profile.id ? f.addresseeId : f.requesterId)))
        );
        const missingIds = otherIds.filter((uid) => !profileCacheRef.current[uid]);
        if (missingIds.length > 0) {
          await Promise.all(
            missingIds.map(async (uid) => {
              try {
                const pSnap = await getDoc(doc(db, 'profiles', uid));
                if (pSnap.exists()) {
                  profileCacheRef.current[uid] = pSnap.data() as UserProfile;
                }
              } catch {
                // ignore non-critical
              }
            })
          );
        }
        if (!active) return;
        const map: Record<string, UserProfile> = {};
        otherIds.forEach((uid) => {
          if (profileCacheRef.current[uid]) map[uid] = profileCacheRef.current[uid];
        });
        setFriendProfiles(map);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'friendships')
    );
    return () => {
      active = false;
      unsub();
    };
  }, [profile.id, isActive]);

  // Real-time mutual relationships listener
  useEffect(() => {
    if (!isActive) return;
    let active = true;
    const q = query(
      collection(db, 'relationships'),
      where('users', 'array-contains', profile.id),
      orderBy('updatedAt', 'desc'),
      limit(60)
    );
    const unsub = onSnapshot(
      q,
      async (snap) => {
        const list = snap.docs.map((d) => ({ ...(d.data() as Omit<Relationship, 'id'>), id: d.id }));
        setRelationships(list);
        const otherIds = Array.from(
          new Set(list.map((r) => (r.requesterId === profile.id ? r.addresseeId : r.requesterId)))
        );
        const missingIds = otherIds.filter((uid) => !profileCacheRef.current[uid]);
        if (missingIds.length > 0) {
          await Promise.all(
            missingIds.map(async (uid) => {
              try {
                const pSnap = await getDoc(doc(db, 'profiles', uid));
                if (pSnap.exists()) {
                  profileCacheRef.current[uid] = pSnap.data() as UserProfile;
                }
              } catch {
                // ignore non-critical
              }
            })
          );
        }
        if (!active) return;
        const map: Record<string, UserProfile> = {};
        otherIds.forEach((uid) => {
          if (profileCacheRef.current[uid]) map[uid] = profileCacheRef.current[uid];
        });
        setRelationProfiles(map);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'relationships')
    );
    return () => {
      active = false;
      unsub();
    };
  }, [profile.id, isActive]);

  useEffect(() => {
    if (!isActive || clubFetchedRef.current) return;
    clubFetchedRef.current = true;
    const q = query(collection(db, 'clubs'), orderBy('totalScore', 'desc'), limit(10));
    getDocs(q)
      .then((snap) => {
        const list = snap.docs.map((d) => ({ ...(d.data() as Omit<Club, 'id'>), id: d.id }));
        const mine = list.find((c) => c.ownerId === profile.id);
        setFeaturedClub(mine || list[0] || null);
      })
      .catch(() => {
        clubFetchedRef.current = false;
      });
  }, [profile.id, isActive]);

  useEffect(() => {
    setCoverFailed(false);
  }, [profile.coverUrl]);

  useEffect(() => {
    if (!isActive) return;
    const q = query(
      collection(db, 'moments'),
      where('authorId', '==', profile.id),
      orderBy('createdAt', 'desc'),
      limit(12)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        setMyMoments(snap.docs.map((d) => ({ ...(d.data() as Omit<MomentPost, 'id'>), id: d.id })));
      },
      () => {
        // non-blocking moments preview
      }
    );
    return unsub;
  }, [profile.id, isActive]);

  useEffect(() => {
    if (!isActive || !visitorsOpen) return;
    const q = query(
      collection(db, 'profileVisits'),
      where('profileId', '==', profile.id),
      orderBy('lastVisitedAt', 'desc'),
      limit(30)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        setVisitors(
          snap.docs
            .map((d) => ({ ...(d.data() as Omit<ProfileVisit, 'id'>), id: d.id }))
            .filter((v) => !blockedIds.has(v.visitorId))
            .sort((a, b) => tsMillis(b.lastVisitedAt) - tsMillis(a.lastVisitedAt))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'profileVisits')
    );
    return unsub;
  }, [visitorsOpen, profile.id, blockedIds, isActive]);

  const copyId = async () => {
    const shortId = formatPublicId(profile.publicId);
    try {
      await navigator.clipboard.writeText(shortId);
      showToast('تم نسخ رقم الـ ID', 'success');
    } catch {
      showToast(`رقم الـ ID: ${shortId}`, 'gold');
    }
  };

  const handleSaveProfile = async (params: {
    displayName: string;
    bio: string;
    avatarUrl: string;
    coverUrl?: string;
  }) => {
    try {
      await updateProfile({
        uid: profile.id,
        displayName: params.displayName,
        bio: params.bio,
        avatarUrl: params.avatarUrl,
        ...(params.coverUrl !== undefined ? { coverUrl: params.coverUrl } : {}),
      });
      showToast('تم تحديث ملفك الشخصي بنجاح', 'success');
    } catch {
      showToast('تعذر حفظ تعديلات الملف.', 'error');
      throw new Error('Save profile failed');
    }
  };

  const handleSearchNewFriends = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setSearchingFriends(true);
    try {
      const term = addSearch.trim().toLowerCase();
      const normalizedDigits = term
        .replace(/^id\s*:?\s*/i, '')
        .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
        .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
      const isExactIdSearch = /^\d{3,10}$/.test(normalizedDigits);

      const [topSnap, regSnap] = await Promise.all([
        getDocs(
          query(
            collection(db, 'profiles'),
            where('isBanned', '==', false),
            orderBy('vipPoints', 'desc'),
            limit(35)
          )
        ),
        isExactIdSearch
          ? getDoc(doc(db, 'publicIdRegistry', String(Number(normalizedDigits)))).catch(() => null)
          : Promise.resolve(null),
      ]);

      const byId = new Map<string, UserProfile>();
      for (const d of topSnap.docs) {
        const u = d.data() as UserProfile;
        if (!u.isBanned) byId.set(u.id, u);
      }
      if (regSnap && regSnap.exists()) {
        const regUid = (regSnap.data() as { uid?: string }).uid;
        if (regUid && !byId.has(regUid)) {
          const exactProfileSnap = await getDoc(doc(db, 'profiles', regUid)).catch(() => null);
          if (exactProfileSnap && exactProfileSnap.exists()) {
            const u = exactProfileSnap.data() as UserProfile;
            if (!u.isBanned) byId.set(u.id, u);
          }
        }
      }

      const list = Array.from(byId.values()).filter((u) => {
        if (u.id === profile.id || blockedIds.has(u.id)) return false;
        if (!term) return true;
        return (
          u.displayName.toLowerCase().includes(term) || matchesPublicIdQuery(u.publicId, term)
        );
      });
      setSearchResults(list);
    } catch {
      showToast('تعذر البحث عن الأعضاء حالياً.', 'error');
    } finally {
      setSearchingFriends(false);
    }
  };

  const handleRunPingTest = async () => {
    setTestingPing(true);
    const start = performance.now();
    try {
      await getDoc(doc(db, 'profiles', profile.id));
      const ms = Math.max(12, Math.round(performance.now() - start));
      setPingResult(ms);
      showToast(`الاتصال ممتاز: ${ms} مللي ثانية`, 'success');
    } catch {
      showToast('تعذر الاتصال بالخادم، تحقق من الشبكة.', 'error');
    } finally {
      setTestingPing(false);
    }
  };

  const handleDeleteAccount = async () => {
    const user = auth.currentUser;
    if (!user) return;
    setDeleting(true);
    try {
      await deleteMyAccount(user);
      showToast('تم حذف الحساب وجميع بياناته.', 'success');
    } catch {
      showToast('تعذر حذف الحساب، حاول إعادة تسجيل الدخول ثم الحذف.', 'error');
      setDeleting(false);
    }
  };

  const pendingIncoming = friendships.filter(
    (f) => f.status === 'pending' && f.addresseeId === profile.id
  );
  const acceptedFriends = friendships.filter((f) => f.status === 'accepted');
  const activeRelations = relationships.filter((r) => r.status === 'active');
  const pendingRelIncoming = relationships.filter(
    (r) => r.status === 'pending' && r.addresseeId === profile.id
  );
  const combinedProfiles = useMemo(
    () => ({ ...friendProfiles, ...relationProfiles }),
    [friendProfiles, relationProfiles]
  );

  const accountDays = useMemo(() => {
    const createdMs = tsMillis(profile.createdAt);
    if (!createdMs) return 1;
    return Math.max(1, Math.floor((Date.now() - createdMs) / 86400000));
  }, [profile.createdAt]);

  useEffect(() => {
    if (!isActive) return;
    let active = true;
    void (async () => {
      try {
        const supSnap = await getDocs(
          query(collection(db, 'profiles', profile.id, 'supporters'), limit(60))
        );
        if (!active) return;
        let total = 0;
        supSnap.docs.forEach((d) => {
          total += Number((d.data() as { totalCoins?: number }).totalCoins) || 0;
        });
        if (total === 0 && !(Number(profile.receivedGiftCoins) > 0)) {
          const ownGiftsSnap = await getDocs(
            query(
              collection(db, 'gifts'),
              where('recipientId', '==', profile.id),
              limit(100)
            )
          );
          if (!active) return;
          ownGiftsSnap.docs.forEach((d) => {
            total += Number((d.data() as { coinCost?: number }).coinCost) || 0;
          });
        }
        setHistoricalReceivedCoins(total);
      } catch {
        // non-blocking fallback
      }
    })();
    return () => {
      active = false;
    };
  }, [profile.id, profile.receivedGiftCoins, isActive]);

  const effectiveReceivedGiftCoins = Math.max(
    Number(profile.receivedGiftCoins) || 0,
    historicalReceivedCoins
  );

  const accountDisplayLevel = useMemo(
    () => computeAccountDisplayLevel(effectiveReceivedGiftCoins, profile.displayLevelOverride),
    [effectiveReceivedGiftCoins, profile.displayLevelOverride]
  );

  const roleLabel =
    profile.role === 'admin' ? 'إدارة' : profile.role === 'moderator' ? 'مشرف' : 'عضو';

  const primaryRelation = useMemo(() => {
    if (activeRelations.length === 0) return null;
    const sorted = [...activeRelations].sort((a, b) => {
      const aIsPartner = a.relationType === 'partner' ? 1 : 0;
      const bIsPartner = b.relationType === 'partner' ? 1 : 0;
      if (bIsPartner !== aIsPartner) return bIsPartner - aIsPartner;
      return (b.interactionPoints || 0) - (a.interactionPoints || 0);
    });
    const top = sorted[0];
    const isReq = top.requesterId === profile.id;
    const partnerId = isReq ? top.addresseeId : top.requesterId;
    const p = combinedProfiles[partnerId];
    return {
      rel: top,
      partnerName: p?.displayName || (isReq ? top.addresseeName : top.requesterName) || 'شريك',
      partnerAvatar: p?.avatarUrl ?? (isReq ? top.addresseeAvatar : top.requesterAvatar),
    };
  }, [activeRelations, combinedProfiles, profile.id]);

  return (
    <div className="relative pb-28 lg:pb-10 min-h-screen bg-[#0B0B0D]">
      <div className="relative z-10 max-w-6xl mx-auto lg:px-6 lg:pt-5">
        <div className="lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start">
          {/* Right / Signature Stage Hero Column */}
          <div className="lg:col-span-5 lg:sticky lg:top-5 space-y-3">
            {/* Stage Banner + Overlapping Rounded Sheet */}
            <section className="relative overflow-hidden lg:rounded-3xl lg:border lg:border-black/[0.06] lg:dark:border-white/[0.08] lg:shadow-[0_18px_46px_rgba(0,0,0,0.34)] bg-white dark:bg-[#0B0B10]">
              <ProfileStageBackdrop
                coverUrl={profile.coverUrl}
                coverFailed={coverFailed}
                onCoverError={() => setCoverFailed(true)}
                alt={profile.displayName}
                heightClass="h-[214px] sm:h-[234px]"
                vipLevel={vip}
              >
                {/* Floating Top Action Row (keeps lower cover seam & CP capsule completely unobstructed) */}
                <div className="relative z-10 flex items-center justify-between gap-2 px-4 pt-[max(0.85rem,env(safe-area-inset-top))]">
                  {/* Right (RTL Start): Settings & Visitors */}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSettingsOpen(true)}
                      aria-label="الإعدادات"
                      className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-black/42 hover:bg-black/62 backdrop-blur-md border border-white/15 flex items-center justify-center text-white active:scale-90 transition-all cursor-pointer"
                    >
                      <Settings className="w-[18px] h-[18px]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setVisitorsOpen(true)}
                      aria-label="من زار حسابي"
                      className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-black/42 hover:bg-black/62 backdrop-blur-md border border-white/15 flex items-center justify-center text-white active:scale-90 transition-all cursor-pointer"
                    >
                      <Eye className="w-[18px] h-[18px]" />
                    </button>
                  </div>

                  {/* Left (RTL End): Cover Upload + Outfit/Wardrobe + Edit ("تعديل") */}
                  <div className="flex items-center gap-1.5 sm:gap-2">
                    <button
                      type="button"
                      onClick={() => setEditOpen(true)}
                      aria-label="تغيير صورة الغلاف"
                      title="تغيير الغلاف"
                      className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-black/42 hover:bg-black/62 backdrop-blur-md border border-white/15 flex items-center justify-center text-[#E8D5A8] active:scale-90 transition-all cursor-pointer"
                    >
                      <Camera className="w-[17px] h-[17px]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setStoreModal('decorations')}
                      aria-label="الطقم والزينة"
                      title="الطقم والزينة"
                      className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-black/42 hover:bg-black/62 backdrop-blur-md border border-white/15 flex items-center justify-center text-white active:scale-90 transition-all cursor-pointer"
                    >
                      <Shirt className="w-[18px] h-[18px]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditOpen(true)}
                      className="min-h-[40px] sm:min-h-[44px] px-3.5 sm:px-4 rounded-full bg-black/42 hover:bg-black/62 backdrop-blur-md border border-white/15 text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>تعديل</span>
                    </button>
                  </div>
                </div>
              </ProfileStageBackdrop>

              {/* Overlapping Rounded Sheet Body */}
              <div className="relative z-10 -mt-7 rounded-t-[28px] bg-white dark:bg-[#0B0B10] px-4 sm:px-5 pt-2 pb-5 space-y-3.5">
                {/* Floating Avatar + Connected Sleek Obsidian CP Partner Capsule */}
                <ProfileAvatarWithCpStrip
                  avatarUrl={profile.avatarUrl}
                  displayName={profile.displayName}
                  frameId={profile.activeFrameId}
                  vipLevel={vip}
                  online
                  onAvatarClick={() =>
                    onOpenUserProfile ? onOpenUserProfile(profile.id) : setEditOpen(true)
                  }
                  primaryRelation={primaryRelation}
                  onRelationClick={() => setFriendsModal('relations')}
                  onAddRelationClick={() => setFriendsModal('relations')}
                  showEmptyCpCta
                />

                {/* Compact 2-Line Identity Lockup: (Name + Royal Role) & (ID · Role · Days · Flag) */}
                <div className="space-y-1.5 pt-0.5">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenUserProfile ? onOpenUserProfile(profile.id) : setEditOpen(true)
                      }
                      className="text-right min-w-0 cursor-pointer"
                    >
                      <VipUsername
                        name={profile.displayName}
                        vipLevel={vip}
                        className="font-display text-[22px] sm:text-2xl font-black leading-tight"
                      />
                    </button>

                    {profile.staffBadgeId && profile.staffBadgeId !== 'none' && (
                      <StaffProfileBanner
                        badgeId={profile.staffBadgeId}
                        customTitle={profile.staffBadgeTitle}
                        variant="pill"
                      />
                    )}
                  </div>

                  <ProfileMetaStrip
                    accountDays={accountDays}
                    roleLabel={roleLabel}
                    vipLevel={vip}
                    leadingSlot={
                      <PublicIdBadge
                        publicId={profile.publicId}
                        styleId={profile.publicIdStyle}
                        size="sm"
                        showCopy
                        bare
                        onClick={() => void copyId()}
                      />
                    }
                    onClick={() =>
                      onOpenUserProfile ? onOpenUserProfile(profile.id) : setEditOpen(true)
                    }
                  />

                  {profile.bio && (
                    <p className="text-[13px] text-[#4B4F5E] dark:text-white/65 line-clamp-2 leading-relaxed pt-1">
                      {profile.bio}
                    </p>
                  )}
                </div>

                {/* Unified Prestige Showcase Card: VIP + Level Crests + Integrated Progress */}
                <ProfileJewelBadgesRow
                  vipLevel={vip}
                  displayLevel={accountDisplayLevel}
                  vipProgressPct={vipProgressPct}
                  nextVipLevel={nextVip?.level ?? null}
                  pointsRemaining={nextVip ? Math.max(0, nextVip.totalPoints - points) : null}
                  onVipClick={() => setVipOpen(true)}
                  onLevelClick={() =>
                    showToast(
                      `مستوى الهدايا المستلمة LV.${accountDisplayLevel} · إجمالي الهدايا: ${formatNum(effectiveReceivedGiftCoins)} عملة`,
                      'gold'
                    )
                  }
                  onProgressClick={() => setVipOpen(true)}
                />

                {/* Structured Honors & Medals Card */}
                <ProfileHonorsMedalRow
                  vipLevel={vip}
                  relationsCount={activeRelations.length}
                  hasActiveSub={Boolean(activeSubPlan)}
                  hasCustomFrame={Boolean(profile.activeFrameId && profile.activeFrameId !== 'none')}
                  onClick={() => setStoreModal('decorations')}
                />

                <div
                  aria-hidden="true"
                  className="h-px bg-black/[0.05] dark:bg-white/[0.06]"
                />

                {/* Borderless Wallet Quick Strip */}
                <div className="flex items-center justify-between gap-3 pt-0.5">
                  <button
                    type="button"
                    onClick={() => setWalletOpen(true)}
                    className="flex items-center gap-3 text-right cursor-pointer min-w-0 group"
                  >
                    <span className="w-10 h-10 rounded-full bg-[#E8D5A8]/[0.14] dark:bg-[#E8D5A8]/[0.1] border border-[#E8D5A8]/20 text-[#92400E] dark:text-[#E8D5A8] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                      <Coins className="w-5 h-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="font-display text-[22px] font-black tracking-[-0.02em] text-[#15161D] dark:text-white tabular-nums leading-none">
                        {formatNum(wallet?.balance ?? 0)}
                      </p>
                      <p className="text-[11px] font-medium text-[#5C6070] dark:text-white/50 truncate mt-1">
                        {activeSubPlan
                          ? `اشتراك ${activeSubPlan.name} نشط`
                          : 'الرصيد المتاح · اضغط للشحن'}
                      </p>
                    </div>
                  </button>
                  <GoldButton size="sm" onClick={() => setWalletOpen(true)}>
                    شحن
                  </GoldButton>
                </div>
              </div>
            </section>

            {/* Seamless Smoked-Glass Showcase Surface: طقم + المنشورات + العلاقة */}
            <section className="mx-3.5 lg:mx-0 rounded-[26px] bg-black/[0.025] dark:bg-white/[0.03] dark:backdrop-blur-xl px-4 py-5 space-y-5">
              {/* طقم والزينة Row with Live Equipped Preview */}
              <ProfileOutfitShowcaseRow
                activeFrameId={profile.activeFrameId}
                activeEntryEffectId={profile.activeEntryEffectId}
                publicIdStyle={profile.publicIdStyle}
                vipLevel={vip}
                onClick={() => setStoreModal('decorations')}
              />

              <div aria-hidden="true" className="h-px bg-black/[0.05] dark:bg-white/[0.055]" />

              {/* المنشورات (3-Column Magazine Preview Strip) */}
              <ProfileMomentsPreviewStrip
                moments={myMoments}
                totalCount={myMoments.length}
                onOpenAll={() => setMyMomentsOpen(true)}
                emptyHint="انشر لحظتك الأولى لتظهر هنا في معرض منشوراتك"
              />

              <div aria-hidden="true" className="h-px bg-black/[0.05] dark:bg-white/[0.055]" />

              {/* العلاقة Row + Mini Active Partners Showcase */}
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => setFriendsModal('relations')}
                  className="w-full min-h-[36px] flex items-center justify-between gap-2 text-right cursor-pointer group"
                >
                  <span className="text-[15px] font-extrabold tracking-tight text-[#15161D] dark:text-white">العلاقة</span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#7A7E8F] dark:text-white/50 group-hover:text-[#F472B6] tabular-nums transition-colors">
                    <span>{formatNum(activeRelations.length)}</span>
                    <ChevronLeft className="w-4 h-4 opacity-60 group-hover:opacity-100 group-hover:-translate-x-0.5 transition-transform" />
                  </span>
                </button>

                {activeRelations.length > 0 && (
                  <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-0.5">
                    {activeRelations.slice(0, 6).map((rel) => {
                      const isReq = rel.requesterId === profile.id;
                      const pid = isReq ? rel.addresseeId : rel.requesterId;
                      const p = combinedProfiles[pid];
                      const pName = p?.displayName || (isReq ? rel.addresseeName : rel.requesterName) || 'عضو';
                      const pAvatar = p?.avatarUrl ?? (isReq ? rel.addresseeAvatar : rel.requesterAvatar);
                      const relLvl = relationLevelProgress(rel.interactionPoints).level;
                      const ks = getKeepsakeById(rel.keepsakeId);
                      const ksIcon =
                        ks.category === 'ring'
                          ? '💍'
                          : ks.category === 'flower'
                            ? '🌹'
                            : ks.category === 'watch'
                              ? '⌚'
                              : ks.category === 'bag'
                                ? '👜'
                                : '💝';
                      return (
                        <button
                          key={rel.id}
                          type="button"
                          onClick={() => setFriendsModal('relations')}
                          className="flex-none w-[66px] flex flex-col items-center gap-1.5 cursor-pointer active:scale-95 transition-transform"
                        >
                          <div className="relative">
                            <GoldAvatar url={pAvatar} name={pName} size="sm" frameId={p?.activeFrameId} />
                            <span className="absolute -bottom-0.5 -left-0.5 w-5 h-5 rounded-full bg-white dark:bg-[#14141D] flex items-center justify-center text-[10px] shadow-sm">
                              {ksIcon}
                            </span>
                          </div>
                          <span className="text-[10.5px] font-semibold text-[#15161D] dark:text-white/90 truncate w-full text-center">
                            {pName}
                          </span>
                          <span className="text-[9.5px] font-bold text-[#EC4899] dark:text-[#F9A8D4]/90 tabular-nums leading-none">
                            L{relLvl}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>

            {/* Borderless Smoked-Glass Club & Quick Shortcut Tiles */}
            <div className="px-3.5 lg:px-0 space-y-2.5">
              <button
                type="button"
                onClick={() => setClubsOpen(true)}
                className="group w-full rounded-[22px] bg-black/[0.03] dark:bg-white/[0.035] dark:backdrop-blur-md hover:bg-black/[0.05] dark:hover:bg-white/[0.06] px-4 py-3.5 flex items-center justify-between gap-3 cursor-pointer active:scale-[0.985] transition-all"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-[14px] bg-gradient-to-br from-[#F5B82E] via-[#E5A01D] to-[#C26A06] flex items-center justify-center text-black font-black text-xs shrink-0 shadow-[0_6px_16px_rgba(245,184,46,0.18)]">
                    {featuredClub?.tag || 'KSA'}
                  </div>
                  <div className="text-right min-w-0">
                    <p className="font-bold text-[14px] tracking-tight text-[#15161D] dark:text-white truncate">
                      {featuredClub?.name || 'قبيلة ونادي FFF'}
                    </p>
                    <p className="text-[11px] font-medium text-[#5C6070] dark:text-white/50 truncate mt-0.5 tabular-nums">
                      {featuredClub
                        ? `رتبة R4 · ${featuredClub.memberCount} عضو`
                        : 'انضم لنادي أو أنشئ قبيلتك الخاصة'}
                    </p>
                  </div>
                </div>
                <ChevronLeft className="w-4 h-4 text-[#8C90A0] dark:text-white/45 group-hover:text-[#0D9488] dark:group-hover:text-[#2DD4BF] group-hover:-translate-x-0.5 transition-all shrink-0" />
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setCheckInOpen(true)}
                  className="group min-h-[58px] rounded-[20px] bg-black/[0.03] dark:bg-white/[0.035] dark:backdrop-blur-md hover:bg-black/[0.05] dark:hover:bg-white/[0.06] px-3.5 py-3 flex items-center justify-between gap-2 cursor-pointer active:scale-[0.98] transition-all"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-9 h-9 rounded-full bg-[#F5B82E]/[0.13] text-[#B47709] dark:text-[#F5B82E] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                      <Gift className="w-4 h-4" />
                    </span>
                    <div className="text-right min-w-0">
                      <span className="text-[12.5px] font-bold tracking-tight text-[#15161D] dark:text-white block truncate">
                        المكافآت
                      </span>
                      <span className="text-[10px] font-medium text-[#0F766E] dark:text-[#2DD4BF]/85">الحضور اليومي</span>
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setLeaderboardOpen(true)}
                  className="group min-h-[58px] rounded-[20px] bg-black/[0.03] dark:bg-white/[0.035] dark:backdrop-blur-md hover:bg-black/[0.05] dark:hover:bg-white/[0.06] px-3.5 py-3 flex items-center justify-between gap-2 cursor-pointer active:scale-[0.98] transition-all"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-9 h-9 rounded-full bg-[#0D9488]/[0.12] dark:bg-[#2DD4BF]/[0.13] text-[#0D9488] dark:text-[#2DD4BF] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                      <Trophy className="w-4 h-4" />
                    </span>
                    <div className="text-right min-w-0">
                      <span className="text-[12.5px] font-bold tracking-tight text-[#15161D] dark:text-white block truncate">
                        المتصدرون
                      </span>
                      <span className="text-[10px] font-medium text-[#5C6070] dark:text-white/50">أعلى الترتيب</span>
                    </div>
                  </div>
                  <ChevronLeft className="w-4 h-4 text-[#8C90A0] dark:text-white/45 group-hover:text-[#0D9488] dark:group-hover:text-[#2DD4BF] group-hover:-translate-x-0.5 transition-all shrink-0" />
                </button>
              </div>
            </div>
          </div>

          {/* Left / Menus Workspace Column */}
          <div className="lg:col-span-7 px-3.5 lg:px-0 pt-3 lg:pt-0 space-y-4">
            {canManageApp && (
              <MenuGroup label="صلاحيات الإدارة">
                <MenuListItem
                  icon={<ShieldCheck className="w-5 h-5" />}
                  iconClass="text-[#F5B82E]"
                  iconBgClass="bg-[#F5B82E]/15"
                  title="لوحة تحكم الإدارة (الأدمن)"
                  subtitle="تعديل VIP للأعضاء (V0–V24)، الصلاحيات، البلاغات، والغرف"
                  rightBadge={
                    <span className="px-2 py-0.5 rounded-lg bg-[#F5B82E]/15 border border-[#F5B82E]/35 text-[#F5B82E] text-[10px] font-black">
                      ADMIN
                    </span>
                  }
                  onClick={() => setAdminOpen(true)}
                />
              </MenuGroup>
            )}

            {/* Group 1: الحساب والمزايا */}
            <MenuGroup label="المحفظة والمظهر">
              <MenuListItem
                icon={<Wallet className="w-5 h-5" />}
                iconClass="text-[#F5B82E]"
                iconBgClass="bg-[#F5B82E]/12"
                title="محفظتي"
                subtitle="الشحن وسجل العمليات المالية"
                rightBadge={
                  <span className="text-xs font-extrabold text-[#F5B82E] tabular-nums">
                    {formatNum(wallet?.balance ?? 0)}
                  </span>
                }
                onClick={() => setWalletOpen(true)}
              />
              <MenuListItem
                icon={<Star className="w-5 h-5" />}
                iconClass="text-[#2DD4BF]"
                iconBgClass="bg-[#2DD4BF]/12"
                title="الاشتراك الشهري"
                subtitle={activeSubPlan ? `مفعّل: ${activeSubPlan.name}` : 'باقات باس وبلس وماكس'}
                onClick={() => setSubOpen(true)}
              />
              <MenuListItem
                icon={<Crown className="w-5 h-5" />}
                iconClass="text-[#F5B82E]"
                iconBgClass="bg-[#F5B82E]/12"
                title="VIP"
                subtitle="المزايا والجدول الكامل (1–24)"
                rightBadge={
                  <span className="text-xs font-extrabold text-[#9A9AA6] tabular-nums">
                    V{vip}
                  </span>
                }
                onClick={() => setVipOpen(true)}
              />
              <MenuListItem
                icon={<ShoppingBag className="w-5 h-5" />}
                iconClass="text-[#4FC3FF]"
                iconBgClass="bg-[#4FC3FF]/12"
                title="المتجر"
                subtitle="تأثيرات الدخول والموجات"
                onClick={() => setStoreModal('store')}
              />
              <MenuListItem
                icon={<Heart className="w-5 h-5" />}
                iconClass="text-[#F472B6]"
                iconBgClass="bg-[#EC4899]/12"
                title="متجر التذكارات"
                subtitle="حقائب، زهور، خواتم، وساعات العلاقات"
                onClick={() => setStoreModal('keepsakes')}
              />
              <MenuListItem
                icon={<Sparkles className="w-5 h-5" />}
                iconClass="text-[#C084FC]"
                iconBgClass="bg-[#C084FC]/12"
                title="الزينة"
                subtitle="إدارة مقتنياتك وتفعيلها"
                onClick={() => setStoreModal('decorations')}
              />
            </MenuGroup>

            {/* Group 2: المجتمع والتواصل */}
            <MenuGroup label="المجتمع والأصدقاء">
              <MenuListItem
                icon={<Eye className="w-5 h-5" />}
                iconClass="text-[#4FC3FF]"
                iconBgClass="bg-[#4FC3FF]/12"
                title="من زار حسابي"
                onClick={() => setVisitorsOpen(true)}
              />
              <MenuListItem
                icon={<Zap className="w-5 h-5" />}
                iconClass="text-[#F5B82E]"
                iconBgClass="bg-[#F5B82E]/12"
                title="لحظاتي"
                onClick={() => setMyMomentsOpen(true)}
              />
              <MenuListItem
                icon={<Users className="w-5 h-5" />}
                iconClass="text-[#2DD4BF]"
                iconBgClass="bg-[#2DD4BF]/12"
                title="الأصدقاء"
                rightBadge={
                  <span className="text-xs font-extrabold text-[#9A9AA6] tabular-nums">
                    {acceptedFriends.length}
                  </span>
                }
                onClick={() => setFriendsModal('friends')}
              />
              <MenuListItem
                icon={<Heart className="w-5 h-5" />}
                iconClass="text-[#FB7185]"
                iconBgClass="bg-[#FB7185]/12"
                title="العلاقات والتذكارات"
                subtitle="بطاقات الشريك، الأصدقاء، والمكافآت"
                rightBadge={
                  pendingRelIncoming.length > 0 ? (
                    <span className="px-2 py-0.5 rounded-full bg-[#EC4899] text-white text-[11px] font-black tabular-nums">
                      {pendingRelIncoming.length}
                    </span>
                  ) : activeRelations.length > 0 ? (
                    <span className="text-xs font-extrabold text-[#F472B6] tabular-nums">
                      {activeRelations.length}
                    </span>
                  ) : undefined
                }
                onClick={() => setFriendsModal('relations')}
              />
              <MenuListItem
                icon={<Mail className="w-5 h-5" />}
                iconClass="text-[#F5B82E]"
                iconBgClass="bg-[#F5B82E]/12"
                title="الدعوات"
                rightBadge={
                  pendingIncoming.length > 0 ? (
                    <span className="px-2 py-0.5 rounded-full bg-[#E5484D] text-white text-[11px] font-black tabular-nums">
                      {pendingIncoming.length}
                    </span>
                  ) : undefined
                }
                onClick={() => setFriendsModal('invitations')}
              />
              <MenuListItem
                icon={<UserPlus className="w-5 h-5" />}
                iconClass="text-[#2DD4BF]"
                iconBgClass="bg-[#2DD4BF]/12"
                title="دعوة الأصدقاء"
                onClick={() => setInviteShareOpen(true)}
              />
            </MenuGroup>

            {/* Group 3: الإعدادات، المساعدة، حول */}
            <MenuGroup label="النظام والدعم">
              <MenuListItem
                icon={<Settings className="w-5 h-5" />}
                iconClass="text-[#9A9AA6]"
                iconBgClass="bg-white/[0.06]"
                title="الإعدادات"
                subtitle="المظهر، الخصوصية، التنبيهات، وأدوات الشبكة"
                onClick={() => setSettingsOpen(true)}
              />
              <PWAInstallButton variant="menuItem" />
              <MenuListItem
                icon={<HelpCircle className="w-5 h-5" />}
                iconClass="text-[#4FC3FF]"
                iconBgClass="bg-[#4FC3FF]/12"
                title="المساعدة"
                onClick={() => setHelpOpen(true)}
              />
              <MenuListItem
                icon={<Info className="w-5 h-5" />}
                iconClass="text-[#9A9AA6]"
                iconBgClass="bg-white/[0.06]"
                title="حول التطبيق"
                onClick={() => setAboutOpen(true)}
              />
            </MenuGroup>

            <p className="text-center text-xs font-bold text-[#5E5E6A] pt-1 pb-2">FFF</p>
          </div>
        </div>
      </div>

      {/* Wallet / Sub / VIP / Store Push Views */}
      <WalletModal
        open={walletOpen}
        onClose={() => setWalletOpen(false)}
        profile={profile}
        wallet={wallet}
        onOpenSubscription={() => setSubOpen(true)}
        onOpenLegal={(k) => setLegalModal(k)}
        onOpenVip={() => setVipOpen(true)}
        onOpenStore={() => setStoreModal('store')}
      />
      <SubscriptionModal
        open={subOpen}
        onClose={() => setSubOpen(false)}
        profile={profile}
        wallet={wallet}
      />
      <VipModal
        open={vipOpen}
        onClose={() => setVipOpen(false)}
        profile={profile}
        onOpenWallet={() => setWalletOpen(true)}
      />
      {storeModal && (
        <StoreDecorationsModal
          open={Boolean(storeModal)}
          onClose={() => setStoreModal(null)}
          initialTab={storeModal}
          profile={profile}
          wallet={wallet}
          onOpenVip={() => setVipOpen(true)}
          onOpenWallet={() => setWalletOpen(true)}
        />
      )}
      <DailyCheckInModal open={checkInOpen} onClose={() => setCheckInOpen(false)} profile={profile} />
      <ClubsModal open={clubsOpen} onClose={() => setClubsOpen(false)} profile={profile} />
      <LeaderboardModal open={leaderboardOpen} onClose={() => setLeaderboardOpen(false)} />
      {canManageApp && (
        <AdminPanelModal
          open={adminOpen}
          onClose={() => setAdminOpen(false)}
          actor={profile}
          onOpenUserProfile={onOpenUserProfile}
        />
      )}

      {/* Full Moments Overlay */}
      {myMomentsOpen && (
        <div className="fixed inset-0 z-50 bg-[#0B0B0E] overflow-y-auto">
          <MomentsView
            profile={profile}
            blockedIds={blockedIds}
            onOpenUserProfile={(uid) => {
              setMyMomentsOpen(false);
              onOpenUserProfile?.(uid);
            }}
            onOpenConversation={(cid, pname) => {
              setMyMomentsOpen(false);
              onOpenConversation(cid, pname);
            }}
            onBack={() => setMyMomentsOpen(false)}
          />
        </div>
      )}

      {/* Modular Push Sub-Views */}
      <EditProfileModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        profile={profile}
        onSave={handleSaveProfile}
      />

      <VisitorsSubView
        open={visitorsOpen}
        onClose={() => setVisitorsOpen(false)}
        visitors={visitors}
        onOpenUserProfile={onOpenUserProfile}
      />

      <FriendsRelationsSubView
        mode={friendsModal}
        onChangeMode={setFriendsModal}
        profile={profile}
        friendships={friendships}
        friendProfiles={combinedProfiles}
        relationships={relationships}
        onOpenConversation={onOpenConversation}
        onOpenUserProfile={onOpenUserProfile}
        onOpenAddFriend={() => {
          setAddFriendOpen(true);
          void handleSearchNewFriends();
        }}
        onOpenKeepsakesStore={() => {
          setFriendsModal(null);
          setStoreModal('keepsakes');
        }}
      />

      <AddFriendSheet
        open={addFriendOpen}
        onClose={() => setAddFriendOpen(false)}
        profile={profile}
        friendships={friendships}
        searchTerm={addSearch}
        onChangeSearch={setAddSearch}
        onSubmitSearch={handleSearchNewFriends}
        searching={searchingFriends}
        results={searchResults}
        onOpenUserProfile={onOpenUserProfile}
      />

      <InviteShareSheet
        open={inviteShareOpen}
        onClose={() => setInviteShareOpen(false)}
        publicId={profile.publicId}
      />

      <SettingsSubView
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        profile={profile}
        blockedList={blockedList}
        generalSoundOn={generalSoundOn}
        onToggleSound={(next) => {
          setGeneralSoundOn(next);
          localStorage.setItem(`fff_sound_${profile.id}`, next ? 'on' : 'off');
        }}
        notifEnabled={notifEnabled}
        onToggleNotif={(next) => {
          setNotifEnabled(next);
          localStorage.setItem(`fff_notif_${profile.id}`, next ? 'on' : 'off');
        }}
        phoneValue={phoneValue}
        onSavePhone={(nextPhone) => {
          setPhoneValue(nextPhone);
          localStorage.setItem(`fff_phone_${profile.id}`, nextPhone);
        }}
        pingResult={pingResult}
        testingPing={testingPing}
        onRunPingTest={handleRunPingTest}
        onOpenEditProfile={() => setEditOpen(true)}
        onOpenSubscription={() => setSubOpen(true)}
      />

      <HelpSubView open={helpOpen} onClose={() => setHelpOpen(false)} />

      <AboutSubView
        open={aboutOpen}
        onClose={() => setAboutOpen(false)}
        onRequestDeleteAccount={() => {
          setAboutOpen(false);
          setDeleteConfirmOpen(true);
        }}
      />

      {/* Legal Modal */}
      <BottomSheetModal
        open={Boolean(legalModal)}
        onClose={() => setLegalModal(null)}
        title={legalModal === 'privacy' ? 'سياسة الخصوصية' : 'شروط الاستخدام'}
        footer={
          <SecondaryButton variant="neutral" className="w-full" onClick={() => setLegalModal(null)}>
            إغلاق
          </SecondaryButton>
        }
      >
        <div className="space-y-3 text-sm text-[#F7F3E8]/90 leading-relaxed">
          {legalModal === 'privacy' ? (
            <>
              <p>
                يحترم تطبيق <strong>FFF</strong> خصوصيتك بالكامل. يتم استخدام حساب Google
                للمصادقة فقط ولا يتم عرض بريدك الإلكتروني للآخرين في الملف العام.
              </p>
              <p>
                يمكنك في أي وقت حظر المستخدمين أو حذف حسابك نهائياً من قائمة الإعدادات لإزالة
                ملفك وغرفتك ومقتنياتك.
              </p>
            </>
          ) : (
            <>
              <p>
                يلتزم أعضاء <strong>FFF</strong> بالاحترام المتبادل داخل الغرف الصوتية واللحظات
                والمحادثات الخاصة.
              </p>
              <p>
                يُمنع منعاً باتاً التحرش أو نشر المحتوى المخالف، ويحق لمشرفي الغرف كتم أو طرد أو
                حظر أي مخالف مع إمكانية التبليغ الفوري.
              </p>
            </>
          )}
        </div>
      </BottomSheetModal>

      {/* Delete Account Confirmation Modal */}
      <ConfirmDialogModal
        open={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        title="حذف الحساب نهائياً"
        message="سيتم حذف حسابك وغرفتك الشخصية وبياناتك ولا يمكن التراجع عن هذا الإجراء. هل أنت متأكد؟"
        confirmLabel="احذف نهائياً"
        cancelLabel="إلغاء"
        tone="danger"
        loading={deleting}
        onConfirm={() => void handleDeleteAccount()}
      />
    </div>
  );
};
