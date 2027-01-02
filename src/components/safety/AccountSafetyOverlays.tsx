import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { signOut } from 'firebase/auth';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Info,
  LogOut,
  RefreshCw,
  ShieldAlert,
  ShieldBan,
  ShieldCheck,
  X,
} from 'lucide-react';
import { auth } from '../../firebase';
import {
  WARNING_SEVERITY_LABELS,
  subscribeSecurityConfig,
  subscribeUserWarnings,
} from '../../services/firestoreService';
import {
  DEFAULT_SECURITY_CONFIG,
  UserProfile,
  UserWarning,
  WarningCategory,
  WarningSeverity,
  formatPublicId,
  formatTimeAgo,
} from '../../types/app';
import { hapticLight, hapticSelection } from '../../utils/haptics';

const ACK_STORAGE_PREFIX = 'fff_ack_warnings_v1:';

export const SAFETY_CATEGORY_LABELS: Record<WarningCategory, string> = {
  spam: 'إزعاج أو سبام',
  harassment: 'تحرش أو إساءة',
  hate: 'خطاب كراهية',
  sexual: 'محتوى غير لائق',
  violence: 'عنف أو تهديد',
  other: 'مخالفة لقواعد المجتمع',
};

export const SEVERITY_THEME: Record<
  WarningSeverity,
  {
    title: string;
    subtitle: string;
    buttonLabel: string;
    accentBar: string;
    iconWrap: string;
    iconColor: string;
    accentText: string;
    reasonBox: string;
    ctaClass: string;
  }
> = {
  notice: {
    title: 'تنبيه ودي من الإدارة',
    subtitle: 'هذا التنبيه للتذكير فقط ولا يؤثر على حالة حسابك حالياً.',
    buttonLabel: 'حسناً، فهمت',
    accentBar: 'bg-sky-500',
    iconWrap: 'bg-sky-500/12 border-sky-500/25',
    iconColor: 'text-sky-600 dark:text-sky-300',
    accentText: 'text-sky-700 dark:text-sky-300',
    reasonBox: 'border-sky-500/25 bg-sky-500/[0.06]',
    ctaClass:
      'bg-sky-600 hover:bg-sky-500 text-white shadow-[0_6px_18px_rgba(2,132,199,0.28)]',
  },
  warning: {
    title: 'إنذار رسمي على حسابك',
    subtitle: 'يرجى قراءة السبب أدناه بعناية والالتزام بقواعد المجتمع.',
    buttonLabel: 'اطلعت وأتعهد بالالتزام',
    accentBar: 'bg-amber-500',
    iconWrap: 'bg-amber-500/12 border-amber-500/30',
    iconColor: 'text-amber-600 dark:text-amber-300',
    accentText: 'text-amber-700 dark:text-amber-300',
    reasonBox: 'border-amber-500/30 bg-amber-500/[0.07]',
    ctaClass:
      'bg-amber-500 hover:bg-amber-400 text-[#0A0A0F] shadow-[0_6px_18px_rgba(245,158,11,0.28)]',
  },
  strike: {
    title: 'تم تسجيل مخالفة على حسابك',
    subtitle: 'تكرار المخالفات يؤدي إلى إيقاف الحساب تلقائياً لحماية المجتمع.',
    buttonLabel: 'أقرّ بالاطلاع والمتابعة',
    accentBar: 'bg-rose-500',
    iconWrap: 'bg-rose-500/12 border-rose-500/30',
    iconColor: 'text-rose-600 dark:text-rose-400',
    accentText: 'text-rose-700 dark:text-rose-400',
    reasonBox: 'border-rose-500/30 bg-rose-500/[0.07]',
    ctaClass:
      'bg-rose-600 hover:bg-rose-500 text-white shadow-[0_6px_18px_rgba(225,29,72,0.3)]',
  },
  temp_ban: {
    title: 'تم إيقاف الحساب مؤقتاً',
    subtitle: 'تم تقييد الوصول إلى الحساب نتيجة مخالفة سياسات الاستخدام.',
    buttonLabel: 'فهمت',
    accentBar: 'bg-rose-600',
    iconWrap: 'bg-rose-600/14 border-rose-500/35',
    iconColor: 'text-rose-600 dark:text-rose-400',
    accentText: 'text-rose-700 dark:text-rose-400',
    reasonBox: 'border-rose-500/35 bg-rose-500/[0.08]',
    ctaClass:
      'bg-rose-600 hover:bg-rose-500 text-white shadow-[0_6px_18px_rgba(225,29,72,0.3)]',
  },
};

