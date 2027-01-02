import React, { useEffect, useState } from 'react';
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import {
  ArrowLeft,
  CheckCircle2,
  Flag,
  Gem,
  Megaphone,
  PowerOff,
  Radio,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { db } from '../../firebase';
import {
  AdminAuditLog,
  UserProfile,
  UserReport,
  VoiceRoom,
  formatShortRoomId,
  formatTimeAgo,
} from '../../types/app';
import {
  AdminDashboardStats,
  MemberFilterId,
  REASON_LABELS,
  REPORT_STATUS_META,
  TabId,
  numberFormat,
} from './adminShared';

interface AdminOverviewTabProps {
  stats: AdminDashboardStats;
  onNavigateTab: (tab: TabId, memberFilter?: MemberFilterId) => void;
  onOpenQuickBroadcast: () => void;
  onOpenQuickRooms: () => void;
  onResolveReport?: (rep: UserReport, status: 'reviewing' | 'resolved' | 'dismissed') => void;
  usersById: Record<string, UserProfile>;
}

export const AdminOverviewTab: React.FC<AdminOverviewTabProps> = ({
  stats,
  onNavigateTab,
  onOpenQuickBroadcast,
  onOpenQuickRooms,
  onResolveReport,
  usersById,
}) => {
  const [recentReports, setRecentReports] = useState<UserReport[]>([]);
  const [topRooms, setTopRooms] = useState<VoiceRoom[]>([]);
  const [recentLogs, setRecentLogs] = useState<AdminAuditLog[]>([]);
  const [loading, setLoading] = useState({ reports: true, rooms: true, logs: true });

  useEffect(() => {
    const unsubReports = onSnapshot(
      query(collection(db, 'userReports'), orderBy('createdAt', 'desc'), limit(6)),
      (snap) => {
        setRecentReports(snap.docs.map((d) => ({ ...(d.data() as Omit<UserReport, 'id'>), id: d.id })));
        setLoading((p) => ({ ...p, reports: false }));
      },
      () => setLoading((p) => ({ ...p, reports: false }))
    );

    const unsubRooms = onSnapshot(
      query(collection(db, 'voiceRooms'), orderBy('memberCount', 'desc'), limit(6)),
      (snap) => {
        setTopRooms(snap.docs.map((d) => ({ ...(d.data() as Omit<VoiceRoom, 'id'>), id: d.id })));
        setLoading((p) => ({ ...p, rooms: false }));
      },
      () => setLoading((p) => ({ ...p, rooms: false }))
    );

    const unsubLogs = onSnapshot(
      query(collection(db, 'adminLogs'), orderBy('createdAt', 'desc'), limit(6)),
      (snap) => {
        setRecentLogs(snap.docs.map((d) => ({ ...(d.data() as Omit<AdminAuditLog, 'id'>), id: d.id })));
        setLoading((p) => ({ ...p, logs: false }));
      },
      () => setLoading((p) => ({ ...p, logs: false }))
    );

    return () => {
      unsubReports();
      unsubRooms();
      unsubLogs();
    };
  }, []);

  const pendingReports = recentReports.filter(
    (r) => r.status === 'open' || r.status === 'reviewing'
  );

  const kpis = [
    {
      label: 'إجمالي الأعضاء',
      value: stats.members,
      meta: 'حساب مسجل',
      icon: Users,
      accent: 'text-[#E2E4EC]',
      onClick: () => onNavigateTab('members', 'all'),
    },
    {
      label: 'أعضاء VIP',
      value: stats.vip,
      meta: 'مستوى 1 فأعلى',
      icon: Gem,
      accent: 'text-[#F5B82E]',
      onClick: () => onNavigateTab('members', 'vip'),
    },
    {
      label: 'بلاغات قيد الانتظار',
      value: stats.reports,
      meta: stats.reports > 0 ? 'تتطلب مراجعة' : 'لا توجد بلاغات معلقة',
      icon: Flag,
      accent: stats.reports > 0 ? 'text-rose-400' : 'text-teal-300',
      onClick: () => onNavigateTab('reports'),
    },
    {
      label: 'الغرف النشطة',
      value: stats.activeRooms,
      meta: 'غرفة متاحة الآن',
      icon: Radio,
      accent: 'text-[#2DD4BF]',
      onClick: () => onNavigateTab('rooms'),
    },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Strip — flat hairline row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x lg:divide-x-reverse divide-white/[0.08] rounded-xl border border-white/[0.08] bg-[#111118] overflow-hidden">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              className="group p-4 sm:p-5 text-right transition-colors hover:bg-white/[0.035] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2DD4BF]/50"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#9A9CAE]">{item.label}</span>
                <Icon className="h-4 w-4 text-[#6B6E7D] transition-colors group-hover:text-[#E2E4EC]" />
              </div>
              <p className={`mt-3 text-2xl sm:text-3xl font-bold tabular-nums tracking-tight ${item.accent}`}>
                {numberFormat.format(item.value)}
              </p>
              <p className="mt-1 text-[11px] text-[#6B6E7D]">{item.meta}</p>
            </button>
          );
        })}
      </div>

      {/* Quick Executive Commands */}
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={onOpenQuickBroadcast}
          className="h-10 px-4 rounded-lg bg-[#F5B82E] hover:bg-[#F5C54D] text-[#09090E] text-xs font-bold inline-flex items-center gap-2 cursor-pointer transition-colors"
        >
          <Megaphone className="h-4 w-4" />
          <span>إرسال إشعار عام</span>
        </button>
        <button
          type="button"
          onClick={onOpenQuickRooms}
          className="h-10 px-4 rounded-lg border border-white/[0.12] bg-[#111118] hover:bg-white/[0.06] text-[#F4F5F8] text-xs font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors"
        >
          <PowerOff className="h-4 w-4 text-rose-400" />
          <span>إدارة سريعة للغرف</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigateTab('security')}
          className="h-10 px-4 rounded-lg border border-white/[0.12] bg-[#111118] hover:bg-white/[0.06] text-[#F4F5F8] text-xs font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors"
        >
          <ShieldAlert className="h-4 w-4 text-[#2DD4BF]" />
          <span>سياسات الحماية</span>
        </button>
      </div>

      {/* 2-Column Operational Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Pending Reports Queue */}
        <section className="xl:col-span-7 flex flex-col rounded-xl border border-white/[0.08] bg-[#111118] overflow-hidden">
          <div className="flex items-center justify-between gap-2 px-4 sm:px-5 py-3.5 border-b border-white/[0.07]">
            <div>
              <h2 className="text-sm font-bold text-white">أحدث البلاغات المعلقة</h2>
              <p className="text-[11px] text-[#8C8F9E]">مراجعة سريعة لأول 6 بلاغات واردة</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('reports')}
              className="text-xs font-semibold text-[#2DD4BF] hover:text-[#5EEAD4] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>عرض الكل</span>
              <ArrowLeft className="h-3.5 w-3.5" />
            </button>
          </div>

          {loading.reports ? (
            <div className="p-4 space-y-2.5">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-12 rounded-lg bg-white/[0.04] animate-pulse" />
              ))}
            </div>
          ) : pendingReports.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-12 px-4 text-center">
              <CheckCircle2 className="h-7 w-7 text-[#2DD4BF]/70" />
              <p className="mt-2.5 text-sm font-bold text-[#E2E4EC]">صندوق البلاغات نظيف</p>
              <p className="mt-1 text-xs text-[#8C8F9E]">
                لا توجد بلاغات مفتوحة تتطلب تدخلاً فورياً في الوقت الحالي.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {pendingReports.slice(0, 5).map((rep) => {
                const st = REPORT_STATUS_META[rep.status] || REPORT_STATUS_META.open;
                const reporterName = usersById[rep.reporterId]?.displayName || 'عضو';
                return (
                  <div
                    key={rep.id}
                    className="px-4 sm:px-5 py-3 flex items-center justify-between gap-3 hover:bg-white/[0.025] transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-bold text-white truncate">
                          {REASON_LABELS[rep.reason] || rep.reason}
                        </span>
                        <span className="text-[#6B6E7D]">·</span>
                        <span className={`font-semibold shrink-0 ${st.textClass}`}>{st.label}</span>
                        <span className="text-[#6B6E7D]">·</span>
                        <span className="text-[#8C8F9E] tabular-nums shrink-0">
                          {formatTimeAgo(rep.createdAt)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#8C8F9E] truncate">
                        {rep.details || `مبلّغ من: ${reporterName}`}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {onResolveReport && (
                        <button
                          type="button"
                          onClick={() => onResolveReport(rep, 'resolved')}
                          className="h-8 px-2.5 rounded-md border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 hover:bg-[#2DD4BF]/20 text-[11px] font-bold text-[#2DD4BF] cursor-pointer transition-colors"
                        >
                          حل سريع
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onNavigateTab('reports')}
                        className="h-8 px-2.5 rounded-md border border-white/[0.1] hover:bg-white/[0.08] text-[11px] font-semibold text-[#C8CAD6] cursor-pointer transition-colors"
                      >
                        مراجعة
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Top Active Rooms */}
        <section className="xl:col-span-5 flex flex-col rounded-xl border border-white/[0.08] bg-[#111118] overflow-hidden">
          <div className="flex items-center justify-between gap-2 px-4 sm:px-5 py-3.5 border-b border-white/[0.07]">
            <div>
              <h2 className="text-sm font-bold text-white">أكثر الغرف تواجداً</h2>
              <p className="text-[11px] text-[#8C8F9E]">مرتبة حسب عدد الأعضاء الآن</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('rooms')}
              className="text-xs font-semibold text-[#2DD4BF] hover:text-[#5EEAD4] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>إدارة الغرف</span>
              <ArrowLeft className="h-3.5 w-3.5" />
            </button>
          </div>

          {loading.rooms ? (
            <div className="p-4 space-y-2.5">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-11 rounded-lg bg-white/[0.04] animate-pulse" />
              ))}
            </div>
          ) : topRooms.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-12 px-4 text-center">
              <Radio className="h-7 w-7 text-[#6B6E7D]" />
              <p className="mt-2.5 text-sm font-bold text-[#E2E4EC]">لا توجد غرف مسجلة</p>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {topRooms.slice(0, 5).map((rm) => (
                <div
                  key={rm.id}
                  className="px-4 sm:px-5 py-3 flex items-center justify-between gap-3 hover:bg-white/[0.025] transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-bold text-white truncate">{rm.title}</span>
                      {!rm.isActive && (
                        <span className="text-[11px] text-rose-400 shrink-0">متوقفة</span>
                      )}
                      {rm.isFeatured && (
                        <span className="text-[11px] text-amber-300 shrink-0">مميزة</span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#8C8F9E] truncate tabular-nums">
                      #{formatShortRoomId(rm.id)} · {rm.ownerName}
                    </p>
                  </div>
                  <div className="text-left shrink-0 tabular-nums">
                    <span className="text-sm font-bold text-[#E2E4EC]">
                      {numberFormat.format(rm.memberCount || 0)}
                    </span>
                    <span className="block text-[10px] text-[#6B6E7D]">متواجد</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Recent Admin Audit Feed */}
      <section className="rounded-xl border border-white/[0.08] bg-[#111118] overflow-hidden">
        <div className="flex items-center justify-between gap-2 px-4 sm:px-5 py-3.5 border-b border-white/[0.07]">
          <div>
            <h2 className="text-sm font-bold text-white">آخر الإجراءات الإدارية</h2>
            <p className="text-[11px] text-[#8C8F9E]">أحدث العمليات المسجلة في سجل الرقابة</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('log')}
            className="text-xs font-semibold text-[#2DD4BF] hover:text-[#5EEAD4] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>السجل الكامل</span>
            <ArrowLeft className="h-3.5 w-3.5" />
          </button>
        </div>

        {loading.logs ? (
          <div className="p-4 space-y-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-10 rounded-lg bg-white/[0.04] animate-pulse" />
            ))}
          </div>
        ) : recentLogs.length === 0 ? (
          <div className="py-10 text-center text-xs text-[#8C8F9E]">
            لا توجد إجراءات إدارية مسجلة بعد.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="border-b border-white/[0.06] text-[11px] font-semibold text-[#8C8F9E]">
                <tr>
                  <th className="py-2.5 px-4 sm:px-5 font-semibold">العملية</th>
                  <th className="py-2.5 px-3 font-semibold">الهدف</th>
                  <th className="py-2.5 px-3 font-semibold hidden md:table-cell">التفاصيل</th>
                  <th className="py-2.5 px-3 font-semibold hidden sm:table-cell">المنفّذ</th>
                  <th className="py-2.5 px-4 sm:px-5 font-semibold text-left">الوقت</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {recentLogs.map((lg) => (
                  <tr key={lg.id} className="hover:bg-white/[0.025] transition-colors">
                    <td className="py-3 px-4 sm:px-5 font-semibold text-[#F5B82E] whitespace-nowrap">
                      {lg.action}
                    </td>
                    <td className="py-3 px-3 text-white font-medium whitespace-nowrap">
                      {lg.targetName}
                    </td>
                    <td className="py-3 px-3 text-[#9A9CAE] max-w-xs truncate hidden md:table-cell">
                      {lg.details}
                    </td>
                    <td className="py-3 px-3 text-[#8C8F9E] whitespace-nowrap hidden sm:table-cell">
                      {lg.actorName}
                    </td>
                    <td className="py-3 px-4 sm:px-5 text-[#6B6E7D] tabular-nums whitespace-nowrap text-left">
                      {formatTimeAgo(lg.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
