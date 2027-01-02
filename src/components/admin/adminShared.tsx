import React from 'react';
import {
  FileText,
  Flag,
  LayoutDashboard,
  KeyRound,
  Radio,
  Search,
  ShieldAlert,
  Users,
  X,
} from 'lucide-react';
import { OperationType, handleFirestoreError } from '../../firebase';
import { PublicIdStyleId, UserProfile, UserReport, VoiceRoom } from '../../types/app';

export type AdminMemberStatus = 'online' | 'offline' | 'suspended';

export interface AdminDashboardMember {
  id: string;
  name: string;
  points: number;
  vipLevel: number;
  status: AdminMemberStatus;
  avatarUrl?: string;
  publicId: number;
  role: UserProfile['role'];
  userProfile: UserProfile;
}

export interface AdminDashboardStats {
  members: number;
  vip: number;
  reports: number;
  activeRooms: number;
}

export type TabId =
  | 'overview'
  | 'members'
  | 'reports'
  | 'rooms'
  | 'security'
  | 'log'
  | 'settings';

export type MemberFilterId = 'all' | 'online' | 'offline' | 'vip' | 'suspended';
export type ReportFilterId = 'pending' | 'all' | 'closed';
export type RoomFilterId = 'all' | 'active' | 'featured' | 'inactive';
export type LogFilterId = 'all' | 'economy' | 'moderation' | 'security' | 'content';

export type ConfirmState =
  | {
      kind: 'delete_room';
      room: VoiceRoom;
    }
  | {
      kind: 'toggle_ban';
      user: UserProfile;
      nextBan: boolean;
    }
  | {
      kind: 'change_role';
      user: UserProfile;
      nextRole: UserProfile['role'];
    }
  | {
      kind: 'update_public_id';
      user: UserProfile;
      nextPublicId: number;
      nextStyle: PublicIdStyleId;
    }
  | {
      kind: 'disable_all_rooms';
    }
  | {
      kind: 'enable_all_rooms';
    };

export const numberFormat = new Intl.NumberFormat('en-US');
export const ADMIN_PAGE_SIZE = 40;

export const ADMIN_NAV_GROUPS: Array<{
  title: string;
  items: Array<{
    id: TabId;
    label: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string }>;
  }>;
}> = [
  {
    title: 'الرئيسية',
    items: [
      {
        id: 'overview',
        label: 'نظرة عامة',
        subtitle: 'ملخص الأداء والمهام الفورية',
        icon: LayoutDashboard,
      },
    ],
  },
  {
    title: 'الإدارة والتشغيل',
    items: [
      {
        id: 'members',
        label: 'الأعضاء',
        subtitle: 'إدارة الحسابات، الرتب، الأرصدة و VIP',
        icon: Users,
      },
      {
        id: 'reports',
        label: 'البلاغات',
        subtitle: 'مراجعة الشكاوى واتخاذ الإجراءات',
        icon: Flag,
      },
      {
        id: 'rooms',
        label: 'الغرف الصوتية',
        subtitle: 'التحكم بالتشغيل والتمييز والحذف',
        icon: Radio,
      },
    ],
  },
  {
    title: 'الأمان والنظام',
    items: [
      {
        id: 'security',
        label: 'الأمان والصلاحيات',
        subtitle: 'درع السبام ومصفوفة الصلاحيات والإنذارات',
        icon: ShieldAlert,
      },
      {
        id: 'log',
        label: 'سجل العمليات',
        subtitle: 'توثيق كامل لكل إجراء إداري',
        icon: FileText,
      },
      {
        id: 'settings',
        label: 'إعدادات المعرفات',
        subtitle: 'الطول والنمط الافتراضي للحسابات الجديدة',
        icon: KeyRound,
      },
    ],
  },
];

export const FLAT_ADMIN_TABS = ADMIN_NAV_GROUPS.flatMap((g) => g.items);

export const memberFilters: Array<{ id: MemberFilterId; label: string }> = [
  { id: 'all', label: 'الكل' },
  { id: 'online', label: 'متصل' },
  { id: 'offline', label: 'غير متصل' },
  { id: 'vip', label: 'VIP' },
  { id: 'suspended', label: 'موقوف' },
];

export const statusLabels: Record<AdminMemberStatus, string> = {
  online: 'متصل',
  offline: 'غير متصل',
  suspended: 'موقوف',
};

export const statusTextClass: Record<AdminMemberStatus, string> = {
  online: 'text-emerald-400',
  offline: 'text-[#8C8F9E]',
  suspended: 'text-rose-400',
};

export const REASON_LABELS: Record<UserReport['reason'], string> = {
  spam: 'إزعاج / سبام',
  harassment: 'تحرش أو إساءة',
  hate: 'خطاب كراهية',
  sexual: 'محتوى غير لائق',
  violence: 'عنف أو تهديد',
  underage: 'قاصر',
  other: 'أخرى',
};