const COMMUNITY_RULES = [
  'احترام جميع الأعضاء داخل الغرف الصوتية والرسائل الخاصة.',
  'الامتناع عن السبام أو تكرار الرسائل أو نشر الروابط المشبوهة.',
  'تجنّب خطاب الكراهية أو الإساءة أو أي محتوى غير لائق.',
  'التعاون مع المشرفين والإبلاغ عن أي سلوك مخالف بهدوء.',
];

function readAckIds(uid: string): string[] {
  try {
    const raw = localStorage.getItem(`${ACK_STORAGE_PREFIX}${uid}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

function writeAckIds(uid: string, ids: string[]): void {
  try {
    localStorage.setItem(`${ACK_STORAGE_PREFIX}${uid}`, JSON.stringify(ids.slice(-80)));
  } catch {
    // ignore storage errors
  }
}

const StrikeMeter: React.FC<{
  activeCount: number;
  limitCount: number;
  tone?: 'amber' | 'rose' | 'sky';
}> = ({ activeCount, limitCount, tone = 'amber' }) => {
  const safeLimit = Math.max(2, Math.min(10, limitCount));
  const clamped = Math.min(activeCount, safeLimit);
  const remaining = Math.max(0, safeLimit - clamped);

  const filledClass =
    tone === 'rose' || clamped >= safeLimit
      ? 'bg-rose-500'
      : tone === 'sky'
        ? 'bg-sky-500'
        : clamped >= safeLimit - 1
          ? 'bg-orange-500'
          : 'bg-amber-500';

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-[#5C6070] dark:text-[#A4A7B8]">
          مؤشر المخالفات النشطة
        </span>
        <span className="font-bold tabular-nums text-[#15161D] dark:text-white">
          {clamped} من {safeLimit}
        </span>
      </div>
      <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${safeLimit}, minmax(0, 1fr))` }}>
        {Array.from({ length: safeLimit }).map((_, idx) => (
          <div
            key={idx}
            className={`h-2 rounded-full transition-all duration-300 ${
              idx < clamped
                ? filledClass
                : 'bg-black/[0.08] dark:bg-white/[0.09]'
            }`}
          />
        ))}
      </div>
      <p className="text-[11px] text-[#5C6070] dark:text-[#9A9CAE]">
        {clamped >= safeLimit
          ? 'تم بلوغ الحد الأقصى للمخالفات وتفعيل إيقاف الحساب.'
          : remaining === 1
            ? 'تنبيه هام: مخالفة واحدة إضافية ستؤدي إلى إيقاف الحساب تلقائياً.'
            : `متبقي ${remaining} مخالفات قبل الوصول لحد الإيقاف التلقائي.`}
      </p>
    </div>
  );
};

/* =========================================================================
   1. ACCOUNT SUSPENDED FULL-SCREEN EXPERIENCE
   ========================================================================= */
