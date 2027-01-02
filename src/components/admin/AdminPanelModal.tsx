import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  DocumentData,
  QueryDocumentSnapshot,
  collection,
  doc,
  getCountFromServer,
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
  AlertTriangle,
  CheckCircle2,
  Copy,
  Crown,
  ExternalLink,
  Flag,
  History,
  KeyRound,
  Lock,
  Megaphone,
  Pin,
  Power,
  PowerOff,
  Radio,
  RefreshCw,
  Shield,
  ShieldCheck,
  Trash2,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { OperationType, db } from '../../firebase';
import {
  STARTER_ROOM_IDS,
  adminDeleteRoom,
  adminGrantCoins,
  adminSetAllRoomsActive,
  adminSetUserDisplayLevel,
  adminSetUserRole,
  adminSetUserStaffBadge,
  adminSetUserVip,
  adminToggleUserBan,
  adminUpdatePublicIdSettings,
  adminUpdateReportStatus,
  adminUpdateRoomFlags,
  adminUpdateUserPublicId,
  subscribePublicIdSettings,
  subscribeSecurityConfig,
} from '../../services/firestoreService';
import {
  AdminAuditLog,
  DEFAULT_PUBLIC_ID_LENGTH,
  DEFAULT_SECURITY_CONFIG,
  PUBLIC_ID_LENGTH_OPTIONS,
  PUBLIC_ID_STYLES,
  PublicIdLength,
  PublicIdSettings,
  PublicIdStyleId,
  SecurityConfig,
  StaffBadgeId,
  UserProfile,
  UserReport,
  VIP_LEVELS,
  VoiceRoom,
  WarningCategory,
  formatNum,
  formatPublicId,
  formatShortRoomId,
  formatTimeAgo,
  generateRandomPublicId,
  matchesPublicIdQuery,
  normalizeAsciiDigits,
  resolvePublicIdStyle,
  resolveStaffBadge,
  tsMillis,
  validatePublicIdInput,
  vipLevelFor,
} from '../../types/app';
import {
  ConfirmDialogModal,
  GoldButton,
  PublicIdBadge,
  SecondaryButton,
  useToast,
} from '../ui/LuxUI';
import { QuickAdminControlsSheet, QuickAdminMode } from './QuickAdminControlsSheet';
import { AdminSecurityTab } from './AdminSecurityTab';
import { IssueWarningSheet } from './IssueWarningSheet';
import { AdminOverviewTab } from './AdminOverviewTab';
import { AdminMemberEditorModal } from './AdminMemberEditorModal';
import {
  ADMIN_NAV_GROUPS,
  ADMIN_PAGE_SIZE,
  AdminDashboardMember,
  AdminDashboardStats,
  AdminEmptyState,
  AdminFilterBar,
  AdminMemberStatus,
  AdminSearchInput,
  AdminSkeletonRows,
  ConfirmState,
  FLAT_ADMIN_TABS,
  LogFilterId,
  MemberFilterId,
  REASON_LABELS,
  REPORT_STATUS_META,
  ROLE_META,
  ReportFilterId,
  RoomFilterId,
  TabId,
  memberFilters,
  numberFormat,
  safeReportFirestoreError,
  statusLabels,
  statusTextClass,
} from './adminShared';

export type { AdminDashboardMember, AdminDashboardStats, AdminMemberStatus };

export interface AdminPanelModalProps {
  open: boolean;
  onClose: () => void;
  actor: UserProfile;
  onOpenUserProfile?: (userId: string) => void;
}