export const REPORT_STATUS_META: Record<
  UserReport['status'],
  { label: string; textClass: string; dotClass: string }
> = {
  open: {
    label: 'مفتوح',
    textClass: 'text-rose-400',
    dotClass: 'bg-rose-400',
  },
  reviewing: {
    label: 'قيد المراجعة',
    textClass: 'text-amber-300',
    dotClass: 'bg-amber-300',
  },
  resolved: {
    label: 'تم الحل',
    textClass: 'text-teal-300',
    dotClass: 'bg-teal-300',
  },
  dismissed: {
    label: 'مرفوض',
    textClass: 'text-[#8C8F9E]',
    dotClass: 'bg-[#6B6E7D]',
  },
};

export const ROLE_META: Record<
  UserProfile['role'],
  { label: string; textClass: string }
> = {
  admin: {
    label: 'أدمن',
    textClass: 'text-amber-300',
  },
  moderator: {
    label: 'مشرف',
    textClass: 'text-teal-300',
  },
  member: {
    label: 'عضو',
    textClass: 'text-[#9A9CAE]',
  },
};

export function safeReportFirestoreError(
  err: unknown,
  op: OperationType,
  path: string
): void {
  try {
    handleFirestoreError(err, op, path);
  } catch {
    // Logged without crashing listener thread
  }
}

export const AdminSearchInput: React.FC<{
  value: string;
  onChange: (val: string) => void;
  placeholder: string;
  className?: string;
}> = ({ value, onChange, placeholder, className = '' }) => (
  <label className={`relative block flex-1 min-w-0 ${className}`}>
    <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B6E7D]" />
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="h-10 w-full rounded-lg border border-white/[0.09] bg-[#111118] pr-10 pl-9 text-sm text-[#F4F5F8] outline-none placeholder:text-[#6B6E7D] transition-colors focus:border-[#2DD4BF]/60 focus:bg-[#14141D]"
    />
    {value && (
      <button
        type="button"
        onClick={() => onChange('')}
        aria-label="مسح البحث"
        className="absolute left-1.5 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-md text-[#8C8F9E] hover:bg-white/[0.08] hover:text-white cursor-pointer transition-colors"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    )}
  </label>
);

export function AdminFilterBar<T extends string>({
  items,
  activeId,
  onSelect,
  ariaLabel,
}: {
  items: Array<{ id: T; label: string; count?: number }>;
  activeId: T;
  onSelect: (id: T) => void;
  ariaLabel?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="inline-flex max-w-full items-center gap-0.5 overflow-x-auto rounded-lg border border-white/[0.08] bg-[#111118] p-1 no-scrollbar"
    >
      {items.map((item) => {
        const selected = item.id === activeId;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onSelect(item.id)}
            className={`min-h-[34px] shrink-0 whitespace-nowrap rounded-md px-3 text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
              selected
                ? 'bg-white/[0.11] text-white'
                : 'text-[#8C8F9E] hover:text-[#E2E4EC] hover:bg-white/[0.04]'
            }`}
          >
            <span>{item.label}</span>
            {typeof item.count === 'number' && (
              <span
                className={`tabular-nums text-[11px] ${
                  selected ? 'text-[#2DD4BF]' : 'text-[#6B6E7D]'
                }`}
              >
                {numberFormat.format(item.count)}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export const AdminEmptyState: React.FC<{
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  action?: { label: string; onClick: () => void };
}> = ({ icon: Icon, title, description, action }) => (
  <div className="rounded-xl border border-dashed border-white/[0.12] bg-[#111118]/60 px-6 py-14 text-center">
    <Icon className="mx-auto h-7 w-7 text-[#6B6E7D]" />
    <p className="mt-3 text-sm font-bold text-[#E2E4EC]">{title}</p>
    <p className="mt-1 text-xs text-[#8C8F9E] max-w-sm mx-auto">{description}</p>
    {action && (
      <button
        type="button"
        onClick={action.onClick}
        className="mt-4 h-9 px-4 rounded-lg border border-white/[0.14] bg-white/[0.06] hover:bg-white/[0.12] text-xs font-bold text-white cursor-pointer transition-colors"
      >
        {action.label}
      </button>
    )}
  </div>
);

export const AdminSkeletonRows: React.FC<{ count?: number; heightClass?: string }> = ({
  count = 5,
  heightClass = 'h-14',
}) => (
  <div className="divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] bg-[#111118] overflow-hidden">
    {Array.from({ length: count }).map((_, i) => (
      <div
        key={i}
        className={`${heightClass} px-4 flex items-center gap-3 animate-pulse`}
      >
        <div className="h-9 w-9 rounded-full bg-white/[0.06] shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="h-3 w-40 rounded bg-white/[0.07]" />
          <div className="h-2.5 w-24 rounded bg-white/[0.04]" />
        </div>
        <div className="h-7 w-20 rounded-md bg-white/[0.05] shrink-0" />
      </div>
    ))}
  </div>
);