export const AccountSuspendedScreen: React.FC<{
  profile: UserProfile;
}> = ({ profile }) => {
  const [warnings, setWarnings] = useState<UserWarning[]>([]);
  const [strikeLimit, setStrikeLimit] = useState(DEFAULT_SECURITY_CONFIG.autoBanStrikeLimit);
  const [loading, setLoading] = useState(true);
  const [showHistory, setShowHistory] = useState(false);
  const [copied, setCopied] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [reloading, setReloading] = useState(false);

  useEffect(() => {
    const unsubWarnings = subscribeUserWarnings(profile.id, (list) => {
      setWarnings(list);
      setLoading(false);
    });
    const unsubConfig = subscribeSecurityConfig((cfg) => {
      setStrikeLimit(cfg.autoBanStrikeLimit || DEFAULT_SECURITY_CONFIG.autoBanStrikeLimit);
    });
    return () => {
      unsubWarnings();
      unsubConfig();
    };
  }, [profile.id]);

  const activeWarnings = useMemo(() => warnings.filter((w) => w.isActive), [warnings]);
  const latestBanOrWarning = useMemo(
    () =>
      activeWarnings.find((w) => w.severity === 'temp_ban') ||
      activeWarnings.find((w) => w.severity === 'strike') ||
      activeWarnings[0] ||
      null,
    [activeWarnings]
  );

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(String(profile.publicId));
      setCopied(true);
      hapticSelection();
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleReload = () => {
    setReloading(true);
    hapticLight();
    window.setTimeout(() => {
      window.location.reload();
    }, 350);
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut(auth);
    } catch {
      setSigningOut(false);
    }
  };

  return (
    <div
      dir="rtl"
      className="min-h-screen min-h-dvh bg-[#F5F3EE] dark:bg-[#08080D] text-[#15161D] dark:text-[#F4F5F8] flex items-center justify-center p-4 sm:p-6"
    >
      <div className="w-full max-w-lg rounded-2xl border border-rose-500/30 bg-white dark:bg-[#111118] shadow-[0_24px_64px_rgba(0,0,0,0.14)] dark:shadow-[0_28px_72px_rgba(0,0,0,0.65)] overflow-hidden animate-[sheetSlideUp_0.28s_cubic-bezier(0.16,1,0.3,1)]">
        {/* Top Accent Line */}
        <div className="h-1.5 w-full bg-rose-600" />

        <div className="p-6 sm:p-7 space-y-5">
          {/* Header */}
          <div className="flex flex-col items-center text-center space-y-3">
            <div className="w-16 h-16 rounded-2xl bg-rose-500/12 border border-rose-500/30 grid place-items-center text-rose-600 dark:text-rose-400">
              <ShieldBan className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#15161D] dark:text-white">
                تم إيقاف هذا الحساب
              </h1>
              <p className="text-xs sm:text-sm text-[#5C6070] dark:text-[#9A9CAE] max-w-sm mx-auto leading-relaxed">
                تم تقييد الدخول إلى حسابك مؤقتاً بسبب مخالفة سياسات الاستخدام والمجتمع.
              </p>
            </div>
          </div>

          {/* Account Identity Strip */}
          <div className="rounded-xl border border-black/[0.08] dark:border-white/[0.08] bg-black/[0.02] dark:bg-white/[0.025] px-3.5 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full overflow-hidden bg-black/[0.08] dark:bg-white/[0.09] grid place-items-center text-sm font-bold shrink-0">
                {profile.avatarUrl ? (
                  <img
                    src={profile.avatarUrl}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  (profile.displayName || 'م').slice(0, 1)
                )}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#15161D] dark:text-white truncate">
                  {profile.displayName}
                </p>
                <p className="text-xs text-[#5C6070] dark:text-[#8C8F9E] tabular-nums">
                  رقم الحساب: {formatPublicId(profile.publicId)}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void handleCopyId()}
              className="h-9 px-3 rounded-lg border border-black/[0.1] dark:border-white/[0.12] bg-white dark:bg-[#191922] hover:bg-black/[0.04] dark:hover:bg-white/[0.08] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                  <span className="text-emerald-600 dark:text-emerald-400">تم النسخ</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-[#5C6070] dark:text-[#9A9CAE]" />
                  <span>نسخ الرقم</span>
                </>
              )}
            </button>
          </div>

          {/* Primary Suspension Reason */}
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/[0.06] p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-rose-700 dark:text-rose-400 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>سبب الإيقاف</span>
              </span>
              {latestBanOrWarning && (
                <span className="text-[11px] text-[#5C6070] dark:text-[#9A9CAE] tabular-nums">
                  {formatTimeAgo(latestBanOrWarning.createdAt)}
                </span>
              )}
            </div>
            {loading ? (
              <div className="h-10 rounded-lg bg-rose-500/10 animate-pulse" />
            ) : latestBanOrWarning ? (
              <>
                <p className="text-sm font-semibold text-[#15161D] dark:text-white leading-relaxed">
                  {latestBanOrWarning.reason}
                </p>
                <p className="text-[11px] text-[#5C6070] dark:text-[#9A9CAE]">
                  التصنيف: {SAFETY_CATEGORY_LABELS[latestBanOrWarning.category]} · بواسطة:{' '}
                  {latestBanOrWarning.issuerName}
                </p>
              </>
            ) : (
              <p className="text-sm text-[#15161D] dark:text-white/90 leading-relaxed">
                تم تعليق الحساب بقرار إداري نتيجة مخالفة شروط الاستخدام وسياسات الأمان في التطبيق.
              </p>
            )}
          </div>

          {/* Strike Progress */}
          {activeWarnings.length > 0 && (
            <div className="pt-1">
              <StrikeMeter
                activeCount={activeWarnings.length}
                limitCount={strikeLimit}
                tone="rose"
              />
            </div>
          )}

          {/* Expandable Warning History */}
          {warnings.length > 0 && (
            <div className="border-t border-black/[0.07] dark:border-white/[0.08] pt-3">
              <button
                type="button"
                onClick={() => setShowHistory((v) => !v)}
                className="w-full flex items-center justify-between text-xs font-bold text-[#3C3F4D] dark:text-[#C8CAD6] hover:text-[#15161D] dark:hover:text-white cursor-pointer py-1"
              >
                <span className="tabular-nums">سجل الإنذارات المسجلة ({warnings.length})</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-200 ${
                    showHistory ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {showHistory && (
                <div className="mt-2.5 divide-y divide-black/[0.06] dark:divide-white/[0.06] rounded-xl border border-black/[0.07] dark:border-white/[0.08] max-h-48 overflow-y-auto">
                  {warnings.map((w) => (
                    <div key={w.id} className="p-3 text-xs space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#15161D] dark:text-white">
                          {WARNING_SEVERITY_LABELS[w.severity]} #{w.strikeNumber}
                        </span>
                        <span className="text-[11px] text-[#5C6070] dark:text-[#8C8F9E] tabular-nums">
                          {formatTimeAgo(w.createdAt)}
                        </span>
                      </div>
                      <p className="text-[#5C6070] dark:text-[#C8CAD6] leading-relaxed">{w.reason}</p>
                      <p className="text-[11px] text-[#7C8090] dark:text-[#6B6E7D]">
                        {SAFETY_CATEGORY_LABELS[w.category]} · {w.isActive ? 'نشط' : 'ملغى'}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Next Steps */}
          <div className="rounded-xl border border-black/[0.07] dark:border-white/[0.07] bg-black/[0.02] dark:bg-white/[0.02] p-3.5 text-xs text-[#5C6070] dark:text-[#A4A7B8] leading-relaxed">
            إذا كنت تعتقد أن الإيقاف تم بالخطأ، يرجى التواصل مع إدارة التطبيق وتزويدهم برقم حسابك المنسوخ أعلاه لمراجعة الطلب.
          </div>

          {/* Actions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              disabled={reloading}
              onClick={handleReload}
              className="h-11 rounded-xl bg-[#15161D] hover:bg-[#232530] dark:bg-white dark:hover:bg-white/90 text-white dark:text-[#09090E] text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${reloading ? 'animate-spin' : ''}`} />
              <span>التحقق من حالة الحساب</span>
            </button>
            <button
              type="button"
              disabled={signingOut}
              onClick={() => void handleSignOut()}
              className="h-11 rounded-xl border border-black/[0.12] dark:border-white/[0.14] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] text-[#15161D] dark:text-white text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-60"
            >
              <LogOut className="w-4 h-4" />
              <span>{signingOut ? 'جاري الخروج...' : 'تسجيل الخروج'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* =========================================================================
   2. LIVE INTERACTIVE WARNING MODAL & DISCREET SAFETY BANNER
   ========================================================================= */
export const ActiveWarningAlertOverlay: React.FC<{
  profile: UserProfile;
}> = ({ profile }) => {
  const [warnings, setWarnings] = useState<UserWarning[]>([]);
  const [strikeLimit, setStrikeLimit] = useState(DEFAULT_SECURITY_CONFIG.autoBanStrikeLimit);
  const [ackIds, setAckIds] = useState<string[]>(() => readAckIds(profile.id));
  const [manualOpen, setManualOpen] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [confirmedCheck, setConfirmedCheck] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => {
    setAckIds(readAckIds(profile.id));
    setBannerDismissed(false);
  }, [profile.id]);

  useEffect(() => {
    const unsubWarnings = subscribeUserWarnings(profile.id, (list) => {
      setWarnings(list);
    });
    const unsubConfig = subscribeSecurityConfig((cfg) => {
      setStrikeLimit(cfg.autoBanStrikeLimit || DEFAULT_SECURITY_CONFIG.autoBanStrikeLimit);
    });
    return () => {
      unsubWarnings();
      unsubConfig();
    };
  }, [profile.id]);

  const activeWarnings = useMemo(() => warnings.filter((w) => w.isActive), [warnings]);
  const unacknowledged = useMemo(
    () => activeWarnings.filter((w) => !ackIds.includes(w.id)),
    [activeWarnings, ackIds]
  );

  // Determine which warning to display in the popup modal
  const currentModalWarning = unacknowledged[0] || (manualOpen ? activeWarnings[0] || null : null);
  const isForcedModal = Boolean(unacknowledged[0]);

  useEffect(() => {
    setConfirmedCheck(false);
    setShowRules(false);
  }, [currentModalWarning?.id]);

  if (activeWarnings.length === 0) return null;

  const handleAcknowledge = () => {
    hapticSelection();
    if (currentModalWarning && !ackIds.includes(currentModalWarning.id)) {
      const next = Array.from(new Set([...ackIds, currentModalWarning.id]));
      setAckIds(next);
      writeAckIds(profile.id, next);
    }
    if (unacknowledged.length <= 1) {
      setManualOpen(false);
      setShowHistory(false);
    }
  };

  const requiresCheckbox =
    isForcedModal &&
    currentModalWarning &&
    (currentModalWarning.severity === 'warning' || currentModalWarning.severity === 'strike');

  const theme = currentModalWarning
    ? SEVERITY_THEME[currentModalWarning.severity]
    : SEVERITY_THEME.warning;

  const SeverityIcon =
    currentModalWarning?.severity === 'notice'
      ? Info
      : currentModalWarning?.severity === 'strike'
        ? ShieldAlert
        : AlertTriangle;

  const modalEl = currentModalWarning ? (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="fff-warning-title"
      dir="rtl"
      className="fixed inset-0 z-[120] bg-black/70 flex items-center justify-center p-4 sm:p-6 animate-[fadeIn_0.18s_ease-out]"
    >
      <div className="w-full max-w-md rounded-2xl border border-black/[0.09] dark:border-white/[0.12] bg-white dark:bg-[#12121A] shadow-[0_24px_64px_rgba(0,0,0,0.45)] overflow-hidden animate-[sheetSlideUp_0.26s_cubic-bezier(0.16,1,0.3,1)]">
        {/* Top severity bar */}
        <div className={`h-1.5 w-full ${theme.accentBar}`} />

        <div className="p-5 sm:p-6 space-y-4 max-h-[85dvh] overflow-y-auto">
          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-12 h-12 rounded-xl border grid place-items-center shrink-0 ${theme.iconWrap}`}
              >
                <SeverityIcon className={`w-6 h-6 ${theme.iconColor}`} />
              </div>
              <div className="min-w-0">
                <h2
                  id="fff-warning-title"
                  className="text-base sm:text-lg font-extrabold text-[#15161D] dark:text-white leading-snug"
                >
                  {theme.title}
                </h2>
                <p className="text-xs text-[#5C6070] dark:text-[#9A9CAE] mt-0.5">
                  {theme.subtitle}
                </p>
              </div>
            </div>
            {!isForcedModal && (
              <button
                type="button"
                aria-label="إغلاق النافذة"
                onClick={() => {
                  setManualOpen(false);
                  setShowHistory(false);
                }}
                className="w-9 h-9 rounded-lg hover:bg-black/[0.06] dark:hover:bg-white/[0.08] text-[#5C6070] dark:text-[#9A9CAE] grid place-items-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Unacknowledged Queue Counter */}
          {unacknowledged.length > 1 && (
            <p className="text-[11px] font-bold text-[#5C6070] dark:text-[#9A9CAE] tabular-nums">
              لديك {unacknowledged.length} تنبيهات غير مقروءة — عرض الأحدث الآن
            </p>
          )}

          {/* Clear Reason Box */}
          <div className={`rounded-xl border p-4 space-y-2 ${theme.reasonBox}`}>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className={`font-bold ${theme.accentText}`}>
                {WARNING_SEVERITY_LABELS[currentModalWarning.severity]} #{currentModalWarning.strikeNumber}
              </span>
              <span className="text-[11px] text-[#5C6070] dark:text-[#9A9CAE] tabular-nums">
                {formatTimeAgo(currentModalWarning.createdAt)}
              </span>
            </div>
            <p className="text-sm font-bold text-[#15161D] dark:text-white leading-relaxed">
              {currentModalWarning.reason}
            </p>
            <p className="text-[11px] text-[#5C6070] dark:text-[#9A9CAE]">
              التصنيف: {SAFETY_CATEGORY_LABELS[currentModalWarning.category]} · بواسطة:{' '}
              {currentModalWarning.issuerName}
            </p>
          </div>

          {/* Interactive Strike Progress Meter */}
          <StrikeMeter
            activeCount={activeWarnings.length}
            limitCount={strikeLimit}
            tone={
              currentModalWarning.severity === 'notice'
                ? 'sky'
                : currentModalWarning.severity === 'strike'
                  ? 'rose'
                  : 'amber'
            }
          />

          {/* Expandable Guidelines & History */}
          <div className="space-y-2 border-t border-black/[0.07] dark:border-white/[0.08] pt-3">
            <button
              type="button"
              onClick={() => setShowRules((v) => !v)}
              className="w-full flex items-center justify-between text-xs font-bold text-[#3C3F4D] dark:text-[#C8CAD6] cursor-pointer py-1"
            >
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
                <span>ملخص قواعد المجتمع</span>
              </span>
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-200 ${showRules ? 'rotate-180' : ''}`}
              />
            </button>
            {showRules && (
              <ul className="space-y-1.5 rounded-xl bg-black/[0.025] dark:bg-white/[0.03] p-3 text-xs text-[#3C3F4D] dark:text-[#C8CAD6]">
                {COMMUNITY_RULES.map((rule) => (
                  <li key={rule} className="flex items-start gap-2 leading-relaxed">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#0D9488] dark:text-[#2DD4BF] mt-0.5 shrink-0" />
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
            )}

            {activeWarnings.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => setShowHistory((v) => !v)}
                  className="w-full flex items-center justify-between text-xs font-bold text-[#3C3F4D] dark:text-[#C8CAD6] cursor-pointer py-1"
                >
                  <span className="tabular-nums">
                    جميع الإنذارات النشطة ({activeWarnings.length})
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform duration-200 ${
                      showHistory ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {showHistory && (
                  <div className="divide-y divide-black/[0.06] dark:divide-white/[0.06] rounded-xl border border-black/[0.07] dark:border-white/[0.08] max-h-40 overflow-y-auto">
                    {activeWarnings.map((w) => (
                      <div key={w.id} className="p-2.5 text-xs space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#15161D] dark:text-white">
                            {WARNING_SEVERITY_LABELS[w.severity]} #{w.strikeNumber}
                          </span>
                          <span className="text-[11px] text-[#6B6E7D] tabular-nums">
                            {formatTimeAgo(w.createdAt)}
                          </span>
                        </div>
                        <p className="text-[#5C6070] dark:text-[#A4A7B8] line-clamp-2">{w.reason}</p>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Mandatory Acknowledgment Checkbox for formal warnings & strikes */}
          {requiresCheckbox && (
            <label className="flex items-center gap-2.5 rounded-xl border border-black/[0.08] dark:border-white/[0.09] bg-black/[0.02] dark:bg-white/[0.03] px-3.5 py-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={confirmedCheck}
                onChange={(e) => setConfirmedCheck(e.target.checked)}
                className="w-4 h-4 rounded accent-amber-500 shrink-0 cursor-pointer"
              />
              <span className="text-xs font-semibold text-[#15161D] dark:text-[#E2E4EC]">
                قرأت سبب الإنذار وأتعهد بالالتزام بقواعد المجتمع.
              </span>
            </label>
          )}

          {/* Confirm Action */}
          <button
            type="button"
            disabled={Boolean(requiresCheckbox && !confirmedCheck)}
            onClick={handleAcknowledge}
            className={`w-full h-11 rounded-xl text-sm font-extrabold transition-all cursor-pointer active:scale-[0.99] disabled:opacity-45 disabled:cursor-not-allowed ${theme.ctaClass}`}
          >
            {isForcedModal ? theme.buttonLabel : 'إغلاق'}
          </button>
        </div>
      </div>
    </div>
  ) : null;

  return (
    <>
      {/* Discreet Dismissible Top Safety Bar when user has active warnings already read */}
      {!bannerDismissed && !currentModalWarning && activeWarnings.length > 0 && (
        <div className="px-3 sm:px-5 pt-2.5 max-w-6xl mx-auto w-full">
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/[0.08] px-3.5 py-2 flex items-center justify-between gap-2.5 text-xs">
            <button
              type="button"
              onClick={() => setManualOpen(true)}
              className="flex items-center gap-2 min-w-0 flex-1 text-right cursor-pointer"
            >
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-300 shrink-0" />
              <span className="font-bold text-[#15161D] dark:text-white truncate tabular-nums">
                لديك {activeWarnings.length} إنذار نشط على حسابك — اضغط للاطلاع على التفاصيل
              </span>
            </button>
            <button
              type="button"
              aria-label="إخفاء الشريط"
              onClick={() => setBannerDismissed(true)}
              className="w-7 h-7 rounded-md hover:bg-black/[0.06] dark:hover:bg-white/[0.08] text-[#5C6070] dark:text-[#9A9CAE] grid place-items-center shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {modalEl && (typeof document !== 'undefined' ? createPortal(modalEl, document.body) : modalEl)}
    </>
  );
};