export const AdminPanelModal: React.FC<AdminPanelModalProps> = ({
  open,
  onClose,
  actor,
  onOpenUserProfile,
}) => {
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [memberFilter, setMemberFilter] = useState<MemberFilterId>('all');
  const [memberSearch, setMemberSearch] = useState('');

  const [liveUsers, setLiveUsers] = useState<UserProfile[]>([]);
  const [olderUsers, setOlderUsers] = useState<UserProfile[]>([]);
  const [searchedUsers, setSearchedUsers] = useState<UserProfile[]>([]);
  const [hasMoreUsers, setHasMoreUsers] = useState(false);
  const [loadingMoreUsers, setLoadingMoreUsers] = useState(false);
  const usersCursorRef = useRef<QueryDocumentSnapshot<DocumentData> | null>(null);
  const usersPaginatedRef = useRef(false);

  const [liveReports, setLiveReports] = useState<UserReport[]>([]);
  const [olderReports, setOlderReports] = useState<UserReport[]>([]);
  const [hasMoreReports, setHasMoreReports] = useState(false);
  const [loadingMoreReports, setLoadingMoreReports] = useState(false);
  const reportsCursorRef = useRef<QueryDocumentSnapshot<DocumentData> | null>(null);
  const reportsPaginatedRef = useRef(false);

  const [liveRooms, setLiveRooms] = useState<VoiceRoom[]>([]);
  const [olderRooms, setOlderRooms] = useState<VoiceRoom[]>([]);
  const [hasMoreRooms, setHasMoreRooms] = useState(false);
  const [loadingMoreRooms, setLoadingMoreRooms] = useState(false);
  const roomsCursorRef = useRef<QueryDocumentSnapshot<DocumentData> | null>(null);
  const roomsPaginatedRef = useRef(false);

  const [liveLogs, setLiveLogs] = useState<AdminAuditLog[]>([]);
  const [olderLogs, setOlderLogs] = useState<AdminAuditLog[]>([]);
  const [hasMoreLogs, setHasMoreLogs] = useState(false);
  const [loadingMoreLogs, setLoadingMoreLogs] = useState(false);
  const logsCursorRef = useRef<QueryDocumentSnapshot<DocumentData> | null>(null);
  const logsPaginatedRef = useRef(false);

  const [kpiCounts, setKpiCounts] = useState<AdminDashboardStats | null>(null);
  const [statsRefreshTick, setStatsRefreshTick] = useState(0);
  const [refreshingStats, setRefreshingStats] = useState(false);

  const [extraUsersMap, setExtraUsersMap] = useState<Record<string, UserProfile>>({});
  const requestedProfileIdsRef = useRef<Set<string>>(new Set());
  const walletReqIdRef = useRef(0);
  const lastSyncedUserRef = useRef<UserProfile | null>(null);

  const [loadingState, setLoadingState] = useState({
    users: true,
    reports: true,
    rooms: true,
    logs: true,
  });

  // Tab search & filters
  const [reportFilter, setReportFilter] = useState<ReportFilterId>('pending');
  const [reportSearch, setReportSearch] = useState('');
  const [roomFilter, setRoomFilter] = useState<RoomFilterId>('all');
  const [roomSearch, setRoomSearch] = useState('');
  const [logFilter, setLogFilter] = useState<LogFilterId>('all');
  const [logSearch, setLogSearch] = useState('');

  // Target member editor state
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [selectedVipLevel, setSelectedVipLevel] = useState<number>(0);
  const [customPointsInput, setCustomPointsInput] = useState<string>('0');
  const [selectedDisplayLevelOverride, setSelectedDisplayLevelOverride] = useState<number>(0);
  const [selectedRole, setSelectedRole] = useState<UserProfile['role']>('member');
  const [targetBalance, setTargetBalance] = useState<number | null>(null);
  const [balanceStatus, setBalanceStatus] = useState<'loading' | 'ready' | 'missing'>('loading');
  const [customCoinsDelta, setCustomCoinsDelta] = useState<string>('50000');
  const [customPublicIdInput, setCustomPublicIdInput] = useState<string>('');
  const [selectedPublicIdLength, setSelectedPublicIdLength] = useState<PublicIdLength | 'custom'>(
    DEFAULT_PUBLIC_ID_LENGTH
  );
  const [selectedPublicIdStyle, setSelectedPublicIdStyle] = useState<PublicIdStyleId>('default');
  const [selectedStaffBadgeId, setSelectedStaffBadgeId] = useState<StaffBadgeId>('none');
  const [customStaffBadgeTitle, setCustomStaffBadgeTitle] = useState<string>('');
  const [staffPreviewVariant, setStaffPreviewVariant] = useState<'banner' | 'compact' | 'pill'>('compact');
  const [publicIdServerError, setPublicIdServerError] = useState<string>('');

  // Global publicId settings state
  const [publicIdSettings, setPublicIdSettings] = useState<PublicIdSettings>({
    defaultLength: DEFAULT_PUBLIC_ID_LENGTH,
    defaultStyle: 'default',
    updatedBy: '',
  });
  const [draftDefaultLength, setDraftDefaultLength] = useState<PublicIdLength>(
    DEFAULT_PUBLIC_ID_LENGTH
  );
  const [draftDefaultStyle, setDraftDefaultStyle] = useState<PublicIdStyleId>('default');
  const [savingIdSettings, setSavingIdSettings] = useState(false);

  // Busy & confirmation states
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [busyReportId, setBusyReportId] = useState<string | null>(null);
  const [busyRoomId, setBusyRoomId] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [quickSheetOpen, setQuickSheetOpen] = useState(false);
  const [quickSheetMode, setQuickSheetMode] = useState<QuickAdminMode>('broadcast');
  const [securityConfig, setSecurityConfig] = useState<SecurityConfig>(DEFAULT_SECURITY_CONFIG);
  const [warningTarget, setWarningTarget] = useState<{
    user: UserProfile;
    initialCategory?: WarningCategory;
    initialReason?: string;
  } | null>(null);

  const { showToast } = useToast();

  // Merged deduplicated lists
  const users = useMemo(() => {
    const map = new Map<string, UserProfile>();
    for (const u of liveUsers) map.set(u.id, u);
    for (const u of olderUsers) {
      if (!map.has(u.id)) map.set(u.id, u);
    }
    for (const u of searchedUsers) {
      if (!map.has(u.id)) map.set(u.id, u);
    }
    const list = Array.from(map.values());
    list.sort((a, b) => (b.vipPoints || 0) - (a.vipPoints || 0) || a.publicId - b.publicId);
    return list;
  }, [liveUsers, olderUsers, searchedUsers]);

  const reports = useMemo(() => {
    const map = new Map<string, UserReport>();
    for (const r of liveReports) map.set(r.id, r);
    for (const r of olderReports) {
      if (!map.has(r.id)) map.set(r.id, r);
    }
    return Array.from(map.values()).sort((a, b) => tsMillis(b.createdAt) - tsMillis(a.createdAt));
  }, [liveReports, olderReports]);

  const rooms = useMemo(() => {
    const map = new Map<string, VoiceRoom>();
    for (const r of liveRooms) map.set(r.id, r);
    for (const r of olderRooms) {
      if (!map.has(r.id)) map.set(r.id, r);
    }
    return Array.from(map.values()).sort(
      (a, b) =>
        Number(b.isFeatured) - Number(a.isFeatured) || (b.memberCount || 0) - (a.memberCount || 0)
    );
  }, [liveRooms, olderRooms]);

  const logs = useMemo(() => {
    const map = new Map<string, AdminAuditLog>();
    for (const l of liveLogs) map.set(l.id, l);
    for (const l of olderLogs) {
      if (!map.has(l.id)) map.set(l.id, l);
    }
    return Array.from(map.values()).sort((a, b) => tsMillis(b.createdAt) - tsMillis(a.createdAt));
  }, [liveLogs, olderLogs]);

  // Escape key to close
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !editingUser && !confirmState && !quickSheetOpen && !warningTarget) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose, editingUser, confirmState, quickSheetOpen, warningTarget]);

  useEffect(() => {
    if (!open) return;
    return subscribeSecurityConfig((cfg) => setSecurityConfig(cfg));
  }, [open]);

  // Global publicId settings listener + reset paginated state on close
  useEffect(() => {
    if (!open) {
      requestedProfileIdsRef.current.clear();
      usersCursorRef.current = null;
      usersPaginatedRef.current = false;
      reportsCursorRef.current = null;
      reportsPaginatedRef.current = false;
      roomsCursorRef.current = null;
      roomsPaginatedRef.current = false;
      logsCursorRef.current = null;
      logsPaginatedRef.current = false;
      setOlderUsers([]);
      setSearchedUsers([]);
      setOlderReports([]);
      setOlderRooms([]);
      setOlderLogs([]);
      return;
    }

    return subscribePublicIdSettings((cfg) => {
      setPublicIdSettings(cfg);
      setDraftDefaultLength(cfg.defaultLength);
      setDraftDefaultStyle(cfg.defaultStyle);
    });
  }, [open]);

  // Lightweight KPI count aggregation
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setRefreshingStats(true);
    void Promise.allSettled([
      getCountFromServer(collection(db, 'profiles')),
      getCountFromServer(
        query(collection(db, 'profiles'), where('vipPoints', '>=', VIP_LEVELS[0].totalPoints))
      ),
      getCountFromServer(
        query(collection(db, 'userReports'), where('status', 'in', ['open', 'reviewing']))
      ),
      getCountFromServer(query(collection(db, 'voiceRooms'), where('isActive', '==', true))),
    ]).then(([membersRes, vipRes, reportsRes, roomsRes]) => {
      if (cancelled) return;
      setKpiCounts((prev) => ({
        members:
          membersRes.status === 'fulfilled' ? membersRes.value.data().count : prev?.members ?? 0,
        vip: vipRes.status === 'fulfilled' ? vipRes.value.data().count : prev?.vip ?? 0,
        reports:
          reportsRes.status === 'fulfilled' ? reportsRes.value.data().count : prev?.reports ?? 0,
        activeRooms:
          roomsRes.status === 'fulfilled' ? roomsRes.value.data().count : prev?.activeRooms ?? 0,
      }));
      setRefreshingStats(false);
    });
    return () => {
      cancelled = true;
    };
  }, [open, statsRefreshTick]);

  // Active-tab-only Firestore listeners (limit 40 + startAfter pagination)
  useEffect(() => {
    if (!open) return;

    if (activeTab === 'members') {
      setLoadingState((prev) => ({ ...prev, users: true }));
      return onSnapshot(
        query(collection(db, 'profiles'), orderBy('vipPoints', 'desc'), limit(ADMIN_PAGE_SIZE)),
        (snap) => {
          const list = snap.docs.map((d) => ({ ...(d.data() as UserProfile), id: d.id }));
          setLiveUsers(list);
          if (!usersPaginatedRef.current) {
            usersCursorRef.current = snap.docs[snap.docs.length - 1] ?? null;
            setHasMoreUsers(snap.docs.length === ADMIN_PAGE_SIZE);
          }
          setLoadingState((prev) => ({ ...prev, users: false }));
        },
        (err) => {
          safeReportFirestoreError(err, OperationType.LIST, 'profiles');
          setLoadingState((prev) => ({ ...prev, users: false }));
        }
      );
    }

    if (activeTab === 'reports') {
      setLoadingState((prev) => ({ ...prev, reports: true }));
      return onSnapshot(
        query(collection(db, 'userReports'), orderBy('createdAt', 'desc'), limit(ADMIN_PAGE_SIZE)),
        (snap) => {
          const list = snap.docs.map((d) => ({ ...(d.data() as Omit<UserReport, 'id'>), id: d.id }));
          setLiveReports(list);
          if (!reportsPaginatedRef.current) {
            reportsCursorRef.current = snap.docs[snap.docs.length - 1] ?? null;
            setHasMoreReports(snap.docs.length === ADMIN_PAGE_SIZE);
          }
          setLoadingState((prev) => ({ ...prev, reports: false }));
        },
        (err) => {
          safeReportFirestoreError(err, OperationType.LIST, 'userReports');
          setLoadingState((prev) => ({ ...prev, reports: false }));
        }
      );
    }

    if (activeTab === 'rooms') {
      setLoadingState((prev) => ({ ...prev, rooms: true }));
      return onSnapshot(
        query(collection(db, 'voiceRooms'), orderBy('memberCount', 'desc'), limit(ADMIN_PAGE_SIZE)),
        (snap) => {
          const list = snap.docs.map((d) => ({ ...(d.data() as Omit<VoiceRoom, 'id'>), id: d.id }));
          setLiveRooms(list);
          if (!roomsPaginatedRef.current) {
            roomsCursorRef.current = snap.docs[snap.docs.length - 1] ?? null;
            setHasMoreRooms(snap.docs.length === ADMIN_PAGE_SIZE);
          }
          setLoadingState((prev) => ({ ...prev, rooms: false }));
        },
        (err) => {
          safeReportFirestoreError(err, OperationType.LIST, 'voiceRooms');
          setLoadingState((prev) => ({ ...prev, rooms: false }));
        }
      );
    }

    if (activeTab === 'log') {
      setLoadingState((prev) => ({ ...prev, logs: true }));
      return onSnapshot(
        query(collection(db, 'adminLogs'), orderBy('createdAt', 'desc'), limit(ADMIN_PAGE_SIZE)),
        (snap) => {
          const list = snap.docs.map((d) => ({ ...(d.data() as Omit<AdminAuditLog, 'id'>), id: d.id }));
          setLiveLogs(list);
          if (!logsPaginatedRef.current) {
            logsCursorRef.current = snap.docs[snap.docs.length - 1] ?? null;
            setHasMoreLogs(snap.docs.length === ADMIN_PAGE_SIZE);
          }
          setLoadingState((prev) => ({ ...prev, logs: false }));
        },
        (err) => {
          safeReportFirestoreError(err, OperationType.LIST, 'adminLogs');
          setLoadingState((prev) => ({ ...prev, logs: false }));
        }
      );
    }
  }, [open, activeTab]);

  // Targeted server-side publicId lookup when searching numeric IDs on Members tab
  useEffect(() => {
    if (!open || activeTab !== 'members') return;
    const raw = normalizeAsciiDigits(memberSearch.trim()).replace(/^id\s*:?\s*/i, '');
    if (!/^\d{3,10}$/.test(raw)) {
      setSearchedUsers([]);
      return;
    }
    const targetNum = Number(raw);
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void getDocs(query(collection(db, 'profiles'), where('publicId', '==', targetNum), limit(5)))
        .then((snap) => {
          if (cancelled) return;
          setSearchedUsers(snap.docs.map((d) => ({ ...(d.data() as UserProfile), id: d.id })));
        })
        .catch(() => {
          // non-blocking
        });
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, activeTab, memberSearch]);

  const handleLoadMoreUsers = async () => {
    if (loadingMoreUsers || !hasMoreUsers || !usersCursorRef.current) return;
    setLoadingMoreUsers(true);
    try {
      const snap = await getDocs(
        query(
          collection(db, 'profiles'),
          orderBy('vipPoints', 'desc'),
          startAfter(usersCursorRef.current),
          limit(ADMIN_PAGE_SIZE)
        )
      );
      usersPaginatedRef.current = true;
      setOlderUsers((prev) => [
        ...prev,
        ...snap.docs.map((d) => ({ ...(d.data() as UserProfile), id: d.id })),
      ]);
      usersCursorRef.current = snap.docs[snap.docs.length - 1] ?? null;
      setHasMoreUsers(snap.docs.length === ADMIN_PAGE_SIZE);
    } catch {
      showToast('تعذر تحميل المزيد من الأعضاء.', 'error');
    } finally {
      setLoadingMoreUsers(false);
    }
  };

  const handleLoadMoreReports = async () => {
    if (loadingMoreReports || !hasMoreReports || !reportsCursorRef.current) return;
    setLoadingMoreReports(true);
    try {
      const snap = await getDocs(
        query(
          collection(db, 'userReports'),
          orderBy('createdAt', 'desc'),
          startAfter(reportsCursorRef.current),
          limit(ADMIN_PAGE_SIZE)
        )
      );
      reportsPaginatedRef.current = true;
      setOlderReports((prev) => [
        ...prev,
        ...snap.docs.map((d) => ({ ...(d.data() as Omit<UserReport, 'id'>), id: d.id })),
      ]);
      reportsCursorRef.current = snap.docs[snap.docs.length - 1] ?? null;
      setHasMoreReports(snap.docs.length === ADMIN_PAGE_SIZE);
    } catch {
      showToast('تعذر تحميل المزيد من البلاغات.', 'error');
    } finally {
      setLoadingMoreReports(false);
    }
  };

  const handleLoadMoreRooms = async () => {
    if (loadingMoreRooms || !hasMoreRooms || !roomsCursorRef.current) return;
    setLoadingMoreRooms(true);
    try {
      const snap = await getDocs(
        query(
          collection(db, 'voiceRooms'),
          orderBy('memberCount', 'desc'),
          startAfter(roomsCursorRef.current),
          limit(ADMIN_PAGE_SIZE)
        )
      );
      roomsPaginatedRef.current = true;
      setOlderRooms((prev) => [
        ...prev,
        ...snap.docs.map((d) => ({ ...(d.data() as Omit<VoiceRoom, 'id'>), id: d.id })),
      ]);
      roomsCursorRef.current = snap.docs[snap.docs.length - 1] ?? null;
      setHasMoreRooms(snap.docs.length === ADMIN_PAGE_SIZE);
    } catch {
      showToast('تعذر تحميل المزيد من الغرف.', 'error');
    } finally {
      setLoadingMoreRooms(false);
    }
  };

  const handleLoadMoreLogs = async () => {
    if (loadingMoreLogs || !hasMoreLogs || !logsCursorRef.current) return;
    setLoadingMoreLogs(true);
    try {
      const snap = await getDocs(
        query(
          collection(db, 'adminLogs'),
          orderBy('createdAt', 'desc'),
          startAfter(logsCursorRef.current),
          limit(ADMIN_PAGE_SIZE)
        )
      );
      logsPaginatedRef.current = true;
      setOlderLogs((prev) => [
        ...prev,
        ...snap.docs.map((d) => ({ ...(d.data() as Omit<AdminAuditLog, 'id'>), id: d.id })),
      ]);
      logsCursorRef.current = snap.docs[snap.docs.length - 1] ?? null;
      setHasMoreLogs(snap.docs.length === ADMIN_PAGE_SIZE);
    } catch {
      showToast('تعذر تحميل المزيد من السجل.', 'error');
    } finally {
      setLoadingMoreLogs(false);
    }
  };

  const usersById = useMemo(() => {
    const map: Record<string, UserProfile> = { ...extraUsersMap };
    for (const u of users) map[u.id] = u;
    return map;
  }, [users, extraUsersMap]);

  const roomsById = useMemo(() => {
    const map: Record<string, VoiceRoom> = {};
    for (const r of rooms) map[r.id] = r;
    return map;
  }, [rooms]);

  // Fetch missing reporter / target profiles
  useEffect(() => {
    if (!open || reports.length === 0) return;

    const missingIds = new Set<string>();
    for (const rep of reports) {
      if (rep.reporterId && !usersById[rep.reporterId] && !requestedProfileIdsRef.current.has(rep.reporterId)) {
        missingIds.add(rep.reporterId);
      }
      if (rep.targetUserId && !usersById[rep.targetUserId] && !requestedProfileIdsRef.current.has(rep.targetUserId)) {
        missingIds.add(rep.targetUserId);
      }
    }
    if (missingIds.size === 0) return;

    const idsToFetch = Array.from(missingIds).slice(0, 15);
    idsToFetch.forEach((id) => requestedProfileIdsRef.current.add(id));

    let cancelled = false;
    void Promise.all(
      idsToFetch.map(async (uid) => {
        try {
          const snap = await getDoc(doc(db, 'profiles', uid));
          if (snap.exists()) return { ...(snap.data() as UserProfile), id: snap.id };
        } catch {
          // non-blocking
        }
        return null;
      })
    ).then((fetched) => {
      if (cancelled) return;
      const updates: Record<string, UserProfile> = {};
      for (const item of fetched) {
        if (item) updates[item.id] = item;
      }
      if (Object.keys(updates).length > 0) {
        setExtraUsersMap((prev) => ({ ...prev, ...updates }));
      }
    });

    return () => {
      cancelled = true;
    };
  }, [open, reports, usersById]);

  // Sync editing user when Firestore updates
  useEffect(() => {
    if (!editingUser) {
      lastSyncedUserRef.current = null;
      return;
    }
    const latest = usersById[editingUser.id];
    if (!latest || latest === lastSyncedUserRef.current) return;
    const prev = lastSyncedUserRef.current;
    lastSyncedUserRef.current = latest;
    if (latest !== editingUser) setEditingUser(latest);
    if (!prev || prev.id !== latest.id) return;
    if ((latest.displayLevelOverride || 0) !== (prev.displayLevelOverride || 0)) {
      setSelectedDisplayLevelOverride(latest.displayLevelOverride || 0);
    }
    if (latest.role !== prev.role) setSelectedRole(latest.role);
    if ((latest.staffBadgeId || 'none') !== (prev.staffBadgeId || 'none')) {
      setSelectedStaffBadgeId(latest.staffBadgeId || 'none');
    }
    if ((latest.staffBadgeTitle || '') !== (prev.staffBadgeTitle || '')) {
      setCustomStaffBadgeTitle(latest.staffBadgeTitle || '');
    }
    if (latest.publicId !== prev.publicId) {
      setCustomPublicIdInput(String(latest.publicId || ''));
      const len = String(latest.publicId || '').length;
      setSelectedPublicIdLength(
        PUBLIC_ID_LENGTH_OPTIONS.includes(len as PublicIdLength)
          ? (len as PublicIdLength)
          : 'custom'
      );
      setPublicIdServerError('');
    }
    if (resolvePublicIdStyle(latest.publicIdStyle).id !== resolvePublicIdStyle(prev.publicIdStyle).id) {
      setSelectedPublicIdStyle(resolvePublicIdStyle(latest.publicIdStyle).id);
    }
  }, [usersById, editingUser]);

  const getMemberStatus = useCallback(
    (u: UserProfile): AdminMemberStatus => {
      if (u.isBanned) return 'suspended';
      if (u.id === actor.id) return 'online';
      const updatedMs = tsMillis(u.updatedAt);
      if (updatedMs > 0 && Date.now() - updatedMs < 30 * 60 * 1000) return 'online';
      return 'offline';
    },
    [actor.id]
  );

  const dashboardMembers = useMemo<AdminDashboardMember[]>(() => {
    return users.map((u) => ({
      id: u.id,
      publicId: u.publicId,
      name: u.displayName || `مستخدم ${formatPublicId(u.publicId)}`,
      points: u.vipPoints || 0,
      vipLevel: vipLevelFor(u.vipPoints || 0),
      status: getMemberStatus(u),
      avatarUrl: u.avatarUrl,
      role: u.role,
      userProfile: u,
    }));
  }, [users, getMemberStatus]);

  const memberCounts = useMemo(
    () => ({
      all: dashboardMembers.length,
      online: dashboardMembers.filter((m) => m.status === 'online').length,
      offline: dashboardMembers.filter((m) => m.status === 'offline').length,
      vip: dashboardMembers.filter((m) => m.vipLevel > 0).length,
      suspended: dashboardMembers.filter((m) => m.status === 'suspended').length,
    }),
    [dashboardMembers]
  );

  const visibleMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    return dashboardMembers.filter((m) => {
      const matchesSearch =
        !q ||
        m.name.toLowerCase().includes(q) ||
        matchesPublicIdQuery(m.publicId, q) ||
        m.id.toLowerCase().includes(q);
      const matchesFilter =
        memberFilter === 'all' ||
        (memberFilter === 'vip' && m.vipLevel > 0) ||
        (memberFilter === 'suspended' && m.status === 'suspended') ||
        m.status === memberFilter;
      return matchesSearch && matchesFilter;
    });
  }, [dashboardMembers, memberSearch, memberFilter]);

  const reportCounts = useMemo(() => {
    let pending = 0;
    let closed = 0;
    for (const r of reports) {
      if (r.status === 'open' || r.status === 'reviewing') pending++;
      else closed++;
    }
    return { all: reports.length, pending, closed };
  }, [reports]);

  const filteredReports = useMemo(() => {
    const q = reportSearch.trim().toLowerCase();
    return reports.filter((rep) => {
      const isPending = rep.status === 'open' || rep.status === 'reviewing';
      if (reportFilter === 'pending' && !isPending) return false;
      if (reportFilter === 'closed' && isPending) return false;
      if (!q) return true;
      const reporterName = usersById[rep.reporterId]?.displayName?.toLowerCase() || '';
      const targetName = rep.targetUserId
        ? usersById[rep.targetUserId]?.displayName?.toLowerCase() || ''
        : '';
      const reasonText = (REASON_LABELS[rep.reason] || rep.reason).toLowerCase();
      return (
        reasonText.includes(q) ||
        (rep.details || '').toLowerCase().includes(q) ||
        reporterName.includes(q) ||
        targetName.includes(q) ||
        rep.reporterId.toLowerCase().includes(q) ||
        (rep.targetUserId || '').toLowerCase().includes(q)
      );
    });
  }, [reports, reportFilter, reportSearch, usersById]);

  const roomCounts = useMemo(() => {
    let active = 0;
    let featured = 0;
    let inactive = 0;
    for (const r of rooms) {
      if (r.isActive) active++;
      else inactive++;
      if (r.isFeatured) featured++;
    }
    return { all: rooms.length, active, featured, inactive };
  }, [rooms]);

  const filteredRooms = useMemo(() => {
    const q = roomSearch.trim().toLowerCase();
    return rooms.filter((rm) => {
      if (roomFilter === 'active' && !rm.isActive) return false;
      if (roomFilter === 'featured' && !rm.isFeatured) return false;
      if (roomFilter === 'inactive' && rm.isActive) return false;
      if (!q) return true;
      const idTerm = q.replace(/^id\s*:?\s*/i, '');
      return (
        rm.title.toLowerCase().includes(q) ||
        rm.ownerName.toLowerCase().includes(q) ||
        rm.category.toLowerCase().includes(q) ||
        rm.id.toLowerCase().includes(q) ||
        (idTerm.length > 0 && formatShortRoomId(rm.id).includes(idTerm))
      );
    });
  }, [rooms, roomFilter, roomSearch]);

  const filteredLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    return logs.filter((lg) => {
      if (logFilter === 'economy') {
        if (!lg.action.includes('VIP') && !lg.action.includes('عملات')) return false;
      } else if (logFilter === 'moderation') {
        if (
          !lg.action.includes('رتبة') &&
          !lg.action.includes('إيقاف') &&
          !lg.action.includes('ID') &&
          !lg.action.includes('publicId')
        ) {
          return false;
        }
      } else if (logFilter === 'security') {
        if (
          !lg.action.includes('إنذار') &&
          !lg.action.includes('تنبيه') &&
          !lg.action.includes('مخالفة') &&
          !lg.action.includes('حماية') &&
          !lg.action.includes('صلاحيات') &&
          !lg.action.includes('إيقاف مؤقت')
        ) {
          return false;
        }
      } else if (logFilter === 'content') {
        if (
          !lg.action.includes('بلاغ') &&
          !lg.action.includes('غرفة') &&
          !lg.action.includes('غرف') &&
          !lg.action.includes('إشعار')
        ) {
          return false;
        }
      }
      if (!q) return true;
      return (
        lg.action.toLowerCase().includes(q) ||
        lg.targetName.toLowerCase().includes(q) ||
        lg.actorName.toLowerCase().includes(q) ||
        lg.details.toLowerCase().includes(q)
      );
    });
  }, [logs, logFilter, logSearch]);

  const stats: AdminDashboardStats = useMemo(() => ({
    members: kpiCounts?.members ?? users.length,
    vip: kpiCounts?.vip ?? memberCounts.vip,
    reports: kpiCounts?.reports ?? reportCounts.pending,
    activeRooms: kpiCounts?.activeRooms ?? roomCounts.active,
  }), [kpiCounts, users.length, memberCounts.vip, reportCounts.pending, roomCounts.active]);

  // Editor actions
  const openEditorForUser = useCallback((u: UserProfile) => {
    const lvl = vipLevelFor(u.vipPoints || 0);
    lastSyncedUserRef.current = u;
    setEditingUser(u);
    setSelectedVipLevel(lvl);
    setCustomPointsInput(String(u.vipPoints || 0));
    setSelectedDisplayLevelOverride(
      typeof u.displayLevelOverride === 'number'
        ? Math.max(0, Math.min(99, Math.floor(u.displayLevelOverride)))
        : 0
    );
    setSelectedRole(u.role);
    setSelectedStaffBadgeId(u.staffBadgeId || 'none');
    setCustomStaffBadgeTitle(u.staffBadgeTitle || '');
    setCustomPublicIdInput(String(u.publicId || ''));
    setSelectedPublicIdStyle(resolvePublicIdStyle(u.publicIdStyle).id);
    const curLen = String(u.publicId || '').length;
    setSelectedPublicIdLength(
      PUBLIC_ID_LENGTH_OPTIONS.includes(curLen as PublicIdLength)
        ? (curLen as PublicIdLength)
        : 'custom'
    );
    setPublicIdServerError('');
    setTargetBalance(null);
    setBalanceStatus('loading');
    const reqId = ++walletReqIdRef.current;
    void getDoc(doc(db, 'wallets', u.id))
      .then((snap) => {
        if (walletReqIdRef.current !== reqId) return;
        if (snap.exists()) {
          setTargetBalance((snap.data().balance as number) ?? 0);
          setBalanceStatus('ready');
        } else {
          setTargetBalance(null);
          setBalanceStatus('missing');
        }
      })
      .catch(() => {
        if (walletReqIdRef.current !== reqId) return;
        setBalanceStatus('missing');
      });
  }, []);

  const handleSelectVipPreset = (lvl: number) => {
    setSelectedVipLevel(lvl);
    const pts = lvl === 0 ? 0 : VIP_LEVELS[lvl - 1].totalPoints;
    setCustomPointsInput(String(pts));
  };

  const parsedCustomPoints = useMemo(() => {
    const digits = customPointsInput.replace(/[^0-9]/g, '');
    if (!digits) return null;
    const n = Number(digits);
    return Number.isFinite(n) ? Math.max(0, Math.min(1000000000, Math.floor(n))) : null;
  }, [customPointsInput]);

  const vipChanged = useMemo(() => {
    if (!editingUser) return false;
    const presetPts = selectedVipLevel === 0 ? 0 : VIP_LEVELS[selectedVipLevel - 1].totalPoints;
    const effectivePoints = parsedCustomPoints ?? presetPts;
    return effectivePoints !== (editingUser.vipPoints || 0);
  }, [editingUser, selectedVipLevel, parsedCustomPoints]);

  const handleSaveVip = async () => {
    if (!editingUser || !vipChanged) return;
    setBusyKey('vip');
    try {
      const presetPts =
        selectedVipLevel === 0 ? 0 : VIP_LEVELS[selectedVipLevel - 1].totalPoints;
      const useCustom = parsedCustomPoints !== null && parsedCustomPoints !== presetPts;
      const { newLevel } = await adminSetUserVip({
        actor,
        target: editingUser,
        level: selectedVipLevel,
        customPoints: useCustom ? parsedCustomPoints : undefined,
      });
      setStatsRefreshTick((t) => t + 1);
      showToast(`تم تحديث مستوى ${editingUser.displayName} إلى VIP ${newLevel}`, 'success');
    } catch {
      showToast('تعذر حفظ مستوى VIP، تحقق من الصلاحيات.', 'error');
    } finally {
      setBusyKey(null);
    }
  };

  const displayLevelChanged = useMemo(() => {
    if (!editingUser) return false;
    const current =
      typeof editingUser.displayLevelOverride === 'number'
        ? Math.max(0, Math.min(99, Math.floor(editingUser.displayLevelOverride)))
        : 0;
    return selectedDisplayLevelOverride !== current;
  }, [editingUser, selectedDisplayLevelOverride]);

  const handleSaveDisplayLevel = async () => {
    if (!editingUser || !displayLevelChanged) return;
    setBusyKey('displayLevel');
    try {
      const { savedLevel } = await adminSetUserDisplayLevel({
        actor,
        target: editingUser,
        level: selectedDisplayLevelOverride,
      });
      setEditingUser({ ...editingUser, displayLevelOverride: savedLevel });
      showToast(
        savedLevel > 0
          ? `تم تعديل مستوى ${editingUser.displayName} إلى LV.${savedLevel}`
          : `تمت إعادة مستوى ${editingUser.displayName} إلى الحساب التلقائي`,
        'success'
      );
    } catch {
      showToast('تعذر حفظ مستوى الحساب LV، تحقق من الصلاحيات.', 'error');
    } finally {
      setBusyKey(null);
    }
  };

  const publicIdValidation = useMemo(() => {
    if (!editingUser) return null;
    const trimmed = normalizeAsciiDigits(customPublicIdInput).trim();
    if (trimmed === String(editingUser.publicId)) {
      return { ok: true as const, value: editingUser.publicId, isUnchangedId: true };
    }
    const res = validatePublicIdInput(trimmed, { allowCustom: true });
    if (res.ok === false) {
      return { ok: false as const, error: res.error, isUnchangedId: false };
    }
    return { ok: true as const, value: res.value, isUnchangedId: false };
  }, [editingUser, customPublicIdInput]);

  const publicIdChanged = useMemo(() => {
    if (!editingUser) return false;
    const curStyle = resolvePublicIdStyle(editingUser.publicIdStyle).id;
    const idDiff = normalizeAsciiDigits(customPublicIdInput).trim() !== String(editingUser.publicId);
    const styleDiff = selectedPublicIdStyle !== curStyle;
    return idDiff || styleDiff;
  }, [editingUser, customPublicIdInput, selectedPublicIdStyle]);

  const handleSaveGlobalIdSettings = async () => {
    setSavingIdSettings(true);
    try {
      await adminUpdatePublicIdSettings({
        actor,
        defaultLength: draftDefaultLength,
        defaultStyle: draftDefaultStyle,
      });
      showToast(
        `تم حفظ إعدادات المعرفات الجديدة (${draftDefaultLength} أرقام) بنجاح.`,
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'تعذر حفظ إعدادات المعرفات.', 'error');
    } finally {
      setSavingIdSettings(false);
    }
  };

  const executePublicIdUpdate = async (params: {
    targetUser: UserProfile;
    nextPublicId: number;
    nextStyle: PublicIdStyleId;
  }) => {
    const { targetUser, nextPublicId, nextStyle } = params;
    setBusyKey('publicId');
    setPublicIdServerError('');
    try {
      const updated = await adminUpdateUserPublicId({
        actor,
        target: targetUser,
        newPublicId: nextPublicId,
        newStyle: nextStyle,
      });
      setExtraUsersMap((prev) =>
        prev[targetUser.id]
          ? {
              ...prev,
              [targetUser.id]: {
                ...prev[targetUser.id],
                publicId: updated.publicId,
                publicIdStyle: updated.publicIdStyle,
              },
            }
          : prev
      );
      setEditingUser({
        ...targetUser,
        publicId: updated.publicId,
        publicIdStyle: updated.publicIdStyle,
      });
      setCustomPublicIdInput(String(updated.publicId));
      setSelectedPublicIdStyle(updated.publicIdStyle);
      showToast(
        updated.publicId !== targetUser.publicId
          ? `تم تحديث رقم الحساب إلى ${updated.publicId} بنجاح`
          : `تم تحديث نمط الشارة بنجاح`,
        'success'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'تعذر تحديث رقم الحساب.';
      setPublicIdServerError(msg);
      showToast(msg, 'error');
      throw err;
    } finally {
      setBusyKey(null);
    }
  };

  const handleSavePublicId = async () => {
    if (!editingUser || !publicIdValidation) return;
    setPublicIdServerError('');
    if (publicIdValidation.ok === false) {
      setPublicIdServerError(publicIdValidation.error);
      showToast(publicIdValidation.error, 'error');
      return;
    }
    const targetNum = publicIdValidation.value;
    if (!publicIdValidation.isUnchangedId) {
      setConfirmState({
        kind: 'update_public_id',
        user: editingUser,
        nextPublicId: targetNum,
        nextStyle: selectedPublicIdStyle,
      });
      return;
    }
    try {
      await executePublicIdUpdate({
        targetUser: editingUser,
        nextPublicId: targetNum,
        nextStyle: selectedPublicIdStyle,
      });
    } catch {
      // already notified
    }
  };

  const handleGenerateRandomPublicId = (
    lenChoice: PublicIdLength | 'custom' = selectedPublicIdLength
  ) => {
    const len: PublicIdLength =
      lenChoice === 'custom' ? publicIdSettings.defaultLength : lenChoice;
    const usedIds = new Set(users.map((u) => u.publicId));
    let candidate = generateRandomPublicId(len);
    for (let i = 0; i < 40; i++) {
      if (!usedIds.has(candidate)) break;
      candidate = generateRandomPublicId(len);
    }
    setCustomPublicIdInput(String(candidate));
    setPublicIdServerError('');
  };

  const executeRoleChange = async (user: UserProfile, nextRole: UserProfile['role']) => {
    setSelectedRole(nextRole);
    setBusyKey('role');
    try {
      await adminSetUserRole({ actor, target: user, role: nextRole });
      setExtraUsersMap((prev) =>
        prev[user.id] ? { ...prev, [user.id]: { ...prev[user.id], role: nextRole } } : prev
      );
      showToast(`تم تغيير رتبة ${user.displayName} إلى ${ROLE_META[nextRole].label}`, 'success');
    } catch (err) {
      setSelectedRole(user.role);
      showToast(err instanceof Error ? err.message : 'تعذر تعديل الرتبة.', 'error');
    } finally {
      setBusyKey(null);
    }
  };

  const handleRequestRoleChange = (nextRole: UserProfile['role']) => {
    if (!editingUser || nextRole === editingUser.role) return;
    if (editingUser.id === actor.id && nextRole !== 'admin') {
      showToast('لا يمكنك خفض رتبة حسابك الإداري بنفسك.', 'error');
      return;
    }
    if (nextRole === 'admin' || editingUser.role === 'admin') {
      setConfirmState({ kind: 'change_role', user: editingUser, nextRole });
      return;
    }
    void executeRoleChange(editingUser, nextRole);
  };

  const staffBadgeChanged = useMemo(() => {
    if (!editingUser) return false;
    const curId: StaffBadgeId = editingUser.staffBadgeId || 'none';
    const curTitle = (editingUser.staffBadgeTitle || '').trim();
    const nextTitle = selectedStaffBadgeId === 'none' ? '' : customStaffBadgeTitle.trim();
    return selectedStaffBadgeId !== curId || nextTitle !== curTitle;
  }, [editingUser, selectedStaffBadgeId, customStaffBadgeTitle]);

  const handleSaveStaffBadge = async () => {
    if (!editingUser || !staffBadgeChanged) return;
    setBusyKey('staffBadge');
    try {
      const nextTitle =
        selectedStaffBadgeId === 'none' ? '' : customStaffBadgeTitle.trim().slice(0, 32);
      await adminSetUserStaffBadge({
        actor,
        target: editingUser,
        staffBadgeId: selectedStaffBadgeId,
        staffBadgeTitle: nextTitle,
      });
      setExtraUsersMap((prev) =>
        prev[editingUser.id]
          ? {
              ...prev,
              [editingUser.id]: {
                ...prev[editingUser.id],
                staffBadgeId: selectedStaffBadgeId,
                staffBadgeTitle: nextTitle,
              },
            }
          : prev
      );
      setEditingUser((prev) =>
        prev && prev.id === editingUser.id
          ? { ...prev, staffBadgeId: selectedStaffBadgeId, staffBadgeTitle: nextTitle }
          : prev
      );
      const resolved = resolveStaffBadge(selectedStaffBadgeId, nextTitle);
      showToast(
        resolved
          ? `تم منح البنر الرسمي: ${resolved.displayTitle}`
          : `تمت إزالة البنر الإداري`,
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'تعذر تحديث البنر الإداري.', 'error');
    } finally {
      setBusyKey(null);
    }
  };

  const executeBanToggle = async (user: UserProfile, nextBan: boolean) => {
    setBusyKey('ban');
    try {
      await adminToggleUserBan({ actor, target: user, ban: nextBan });
      setExtraUsersMap((prev) =>
        prev[user.id] ? { ...prev, [user.id]: { ...prev[user.id], isBanned: nextBan } } : prev
      );
      if (editingUser?.id === user.id) {
        setEditingUser({ ...user, isBanned: nextBan });
      }
      showToast(
        nextBan
          ? `تم إيقاف حساب ${user.displayName}`
          : `تمت إعادة تفعيل حساب ${user.displayName}`,
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'تعذر تغيير حالة الحساب.', 'error');
    } finally {
      setBusyKey(null);
    }
  };

  const handleRequestBanToggle = () => {
    if (!editingUser) return;
    if (editingUser.id === actor.id) {
      showToast('لا يمكنك إيقاف حسابك الشخصي.', 'error');
      return;
    }
    setConfirmState({
      kind: 'toggle_ban',
      user: editingUser,
      nextBan: !editingUser.isBanned,
    });
  };

  const handleGrantCoins = async (delta: number) => {
    if (!editingUser || !delta) return;
    if (balanceStatus === 'missing') {
      showToast('لم يتم تهيئة محفظة هذا المستخدم بعد.', 'error');
      return;
    }
    setBusyKey('coins');
    try {
      const nextBal = await adminGrantCoins({
        actor,
        target: editingUser,
        deltaCoins: delta,
      });
      setTargetBalance(nextBal);
      setBalanceStatus('ready');
      showToast(
        `تم تحديث رصيد ${editingUser.displayName} إلى ${formatNum(nextBal)} عملة`,
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'تعذر تعديل الرصيد.', 'error');
    } finally {
      setBusyKey(null);
    }
  };

  const handleUpdateReport = async (
    rep: UserReport,
    newStatus: 'reviewing' | 'resolved' | 'dismissed'
  ) => {
    if (rep.status === newStatus || busyReportId) return;
    setBusyReportId(rep.id);
    try {
      await adminUpdateReportStatus({
        actor,
        reportId: rep.id,
        status: newStatus,
        summary: REASON_LABELS[rep.reason] || rep.reason,
      });
      setStatsRefreshTick((t) => t + 1);
      const msg =
        newStatus === 'reviewing'
          ? 'تم وضع البلاغ قيد المراجعة'
          : newStatus === 'resolved'
            ? 'تم إغلاق البلاغ كمحلول'
            : 'تم رفض البلاغ';
      showToast(msg, newStatus === 'dismissed' ? 'gold' : 'success');
    } catch {
      showToast('تعذر تحديث حالة البلاغ.', 'error');
    } finally {
      setBusyReportId(null);
    }
  };

  const handleToggleRoomFeature = async (rm: VoiceRoom) => {
    if (busyRoomId) return;
    setBusyRoomId(rm.id);
    try {
      const nextFeatured = !rm.isFeatured;
      await adminUpdateRoomFlags({
        actor,
        room: rm,
        patch: { isFeatured: nextFeatured },
        actionLabel: nextFeatured ? 'تمييز الغرفة' : 'إلغاء التمييز',
      });
      showToast(
        nextFeatured ? 'تم تمييز الغرفة في الصدارة' : 'تم إلغاء تمييز الغرفة',
        'success'
      );
    } catch {
      showToast('تعذر تحديث حالة التمييز.', 'error');
    } finally {
      setBusyRoomId(null);
    }
  };

  const handleToggleRoomActive = async (rm: VoiceRoom) => {
    if (busyRoomId) return;
    setBusyRoomId(rm.id);
    try {
      const nextActive = !rm.isActive;
      await adminUpdateRoomFlags({
        actor,
        room: rm,
        patch: { isActive: nextActive },
        actionLabel: nextActive ? 'تنشيط الغرفة' : 'إيقاف الغرفة',
      });
      setStatsRefreshTick((t) => t + 1);
      showToast(
        nextActive ? 'تم تنشيط الغرفة بنجاح' : 'تم إيقاف الغرفة مؤقتاً',
        nextActive ? 'success' : 'gold'
      );
    } catch {
      showToast('تعذر تغيير حالة تشغيل الغرفة.', 'error');
    } finally {
      setBusyRoomId(null);
    }
  };

  const executeConfirmAction = async () => {
    if (!confirmState) return;
    setConfirmBusy(true);
    try {
      if (confirmState.kind === 'delete_room') {
        setBusyRoomId(confirmState.room.id);
        await adminDeleteRoom({ actor, room: confirmState.room });
        setStatsRefreshTick((t) => t + 1);
        showToast(`تم حذف غرفة "${confirmState.room.title}"`, 'success');
      } else if (confirmState.kind === 'toggle_ban') {
        await executeBanToggle(confirmState.user, confirmState.nextBan);
      } else if (confirmState.kind === 'change_role') {
        await executeRoleChange(confirmState.user, confirmState.nextRole);
      } else if (confirmState.kind === 'update_public_id') {
        await executePublicIdUpdate({
          targetUser: confirmState.user,
          nextPublicId: confirmState.nextPublicId,
          nextStyle: confirmState.nextStyle,
        });
      } else if (confirmState.kind === 'disable_all_rooms') {
        const { updatedCount } = await adminSetAllRoomsActive({ actor, isActive: false });
        setStatsRefreshTick((t) => t + 1);
        showToast(
          updatedCount > 0
            ? `تم تعطيل ${formatNum(updatedCount)} غرفة نشطة مؤقتاً`
            : 'لا توجد غرف نشطة حالياً.',
          'gold'
        );
      } else if (confirmState.kind === 'enable_all_rooms') {
        const { updatedCount } = await adminSetAllRoomsActive({ actor, isActive: true });
        setStatsRefreshTick((t) => t + 1);
        showToast(
          updatedCount > 0
            ? `تم إعادة تفعيل ${formatNum(updatedCount)} غرفة بنجاح`
            : 'لا توجد غرف متوقفة حالياً.',
          'success'
        );
      }
      setConfirmState(null);
    } catch (err) {
      if (confirmState.kind !== 'update_public_id') {
        showToast(
          err instanceof Error ? err.message : 'تعذر إتمام الإجراء، تحقق من الصلاحيات.',
          'error'
        );
      }
    } finally {
      setBusyRoomId(null);
      setConfirmBusy(false);
    }
  };

  const confirmDialogConfig = useMemo(() => {
    if (!confirmState) return null;
    if (confirmState.kind === 'delete_room') {
      const isStarter = STARTER_ROOM_IDS.includes(confirmState.room.id);
      return {
        title: 'تأكيد حذف الغرفة',
        message: isStarter
          ? `الغرفة "${confirmState.room.title}" من الغرف الرئيسية للمنصة. سيتم حذفها نهائياً وتسجيل الإجراء.`
          : `هل تريد حذف غرفة "${confirmState.room.title}" للمالك ${confirmState.room.ownerName} نهائياً؟`,
        confirmLabel: 'حذف الغرفة',
        tone: 'danger' as const,
      };
    }
    if (confirmState.kind === 'toggle_ban') {
      return confirmState.nextBan
        ? {
            title: 'تأكيد إيقاف الحساب',
            message: `سيتم تعليق حساب "${confirmState.user.displayName}" (ID ${formatPublicId(confirmState.user.publicId)}) ومنعه من استخدام التطبيق.`,
            confirmLabel: 'إيقاف الحساب',
            tone: 'danger' as const,
          }
        : {
            title: 'تأكيد فك الإيقاف',
            message: `هل تريد إعادة تفعيل حساب "${confirmState.user.displayName}"؟`,
            confirmLabel: 'إعادة التفعيل',
            tone: 'teal' as const,
          };
    }
    if (confirmState.kind === 'update_public_id') {
      return {
        title: 'تأكيد استبدال رقم الحساب',
        message: `سيتم تغيير رقم "${confirmState.user.displayName}" من ${formatPublicId(confirmState.user.publicId)} إلى ${confirmState.nextPublicId} مع بقاء جميع العلاقات والمحادثات ثابتة.`,
        confirmLabel: 'تأكيد الاستبدال',
        tone: 'gold' as const,
      };
    }
    if (confirmState.kind === 'disable_all_rooms') {
      return {
        title: 'تعطيل جميع الغرف النشطة',
        message: `سيتم تعطيل ${numberFormat.format(stats.activeRooms)} غرفة نشطة مؤقتاً حتى تعيد تفعيلها.`,
        confirmLabel: 'تعطيل الجميع',
        tone: 'danger' as const,
      };
    }
    if (confirmState.kind === 'enable_all_rooms') {
      return {
        title: 'إعادة تفعيل الغرف المتوقفة',
        message: 'سيتم إعادة تنشيط جميع الغرف المتوقفة وإظهارها مجدداً للأعضاء.',
        confirmLabel: 'تفعيل الجميع',
        tone: 'teal' as const,
      };
    }
    return {
      title: 'تأكيد تغيير الصلاحية',
      message: `هل تريد تغيير رتبة "${confirmState.user.displayName}" إلى "${ROLE_META[confirmState.nextRole].label}"؟`,
      confirmLabel: 'تأكيد التغيير',
      tone: 'gold' as const,
    };
  }, [confirmState, stats.activeRooms]);

  const currentTabMeta =
    FLAT_ADMIN_TABS.find((t) => t.id === activeTab) || FLAT_ADMIN_TABS[0];

  const handleCopyId = async (val: string | number) => {
    try {
      await navigator.clipboard.writeText(String(val));
      showToast('تم نسخ المعرّف.', 'success');
    } catch {
      showToast('تعذر النسخ.', 'error');
    }
  };

  if (!open) return null;

  const panel = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="لوحة الإدارة"
      dir="rtl"
      className="dark fixed inset-0 z-[60] flex bg-[#09090E] text-[#F4F5F8] overflow-hidden"
      style={{ colorScheme: 'dark' }}
    >
      {/* Desktop Executive Sidebar */}
      <aside className="hidden lg:flex w-[252px] shrink-0 flex-col border-l border-white/[0.08] bg-[#0C0C13]">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-white/[0.07]">
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-[#2DD4BF]/12 text-[#2DD4BF] border border-[#2DD4BF]/25 shrink-0">
            <ShieldCheck className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-white tracking-tight truncate">FFF</p>
            <p className="text-[11px] text-[#8C8F9E] truncate">لوحة الإدارة</p>
          </div>
        </div>

        <nav aria-label="أقسام الإدارة" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {ADMIN_NAV_GROUPS.map((group) => (
            <div key={group.title} className="space-y-1">
              <p className="px-2.5 pb-1 text-[11px] font-semibold text-[#6B6E7D]">
                {group.title}
              </p>
              {group.items.map((item) => {
                const Icon = item.icon;
                const selected = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={selected ? 'page' : undefined}
                    onClick={() => setActiveTab(item.id)}
                    className={`w-full h-10 px-2.5 rounded-lg flex items-center justify-between gap-2 text-xs font-semibold transition-colors cursor-pointer ${
                      selected
                        ? 'bg-white/[0.09] text-white'
                        : 'text-[#9A9CAE] hover:bg-white/[0.04] hover:text-[#E2E4EC]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          selected ? 'text-[#2DD4BF]' : 'text-[#6B6E7D]'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.id === 'reports' && stats.reports > 0 && (
                      <span className="text-[11px] font-bold text-rose-400 tabular-nums shrink-0">
                        {numberFormat.format(stats.reports)}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}

          {/* Quick Actions */}
          <div className="pt-3 border-t border-white/[0.07] space-y-1">
            <p className="px-2.5 pb-1 text-[11px] font-semibold text-[#6B6E7D]">
              أوامر سريعة
            </p>
            <button
              type="button"
              onClick={() => {
                setQuickSheetMode('broadcast');
                setQuickSheetOpen(true);
              }}
              className="w-full h-9 px-2.5 rounded-lg flex items-center gap-2.5 text-xs font-semibold text-[#F5B82E] hover:bg-[#F5B82E]/10 transition-colors cursor-pointer"
            >
              <Megaphone className="h-4 w-4 shrink-0" />
              <span className="truncate">إرسال إشعار عام</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setQuickSheetMode('rooms');
                setQuickSheetOpen(true);
              }}
              className="w-full h-9 px-2.5 rounded-lg flex items-center gap-2.5 text-xs font-semibold text-[#C8CAD6] hover:bg-white/[0.05] transition-colors cursor-pointer"
            >
              <PowerOff className="h-4 w-4 text-rose-400 shrink-0" />
              <span className="truncate">إدارة الغرف السريعة</span>
            </button>
          </div>
        </nav>

        {/* Actor Footer */}
        <div className="p-3 border-t border-white/[0.07] flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-full overflow-hidden bg-white/[0.08] grid place-items-center text-xs font-bold text-white shrink-0">
            {actor.avatarUrl ? (
              <img
                src={actor.avatarUrl}
                alt=""
                className="h-full w-full object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              (actor.displayName || 'م').slice(0, 1)
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-white truncate">{actor.displayName}</p>
            <p className="text-[11px] text-[#6B6E7D] truncate">
              {(ROLE_META[actor.role] || ROLE_META.member).label}
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
        {/* Compact Single-Row Top Bar */}
        <header className="h-16 shrink-0 px-4 sm:px-6 border-b border-white/[0.08] bg-[#09090E]/95 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="lg:hidden grid h-8 w-8 place-items-center rounded-lg bg-[#2DD4BF]/12 text-[#2DD4BF] border border-[#2DD4BF]/25 shrink-0">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-bold text-white truncate">
                {currentTabMeta.label}
              </h1>
              <p className="text-[11px] text-[#8C8F9E] truncate hidden sm:block">
                {currentTabMeta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setStatsRefreshTick((t) => t + 1)}
              aria-label="تحديث الإحصائيات"
              title="تحديث الإحصائيات"
              className="h-9 w-9 rounded-lg border border-white/[0.1] bg-[#111118] hover:bg-white/[0.07] text-[#9A9CAE] hover:text-white grid place-items-center cursor-pointer transition-colors"
            >
              <RefreshCw className={`h-4 w-4 ${refreshingStats ? 'animate-spin text-[#2DD4BF]' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق لوحة الإدارة"
              className="h-9 px-3 rounded-lg border border-white/[0.1] bg-[#111118] hover:bg-white/[0.08] text-[#E2E4EC] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
            >
              <X className="h-4 w-4" />
              <span className="hidden sm:inline">إغلاق</span>
            </button>
          </div>
        </header>

        {/* Mobile Horizontal Tab Strip */}
        <div className="lg:hidden shrink-0 border-b border-white/[0.07] bg-[#0C0C13] px-3 py-2 flex items-center gap-1 overflow-x-auto no-scrollbar">
          {FLAT_ADMIN_TABS.map((tab) => {
            const Icon = tab.icon;
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-current={selected ? 'page' : undefined}
                onClick={() => setActiveTab(tab.id)}
                className={`h-9 shrink-0 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                  selected
                    ? 'bg-white/[0.11] text-white'
                    : 'text-[#8C8F9E] hover:text-white'
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${selected ? 'text-[#2DD4BF]' : ''}`} />
                <span>{tab.label}</span>
                {tab.id === 'reports' && stats.reports > 0 && (
                  <span className="text-[11px] font-bold text-rose-400 tabular-nums">
                    {numberFormat.format(stats.reports)}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Scrollable Workspace Viewport */}
        <main className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6">
          <div className="mx-auto w-full max-w-[1200px]">
            {/* TAB: OVERVIEW */}
            {activeTab === 'overview' && (
              <AdminOverviewTab
                stats={stats}
                usersById={usersById}
                onNavigateTab={(tab, filter) => {
                  setActiveTab(tab);
                  if (filter) setMemberFilter(filter);
                }}
                onOpenQuickBroadcast={() => {
                  setQuickSheetMode('broadcast');
                  setQuickSheetOpen(true);
                }}
                onOpenQuickRooms={() => {
                  setQuickSheetMode('rooms');
                  setQuickSheetOpen(true);
                }}
                onResolveReport={(rep, status) => void handleUpdateReport(rep, status)}
              />
            )}

            {/* TAB: MEMBERS */}
            {activeTab === 'members' && (
              <div className="space-y-4">
                <div className="flex flex-col md:flex-row md:items-center gap-3">
                  <AdminSearchInput
                    value={memberSearch}
                    onChange={setMemberSearch}
                    placeholder="ابحث بالاسم أو رقم الحساب..."
                  />
                  <AdminFilterBar
                    ariaLabel="تصفية الأعضاء"
                    activeId={memberFilter}
                    onSelect={setMemberFilter}
                    items={memberFilters.map((f) => ({
                      id: f.id,
                      label: f.label,
                      count: memberCounts[f.id],
                    }))}
                  />
                </div>

                <div className="flex items-center justify-between text-xs text-[#8C8F9E]">
                  <span className="tabular-nums">
                    عرض {numberFormat.format(visibleMembers.length)} من أصل{' '}
                    {numberFormat.format(stats.members)} عضو
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('settings')}
                    className="text-[#2DD4BF] hover:text-[#5EEAD4] font-semibold cursor-pointer inline-flex items-center gap-1"
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    <span>إعدادات المعرفات الجديدة</span>
                  </button>
                </div>

                {loadingState.users ? (
                  <AdminSkeletonRows count={7} heightClass="h-16" />
                ) : visibleMembers.length === 0 ? (
                  <AdminEmptyState
                    icon={Users}
                    title="لا يوجد أعضاء مطابقون"
                    description="جرّب البحث برقم حساب مختلف أو تغيير الفلتر المحدد."
                    action={
                      memberSearch || memberFilter !== 'all'
                        ? {
                            label: 'إعادة ضبط البحث',
                            onClick: () => {
                              setMemberSearch('');
                              setMemberFilter('all');
                            },
                          }
                        : undefined
                    }
                  />
                ) : (
                  <div className="rounded-xl border border-white/[0.08] bg-[#111118] overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-right text-xs">
                        <thead className="border-b border-white/[0.07] text-[11px] font-semibold text-[#8C8F9E] bg-[#0F0F16]">
                          <tr>
                            <th className="py-3 px-4 font-semibold">العضو</th>
                            <th className="py-3 px-3 font-semibold hidden sm:table-cell">المعرّف</th>
                            <th className="py-3 px-3 font-semibold hidden md:table-cell">VIP / النقاط</th>
                            <th className="py-3 px-3 font-semibold hidden lg:table-cell">الرتبة</th>
                            <th className="py-3 px-3 font-semibold">الحالة</th>
                            <th className="py-3 px-4 font-semibold text-left">إجراءات</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.05]">
                          {visibleMembers.map((m) => {
                            const roleMeta = ROLE_META[m.role] || ROLE_META.member;
                            return (
                              <tr
                                key={m.id}
                                className="hover:bg-white/[0.03] transition-colors"
                              >
                                <td className="py-3 px-4">
                                  <button
                                    type="button"
                                    onClick={() => openEditorForUser(m.userProfile)}
                                    className="flex items-center gap-3 text-right min-w-0 cursor-pointer group"
                                  >
                                    <span className="h-9 w-9 rounded-full overflow-hidden bg-white/[0.08] border border-white/[0.12] grid place-items-center text-xs font-bold text-white/80 shrink-0">
                                      {m.avatarUrl ? (
                                        <img
                                          src={m.avatarUrl}
                                          alt=""
                                          loading="lazy"
                                          decoding="async"
                                          className="h-full w-full object-cover"
                                          referrerPolicy="no-referrer"
                                        />
                                      ) : (
                                        m.name.slice(0, 1)
                                      )}
                                    </span>
                                    <span className="min-w-0">
                                      <span className="block font-bold text-white group-hover:text-[#2DD4BF] transition-colors truncate max-w-[160px] sm:max-w-[220px]">
                                        {m.name}
                                      </span>
                                      <span className="sm:hidden block text-[11px] text-[#8C8F9E] tabular-nums">
                                        ID {formatPublicId(m.publicId)} · {roleMeta.label}
                                      </span>
                                    </span>
                                  </button>
                                </td>
                                <td className="py-3 px-3 hidden sm:table-cell whitespace-nowrap">
                                  <button
                                    type="button"
                                    onClick={() => void handleCopyId(m.publicId)}
                                    title="نسخ المعرّف"
                                    className="inline-flex items-center gap-1.5 text-[#C8CAD6] hover:text-white font-mono tabular-nums cursor-pointer"
                                  >
                                    <span>{formatPublicId(m.publicId)}</span>
                                    <Copy className="h-3 w-3 text-[#6B6E7D]" />
                                  </button>
                                </td>
                                <td className="py-3 px-3 hidden md:table-cell whitespace-nowrap tabular-nums">
                                  {m.vipLevel > 0 ? (
                                    <span className="inline-flex items-center gap-1 font-bold text-[#F5B82E]">
                                      <Crown className="h-3.5 w-3.5" />
                                      VIP {numberFormat.format(m.vipLevel)}
                                    </span>
                                  ) : (
                                    <span className="text-[#6B6E7D]">VIP 0</span>
                                  )}
                                  <span className="block text-[10px] text-[#6B6E7D]">
                                    {numberFormat.format(m.points)} نقطة
                                  </span>
                                </td>
                                <td className="py-3 px-3 hidden lg:table-cell whitespace-nowrap">
                                  <span className={`font-semibold ${roleMeta.textClass}`}>
                                    {roleMeta.label}
                                  </span>
                                </td>
                                <td className="py-3 px-3 whitespace-nowrap">
                                  <span className={`font-semibold ${statusTextClass[m.status]}`}>
                                    {statusLabels[m.status]}
                                  </span>
                                </td>
                                <td className="py-3 px-4 text-left whitespace-nowrap">
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => openEditorForUser(m.userProfile)}
                                      className="h-8 px-3 rounded-md border border-white/[0.12] bg-white/[0.04] hover:bg-white/[0.1] text-xs font-semibold text-white cursor-pointer transition-colors"
                                    >
                                      إدارة
                                    </button>
                                    {onOpenUserProfile && (
                                      <button
                                        type="button"
                                        onClick={() => onOpenUserProfile(m.id)}
                                        aria-label={`عرض ملف ${m.name}`}
                                        className="h-8 w-8 rounded-md border border-white/[0.08] hover:bg-white/[0.08] text-[#8C8F9E] hover:text-white grid place-items-center cursor-pointer transition-colors"
                                      >
                                        <ExternalLink className="h-3.5 w-3.5" />
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                    {hasMoreUsers && (
                      <div className="py-3 border-t border-white/[0.06] flex justify-center">
                        <SecondaryButton
                          size="sm"
                          disabled={loadingMoreUsers}
                          onClick={() => void handleLoadMoreUsers()}
                        >
                          {loadingMoreUsers ? 'جاري التحميل...' : 'تحميل المزيد'}
                        </SecondaryButton>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* TAB: REPORTS */}
            {activeTab === 'reports' && (
              <div className="space-y-4">
                <div className="flex flex-col md:flex-row md:items-center gap-3">
                  <AdminSearchInput
                    value={reportSearch}
                    onChange={setReportSearch}
                    placeholder="ابحث بالسبب أو اسم العضو أو التفاصيل..."
                  />
                  <AdminFilterBar
                    ariaLabel="تصفية البلاغات"
                    activeId={reportFilter}
                    onSelect={setReportFilter}
                    items={[
                      { id: 'pending', label: 'المعلقة', count: reportCounts.pending },
                      { id: 'all', label: 'الكل', count: reportCounts.all },
                      { id: 'closed', label: 'المغلقة', count: reportCounts.closed },
                    ]}
                  />
                </div>

                {loadingState.reports ? (
                  <AdminSkeletonRows count={5} heightClass="h-20" />
                ) : filteredReports.length === 0 ? (
                  <AdminEmptyState
                    icon={Flag}
                    title="لا توجد بلاغات مطابقة"
                    description="لم يتم العثور على بلاغات تطابق الفلتر أو عبارة البحث."
                  />
                ) : (
                  <div className="divide-y divide-white/[0.07] rounded-xl border border-white/[0.08] bg-[#111118] overflow-hidden">
                    {filteredReports.map((rep) => {
                      const reporter = usersById[rep.reporterId];
                      const targetUser = rep.targetUserId ? usersById[rep.targetUserId] : null;
                      const linkedRoom = rep.roomId ? roomsById[rep.roomId] : undefined;
                      const statusMeta = REPORT_STATUS_META[rep.status] || REPORT_STATUS_META.open;
                      const isBusy = busyReportId === rep.id;

                      return (
                        <article
                          key={rep.id}
                          className="p-4 sm:px-5 space-y-3 hover:bg-white/[0.02] transition-colors"
                        >
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                              <span className="font-bold text-white text-sm">
                                {REASON_LABELS[rep.reason] || rep.reason}
                              </span>
                              <span className="text-[#6B6E7D]">·</span>
                              <span className={`font-semibold ${statusMeta.textClass}`}>
                                {statusMeta.label}
                              </span>
                              <span className="text-[#6B6E7D]">·</span>
                              <span className="text-[#6B6E7D] tabular-nums">
                                {formatTimeAgo(rep.createdAt)}
                              </span>
                            </div>
                            <p className="text-xs text-[#C8CAD6] leading-relaxed">
                              {rep.details || 'بدون تفاصيل إضافية'}
                            </p>
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#8C8F9E]">
                              <span>
                                المبلِّغ:{' '}
                                {reporter
                                  ? `${reporter.displayName} (${formatPublicId(reporter.publicId)})`
                                  : rep.reporterId.slice(0, 10)}
                              </span>
                              {rep.targetUserId && (
                                <>
                                  <span>·</span>
                                  <span>
                                    ضد:{' '}
                                    {targetUser
                                      ? `${targetUser.displayName} (${formatPublicId(targetUser.publicId)})`
                                      : rep.targetUserId.slice(0, 10)}
                                  </span>
                                </>
                              )}
                              {rep.roomId && (
                                <>
                                  <span>·</span>
                                  <span>الغرفة: {linkedRoom ? linkedRoom.title : rep.roomId}</span>
                                </>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {targetUser && (
                              <>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => openEditorForUser(targetUser)}
                                  className="h-8 px-3 rounded-md border border-white/[0.12] bg-white/[0.04] hover:bg-white/[0.09] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors"
                                >
                                  <Shield className="h-3.5 w-3.5 text-[#F5B82E]" />
                                  <span>إدارة العضو</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    setWarningTarget({
                                      user: targetUser,
                                      initialCategory:
                                        rep.reason === 'underage' ? 'other' : rep.reason,
                                      initialReason:
                                        rep.details?.trim() ||
                                        `بلاغ: ${REASON_LABELS[rep.reason] || rep.reason}`,
                                    })
                                  }
                                  className="h-8 px-3 rounded-md border border-amber-500/35 bg-amber-500/10 hover:bg-amber-500/20 text-amber-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors"
                                >
                                  <AlertTriangle className="h-3.5 w-3.5" />
                                  <span>إصدار إنذار</span>
                                </button>
                              </>
                            )}

                            {linkedRoom && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => {
                                  setActiveTab('rooms');
                                  setRoomFilter('all');
                                  setRoomSearch(linkedRoom.title);
                                }}
                                className="h-8 px-3 rounded-md border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 hover:bg-[#2DD4BF]/20 text-[#2DD4BF] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors"
                              >
                                <Radio className="h-3.5 w-3.5" />
                                <span>عرض الغرفة</span>
                              </button>
                            )}

                            {rep.status === 'open' && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleUpdateReport(rep, 'reviewing')}
                                className="h-8 px-3 rounded-md border border-amber-400/30 bg-amber-400/10 hover:bg-amber-400/20 text-amber-200 text-xs font-semibold cursor-pointer disabled:opacity-50 transition-colors"
                              >
                                قيد المراجعة
                              </button>
                            )}

                            {rep.status !== 'resolved' && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleUpdateReport(rep, 'resolved')}
                                className="h-8 px-3 rounded-md border border-[#2DD4BF]/35 bg-[#2DD4BF]/12 hover:bg-[#2DD4BF]/22 text-[#5EEAD4] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                <span>{isBusy ? 'جاري...' : 'تم الحل'}</span>
                              </button>
                            )}

                            {rep.status !== 'dismissed' && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleUpdateReport(rep, 'dismissed')}
                                className="h-8 px-3 rounded-md border border-white/[0.09] hover:bg-white/[0.07] text-[#8C8F9E] hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors"
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                <span>رفض</span>
                              </button>
                            )}
                          </div>
                        </article>
                      );
                    })}
                    {hasMoreReports && (
                      <div className="py-3 flex justify-center">
                        <SecondaryButton
                          size="sm"
                          disabled={loadingMoreReports}
                          onClick={() => void handleLoadMoreReports()}
                        >
                          {loadingMoreReports ? 'جاري التحميل...' : 'تحميل المزيد'}
                        </SecondaryButton>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* TAB: ROOMS */}
            {activeTab === 'rooms' && (
              <div className="space-y-4">
                <div className="flex flex-col md:flex-row md:items-center gap-3">
                  <AdminSearchInput
                    value={roomSearch}
                    onChange={setRoomSearch}
                    placeholder="ابحث باسم الغرفة أو المالك أو المعرّف..."
                  />
                  <AdminFilterBar
                    ariaLabel="تصفية الغرف"
                    activeId={roomFilter}
                    onSelect={setRoomFilter}
                    items={[
                      { id: 'all', label: 'الكل', count: roomCounts.all },
                      { id: 'active', label: 'النشطة', count: roomCounts.active },
                      { id: 'featured', label: 'المميزة', count: roomCounts.featured },
                      { id: 'inactive', label: 'المتوقفة', count: roomCounts.inactive },
                    ]}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-[#8C8F9E] tabular-nums">
                    {numberFormat.format(filteredRooms.length)} غرفة معروضة
                  </span>
                  <div className="flex items-center gap-2">
                    {stats.activeRooms > 0 && (
                      <button
                        type="button"
                        onClick={() => setConfirmState({ kind: 'disable_all_rooms' })}
                        className="h-9 px-3 rounded-lg border border-rose-500/35 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <PowerOff className="h-3.5 w-3.5" />
                        <span>تعطيل النشطة</span>
                      </button>
                    )}
                    {roomCounts.inactive > 0 && (
                      <button
                        type="button"
                        onClick={() => setConfirmState({ kind: 'enable_all_rooms' })}
                        className="h-9 px-3 rounded-lg border border-[#2DD4BF]/35 bg-[#2DD4BF]/10 hover:bg-[#2DD4BF]/20 text-[#2DD4BF] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <Power className="h-3.5 w-3.5" />
                        <span>تفعيل المتوقفة</span>
                      </button>
                    )}
                  </div>
                </div>

                {loadingState.rooms ? (
                  <AdminSkeletonRows count={6} heightClass="h-16" />
                ) : filteredRooms.length === 0 ? (
                  <AdminEmptyState
                    icon={Radio}
                    title="لا توجد غرف مطابقة"
                    description="جرّب تغيير البحث أو الفلتر المحدد."
                  />
                ) : (
                  <div className="rounded-xl border border-white/[0.08] bg-[#111118] overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-right text-xs">
                        <thead className="border-b border-white/[0.07] text-[11px] font-semibold text-[#8C8F9E] bg-[#0F0F16]">
                          <tr>
                            <th className="py-3 px-4 font-semibold">الغرفة</th>
                            <th className="py-3 px-3 font-semibold hidden md:table-cell">المالك</th>
                            <th className="py-3 px-3 font-semibold hidden sm:table-cell">المتواجدون</th>
                            <th className="py-3 px-3 font-semibold">الحالة</th>
                            <th className="py-3 px-4 font-semibold text-left">التحكم</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.05]">
                          {filteredRooms.map((rm) => {
                            const isStarter = STARTER_ROOM_IDS.includes(rm.id);
                            const isBusy = busyRoomId === rm.id;
                            return (
                              <tr key={rm.id} className="hover:bg-white/[0.025] transition-colors">
                                <td className="py-3 px-4">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <span className="font-bold text-white truncate max-w-[180px] sm:max-w-[260px]">
                                      {rm.title}
                                    </span>
                                    {rm.isPrivate && (
                                      <Lock className="h-3.5 w-3.5 text-[#F5B82E] shrink-0" />
                                    )}
                                  </div>
                                  <p className="mt-0.5 text-[11px] text-[#6B6E7D] tabular-nums truncate">
                                    #{formatShortRoomId(rm.id)} · {rm.category}
                                    {isStarter ? ' · رئيسية' : ''}
                                    {rm.isFeatured ? ' · مميزة' : ''}
                                  </p>
                                </td>
                                <td className="py-3 px-3 hidden md:table-cell text-[#C8CAD6] whitespace-nowrap">
                                  {rm.ownerName}
                                </td>
                                <td className="py-3 px-3 hidden sm:table-cell font-bold text-white tabular-nums whitespace-nowrap">
                                  {numberFormat.format(rm.memberCount || 0)}
                                </td>
                                <td className="py-3 px-3 whitespace-nowrap">
                                  <span
                                    className={`font-semibold ${
                                      rm.isActive ? 'text-emerald-400' : 'text-rose-400'
                                    }`}
                                  >
                                    {rm.isActive ? 'نشطة' : 'متوقفة'}
                                  </span>
                                </td>
                                <td className="py-3 px-4 text-left whitespace-nowrap">
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      title={rm.isFeatured ? 'إلغاء التمييز' : 'تمييز الغرفة'}
                                      aria-label={rm.isFeatured ? 'إلغاء التمييز' : 'تمييز الغرفة'}
                                      onClick={() => void handleToggleRoomFeature(rm)}
                                      className={`h-8 w-8 rounded-md border grid place-items-center cursor-pointer transition-colors disabled:opacity-50 ${
                                        rm.isFeatured
                                          ? 'border-[#F5B82E]/50 bg-[#F5B82E]/15 text-[#F5B82E]'
                                          : 'border-white/[0.09] text-[#8C8F9E] hover:text-white hover:bg-white/[0.07]'
                                      }`}
                                    >
                                      <Pin className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() => void handleToggleRoomActive(rm)}
                                      className={`h-8 px-2.5 rounded-md border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors disabled:opacity-50 ${
                                        rm.isActive
                                          ? 'border-rose-500/35 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20'
                                          : 'border-[#2DD4BF]/35 bg-[#2DD4BF]/12 text-[#2DD4BF] hover:bg-[#2DD4BF]/22'
                                      }`}
                                    >
                                      {rm.isActive ? (
                                        <PowerOff className="h-3 w-3" />
                                      ) : (
                                        <Power className="h-3 w-3" />
                                      )}
                                      <span className="hidden sm:inline">
                                        {rm.isActive ? 'تعطيل' : 'تفعيل'}
                                      </span>
                                    </button>
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      title="حذف الغرفة"
                                      aria-label="حذف الغرفة"
                                      onClick={() => setConfirmState({ kind: 'delete_room', room: rm })}
                                      className="h-8 w-8 rounded-md border border-rose-500/30 text-rose-400 hover:bg-rose-500/15 grid place-items-center cursor-pointer transition-colors disabled:opacity-50"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                    {hasMoreRooms && (
                      <div className="py-3 border-t border-white/[0.06] flex justify-center">
                        <SecondaryButton
                          size="sm"
                          disabled={loadingMoreRooms}
                          onClick={() => void handleLoadMoreRooms()}
                        >
                          {loadingMoreRooms ? 'جاري التحميل...' : 'تحميل المزيد'}
                        </SecondaryButton>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* TAB: SECURITY */}
            {activeTab === 'security' && (
              <AdminSecurityTab
                actor={actor}
                securityConfig={securityConfig}
                usersById={usersById}
              />
            )}

            {/* TAB: AUDIT LOG */}
            {activeTab === 'log' && (
              <div className="space-y-4">
                <div className="flex flex-col md:flex-row md:items-center gap-3">
                  <AdminSearchInput
                    value={logSearch}
                    onChange={setLogSearch}
                    placeholder="ابحث بالعملية أو اسم العضو أو المنفّذ..."
                  />
                  <AdminFilterBar
                    ariaLabel="تصفية السجل"
                    activeId={logFilter}
                    onSelect={setLogFilter}
                    items={[
                      { id: 'all', label: 'الكل' },
                      { id: 'economy', label: 'VIP والعملات' },
                      { id: 'moderation', label: 'الرتب والحظر' },
                      { id: 'security', label: 'الأمان والإنذارات' },
                      { id: 'content', label: 'البلاغات والغرف' },
                    ]}
                  />
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#8C8F9E] tabular-nums">
                    {numberFormat.format(filteredLogs.length)} عملية مسجلة
                  </span>
                  {filteredLogs.length > 0 && (
                    <button
                      type="button"
                      onClick={async () => {
                        const summary = filteredLogs
                          .slice(0, 50)
                          .map(
                            (lg) =>
                              `[${formatTimeAgo(lg.createdAt)}] ${lg.action} · ${lg.targetName} — ${lg.details} (بواسطة: ${lg.actorName})`
                          )
                          .join('\n');
                        try {
                          await navigator.clipboard.writeText(summary);
                          showToast('تم نسخ ملخص السجل إلى الحافظة.', 'success');
                        } catch {
                          showToast('تعذر النسخ التلقائي للسجل.', 'error');
                        }
                      }}
                      className="h-8 px-3 rounded-md border border-white/[0.1] bg-[#111118] hover:bg-white/[0.07] text-xs font-semibold text-[#E2E4EC] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Copy className="h-3.5 w-3.5 text-[#2DD4BF]" />
                      <span>نسخ الملخص</span>
                    </button>
                  )}
                </div>

                {loadingState.logs ? (
                  <AdminSkeletonRows count={6} heightClass="h-14" />
                ) : filteredLogs.length === 0 ? (
                  <AdminEmptyState
                    icon={History}
                    title="سجل الإجراءات فارغ"
                    description="لا توجد عمليات مطابقة للبحث أو الفلتر المحدد."
                  />
                ) : (
                  <div className="rounded-xl border border-white/[0.08] bg-[#111118] overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-right text-xs">
                        <thead className="border-b border-white/[0.07] text-[11px] font-semibold text-[#8C8F9E] bg-[#0F0F16]">
                          <tr>
                            <th className="py-3 px-4 font-semibold">الإجراء</th>
                            <th className="py-3 px-3 font-semibold">الهدف</th>
                            <th className="py-3 px-3 font-semibold hidden md:table-cell">التفاصيل</th>
                            <th className="py-3 px-3 font-semibold hidden sm:table-cell">المنفّذ</th>
                            <th className="py-3 px-4 font-semibold text-left">الوقت</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.05]">
                          {filteredLogs.map((lg) => (
                            <tr key={lg.id} className="hover:bg-white/[0.025] transition-colors">
                              <td className="py-3 px-4 font-semibold text-[#F5B82E] whitespace-nowrap">
                                {lg.action}
                              </td>
                              <td className="py-3 px-3 font-medium text-white whitespace-nowrap">
                                {lg.targetName}
                              </td>
                              <td className="py-3 px-3 text-[#9A9CAE] max-w-sm hidden md:table-cell">
                                {lg.details}
                              </td>
                              <td className="py-3 px-3 text-[#8C8F9E] whitespace-nowrap hidden sm:table-cell">
                                {lg.actorName}
                              </td>
                              <td className="py-3 px-4 text-[#6B6E7D] tabular-nums whitespace-nowrap text-left">
                                {formatTimeAgo(lg.createdAt)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {hasMoreLogs && (
                      <div className="py-3 border-t border-white/[0.06] flex justify-center">
                        <SecondaryButton
                          size="sm"
                          disabled={loadingMoreLogs}
                          onClick={() => void handleLoadMoreLogs()}
                        >
                          {loadingMoreLogs ? 'جاري التحميل...' : 'تحميل المزيد'}
                        </SecondaryButton>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* TAB: GLOBAL ID SETTINGS */}
            {activeTab === 'settings' && (
              <section className="max-w-3xl rounded-xl border border-white/[0.08] bg-[#111118] overflow-hidden">
                <div className="px-5 py-4 border-b border-white/[0.07] flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-bold text-white flex items-center gap-2">
                      <KeyRound className="h-4 w-4 text-[#2DD4BF]" />
                      <span>إعدادات المعرفات للحسابات الجديدة</span>
                    </h2>
                    <p className="mt-0.5 text-xs text-[#8C8F9E]">
                      تُطبَّق هذه الإعدادات تلقائياً على الحسابات الجديدة فقط دون المساس بالحسابات الحالية.
                    </p>
                  </div>
                  <div className="rounded-lg border border-white/[0.09] bg-[#09090E] px-3 py-1.5 flex items-center gap-2">
                    <span className="text-[11px] text-[#8C8F9E]">معاينة:</span>
                    <PublicIdBadge
                      publicId={
                        draftDefaultLength === 3
                          ? 842
                          : draftDefaultLength === 4
                            ? 8429
                            : draftDefaultLength === 5
                              ? 84291
                              : draftDefaultLength === 6
                                ? 842915
                                : draftDefaultLength === 8
                                  ? 84291537
                                  : 8429153720
                      }
                      styleId={draftDefaultStyle}
                      size="sm"
                    />
                  </div>
                </div>

                <div className="p-5 space-y-6">
                  <div className="space-y-2">
                    <span className="block text-xs font-semibold text-[#C8CAD6]">
                      عدد أرقام المعرّف الافتراضي
                    </span>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                      {PUBLIC_ID_LENGTH_OPTIONS.map((len) => {
                        const active = draftDefaultLength === len;
                        return (
                          <button
                            key={len}
                            type="button"
                            onClick={() => setDraftDefaultLength(len)}
                            className={`h-10 rounded-lg border text-xs font-bold tabular-nums transition-colors cursor-pointer ${
                              active
                                ? 'border-[#2DD4BF] bg-[#2DD4BF]/15 text-[#5EEAD4]'
                                : 'border-white/[0.09] bg-[#09090E] text-[#9A9CAE] hover:text-white'
                            }`}
                          >
                            {len} أرقام
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <span className="block text-xs font-semibold text-[#C8CAD6]">
                      نمط شارة المعرّف الافتراضي
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {PUBLIC_ID_STYLES.map((st) => {
                        const active = draftDefaultStyle === st.id;
                        return (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => setDraftDefaultStyle(st.id)}
                            className={`h-10 px-3 rounded-lg border text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                              active
                                ? 'border-[#F5B82E]/75 bg-[#F5B82E]/12 text-[#FDE68A]'
                                : 'border-white/[0.09] bg-[#09090E] text-[#9A9CAE] hover:text-white'
                            }`}
                          >
                            <span
                              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                                st.id === 'monochrome' || st.id === 'graphite' ? 'border border-white/50' : ''
                              }`}
                              style={
                                st.previewGradient
                                  ? { background: st.previewGradient }
                                  : { backgroundColor: st.previewSwatch }
                              }
                            />
                            <span className="truncate">{st.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-white/[0.07] flex justify-end">
                    <GoldButton
                      size="sm"
                      disabled={
                        savingIdSettings ||
                        (draftDefaultLength === publicIdSettings.defaultLength &&
                          draftDefaultStyle === publicIdSettings.defaultStyle)
                      }
                      onClick={() => void handleSaveGlobalIdSettings()}
                    >
                      {savingIdSettings ? 'جاري الحفظ...' : 'حفظ الإعدادات'}
                    </GoldButton>
                  </div>
                </div>
              </section>
            )}
          </div>
        </main>
      </div>

      {/* Tabbed Member Editor Drawer */}
      <AdminMemberEditorModal
        open={Boolean(editingUser)}
        editingUser={editingUser}
        actorId={actor.id}
        onClose={() => {
          if (!confirmState) setEditingUser(null);
        }}
        onOpenUserProfile={onOpenUserProfile}
        targetBalance={targetBalance}
        balanceStatus={balanceStatus}
        customCoinsDelta={customCoinsDelta}
        setCustomCoinsDelta={setCustomCoinsDelta}
        onGrantCoins={handleGrantCoins}
        selectedVipLevel={selectedVipLevel}
        customPointsInput={customPointsInput}
        vipChanged={vipChanged}
        onSelectVipPreset={handleSelectVipPreset}
        onChangeCustomPoints={(raw) => {
          setCustomPointsInput(raw);
          const n = Number(raw);
          if (Number.isFinite(n) && n >= 0) setSelectedVipLevel(vipLevelFor(n));
        }}
        onSaveVip={handleSaveVip}
        selectedDisplayLevelOverride={selectedDisplayLevelOverride}
        displayLevelChanged={displayLevelChanged}
        onChangeDisplayLevelOverride={setSelectedDisplayLevelOverride}
        onSaveDisplayLevel={handleSaveDisplayLevel}
        customPublicIdInput={customPublicIdInput}
        selectedPublicIdLength={selectedPublicIdLength}
        selectedPublicIdStyle={selectedPublicIdStyle}
        publicIdServerError={publicIdServerError}
        publicIdValidation={publicIdValidation}
        publicIdChanged={publicIdChanged}
        onChangePublicIdInput={(normalized) => {
          setCustomPublicIdInput(normalized);
          if (PUBLIC_ID_LENGTH_OPTIONS.includes(normalized.length as PublicIdLength)) {
            setSelectedPublicIdLength(normalized.length as PublicIdLength);
          } else if (normalized.length > 0) {
            setSelectedPublicIdLength('custom');
          }
          setPublicIdServerError('');
        }}
        onSelectPublicIdLength={(len) => {
          setSelectedPublicIdLength(len);
          setPublicIdServerError('');
        }}
        onSelectPublicIdStyle={setSelectedPublicIdStyle}
        onGenerateRandomPublicId={handleGenerateRandomPublicId}
        onSavePublicId={handleSavePublicId}
        selectedRole={selectedRole}
        onRequestRoleChange={handleRequestRoleChange}
        selectedStaffBadgeId={selectedStaffBadgeId}
        customStaffBadgeTitle={customStaffBadgeTitle}
        staffPreviewVariant={staffPreviewVariant}
        staffBadgeChanged={staffBadgeChanged}
        onSelectStaffBadgeId={setSelectedStaffBadgeId}
        onChangeCustomStaffBadgeTitle={setCustomStaffBadgeTitle}
        onSelectStaffPreviewVariant={setStaffPreviewVariant}
        onSaveStaffBadge={handleSaveStaffBadge}
        busyKey={busyKey}
        onRequestBanToggle={handleRequestBanToggle}
        onOpenWarning={(payload) => setWarningTarget(payload)}
        onInvalidCoinsToast={() => showToast('أدخل مبلغاً صحيحاً غير صفري.', 'error')}
      />

      <IssueWarningSheet
        open={Boolean(warningTarget)}
        onClose={() => setWarningTarget(null)}
        actor={actor}
        target={warningTarget?.user || null}
        autoBanStrikeLimit={securityConfig.autoBanStrikeLimit}
        initialCategory={warningTarget?.initialCategory}
        initialReason={warningTarget?.initialReason}
        onIssued={(res) => {
          if (res.autoBanned && editingUser && warningTarget?.user.id === editingUser.id) {
            setEditingUser({ ...editingUser, isBanned: true });
          }
        }}
      />

      <QuickAdminControlsSheet
        open={quickSheetOpen}
        onClose={() => setQuickSheetOpen(false)}
        actor={actor}
        initialMode={quickSheetMode}
        onChanged={() => setStatsRefreshTick((t) => t + 1)}
      />

      <ConfirmDialogModal
        open={Boolean(confirmState && confirmDialogConfig)}
        onClose={() => {
          if (!confirmBusy) setConfirmState(null);
        }}
        title={confirmDialogConfig?.title || ''}
        message={confirmDialogConfig?.message || ''}
        confirmLabel={confirmDialogConfig?.confirmLabel || 'تأكيد'}
        tone={confirmDialogConfig?.tone || 'teal'}
        loading={confirmBusy}
        onConfirm={executeConfirmAction}
      />
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(panel, document.body) : panel;
};
