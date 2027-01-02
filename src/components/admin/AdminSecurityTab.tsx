import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Lock,
  RotateCcw,
  Save,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCog,
} from 'lucide-react';
import {
  WARNING_SEVERITY_LABELS,
  adminDeleteUserWarning,
  adminDeleteUserWarningsBulk,
  adminRevokeUserWarning,
  adminUpdateSecurityConfig,
  adminUpdateStaffPermissions,
  subscribeRecentWarnings,
  subscribeStaffPermissions,
} from '../../services/firestoreService';
import {
  APP_PERMISSION_META,
  AppPermissionFlags,
  AppPermissionKey,
  ROLE_DEFAULT_PERMISSIONS,
  SecurityConfig,
  UserProfile,
  UserWarning,
  formatPublicId,
  formatTimeAgo,
} from '../../types/app';
import { ConfirmDialogModal, GoldButton, useToast } from '../ui/LuxUI';
import { AdminFilterBar, AdminSearchInput, numberFormat } from './adminShared';

const WARNING_TEXT_CLS: Record<UserWarning['severity'], string> = {
  notice: 'text-sky-300',
  warning: 'text-amber-300',
  strike: 'text-orange-300',
  temp_ban: 'text-rose-400',
};

const CATEGORY_LABELS: Record<UserWarning['category'], string> = {
  spam: 'سبام',
  harassment: 'إساءة',
  hate: 'كراهية',
  sexual: 'محتوى غير لائق',
  violence: 'عنف أو تهديد',
  other: 'أخرى',
};

const ToggleSwitch: React.FC<{
  checked: boolean;
  onChange: (next: boolean) => void;
  ariaLabel: string;
}> = ({ checked, onChange, ariaLabel }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={ariaLabel}
    onClick={() => onChange(!checked)}
    className={`relative w-10 h-5 rounded-full transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2DD4BF]/60 shrink-0 cursor-pointer ${
      checked ? 'bg-[#2DD4BF]' : 'bg-white/[0.14]'
    }`}
  >
    <span
      className={`absolute top-0.5 w-4 h-4 rounded-full bg-[#09090E] shadow transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
        checked ? 'left-0.5' : 'left-[22px] bg-white/80'
      }`}
    />
  </button>
);

export const AdminSecurityTab: React.FC<{
  actor: UserProfile;
  securityConfig: SecurityConfig;
  usersById: Record<string, UserProfile>;
}> = ({ actor, securityConfig, usersById }) => {
  const { showToast } = useToast();

  const [draftConfig, setDraftConfig] = useState<Omit<SecurityConfig, 'updatedBy' | 'updatedAt'>>({
    antiSpamEnabled: securityConfig.antiSpamEnabled,
    maxMessagesPer10s: securityConfig.maxMessagesPer10s,
    autoMuteSeconds: securityConfig.autoMuteSeconds,
    blockDuplicateMessages: securityConfig.blockDuplicateMessages,
    blockExternalLinks: securityConfig.blockExternalLinks,
    autoBanStrikeLimit: securityConfig.autoBanStrikeLimit,
  });
  const [savingConfig, setSavingConfig] = useState(false);

  const [selectedRole, setSelectedRole] = useState<'moderator' | 'member'>('moderator');
  const [rolePerms, setRolePerms] = useState<AppPermissionFlags>(
    ROLE_DEFAULT_PERMISSIONS.moderator
  );
  const [savingPerms, setSavingPerms] = useState(false);

  const [recentWarnings, setRecentWarnings] = useState<UserWarning[]>([]);
  const [warningFilter, setWarningFilter] = useState<'active' | 'revoked' | 'all'>('active');
  const [warningSearch, setWarningSearch] = useState('');
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<
    | { mode: 'single'; warning: UserWarning }
    | { mode: 'revoked'; items: UserWarning[] }
    | { mode: 'all'; items: UserWarning[] }
    | null
  >(null);

  useEffect(() => {
    setDraftConfig({
      antiSpamEnabled: securityConfig.antiSpamEnabled,
      maxMessagesPer10s: securityConfig.maxMessagesPer10s,
      autoMuteSeconds: securityConfig.autoMuteSeconds,
      blockDuplicateMessages: securityConfig.blockDuplicateMessages,
      blockExternalLinks: securityConfig.blockExternalLinks,
      autoBanStrikeLimit: securityConfig.autoBanStrikeLimit,
    });
  }, [securityConfig]);

  useEffect(() => {
    const unsub = subscribeStaffPermissions(selectedRole, (perms) => {
      setRolePerms(perms);
    });
    return () => unsub();
  }, [selectedRole]);

  useEffect(() => {
    const unsub = subscribeRecentWarnings((list) => {
      setRecentWarnings(list);
    });
    return () => unsub();
  }, []);

  const filteredWarnings = useMemo(() => {
    const q = warningSearch.trim().toLowerCase();
    return recentWarnings.filter((w) => {
      if (warningFilter === 'active' && !w.isActive) return false;
      if (warningFilter === 'revoked' && w.isActive) return false;
      if (!q) return true;
      const targetName = usersById[w.userId]?.displayName?.toLowerCase() || '';
      return (
        targetName.includes(q) ||
        w.reason.toLowerCase().includes(q) ||
        w.issuerName.toLowerCase().includes(q) ||
        w.userId.toLowerCase().includes(q)
      );
    });
  }, [recentWarnings, warningFilter, warningSearch, usersById]);

  const activeWarningsCount = useMemo(
    () => recentWarnings.filter((w) => w.isActive).length,
    [recentWarnings]
  );

  const revokedWarnings = useMemo(
    () => recentWarnings.filter((w) => !w.isActive),
    [recentWarnings]
  );

  const handleSaveConfig = async () => {
    setSavingConfig(true);
    try {
      await adminUpdateSecurityConfig({ actor, config: draftConfig });
      showToast('تم حفظ سياسة الحماية التلقائية وتفعيلها فوراً.', 'success');
    } catch {
      showToast('تعذر حفظ إعدادات الحماية.', 'error');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleTogglePerm = (key: AppPermissionKey) => {
    setRolePerms((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSavePerms = async () => {
    setSavingPerms(true);
    try {
      await adminUpdateStaffPermissions({
        actor,
        targetId: selectedRole,
        permissions: rolePerms,
      });
      showToast(
        `تم تحديث صلاحيات ${selectedRole === 'moderator' ? 'المشرفين' : 'الأعضاء'} بنجاح.`,
        'success'
      );
    } catch {
      showToast('تعذر تحديث الصلاحيات.', 'error');
    } finally {
      setSavingPerms(false);
    }
  };

  const handleRevoke = async (w: UserWarning) => {
    const targetName = usersById[w.userId]?.displayName || 'عضو';
    setRevokingId(w.id);
    try {
      await adminRevokeUserWarning({ actor, warning: w, targetName });
      showToast('تم إلغاء الإنذار وإشعار العضو.', 'success');
    } catch {
      showToast('تعذر إلغاء الإنذار حالياً.', 'error');
    } finally {
      setRevokingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteConfirm || deleting) return;
    setDeleting(true);
    try {
      if (deleteConfirm.mode === 'single') {
        const w = deleteConfirm.warning;
        const targetName = usersById[w.userId]?.displayName || 'عضو';
        await adminDeleteUserWarning({ actor, warning: w, targetName });
        showToast('تم حذف الإنذار نهائياً من السجل.', 'success');
      } else {
        const scopeLabel =
          deleteConfirm.mode === 'revoked' ? 'الإنذارات الملغاة' : 'جميع الإنذارات المعروضة';
        const deletedCount = await adminDeleteUserWarningsBulk({
          actor,
          warnings: deleteConfirm.items,
          scopeLabel,
        });
        showToast(`تم حذف ${numberFormat.format(deletedCount)} إنذار نهائياً.`, 'success');
      }
      setDeleteConfirm(null);
    } catch {
      showToast('تعذر حذف الإنذار حالياً، حاول مرة أخرى.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Anti-Spam Policy */}
      <section className="rounded-xl border border-white/[0.08] bg-[#111118] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-4 border-b border-white/[0.07]">
          <div>
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-[#2DD4BF]" />
              <span>درع الحماية التلقائية ضد السبام</span>
            </h2>
            <p className="mt-0.5 text-xs text-[#8C8F9E]">
              يُطبَّق مباشرة على دردشة جميع الغرف الصوتية فور الحفظ.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <span
              className={`text-xs font-semibold ${
                draftConfig.antiSpamEnabled ? 'text-[#2DD4BF]' : 'text-[#8C8F9E]'
              }`}
            >
              {draftConfig.antiSpamEnabled ? 'مفعّل' : 'متوقف'}
            </span>
            <ToggleSwitch
              checked={draftConfig.antiSpamEnabled}
              ariaLabel="تفعيل درع الحماية ضد السبام"
              onChange={(next) => setDraftConfig((p) => ({ ...p, antiSpamEnabled: next }))}
            />
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="space-y-1.5">
              <span className="text-xs font-medium text-[#9A9CAE] block">
                حد الرسائل خلال 10 ثوانٍ
              </span>
              <input
                type="number"
                min={2}
                max={20}
                value={draftConfig.maxMessagesPer10s}
                onChange={(e) =>
                  setDraftConfig((p) => ({
                    ...p,
                    maxMessagesPer10s: Math.max(2, Math.min(20, Number(e.target.value) || 2)),
                  }))
                }
                className="w-full h-10 rounded-lg bg-[#09090E] border border-white/[0.1] px-3 text-sm font-bold text-white tabular-nums outline-none focus:border-[#2DD4BF]"
              />
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-medium text-[#9A9CAE] block">
                مدة الكتم المؤقت (ثانية)
              </span>
              <input
                type="number"
                min={10}
                max={600}
                value={draftConfig.autoMuteSeconds}
                onChange={(e) =>
                  setDraftConfig((p) => ({
                    ...p,
                    autoMuteSeconds: Math.max(10, Math.min(600, Number(e.target.value) || 10)),
                  }))
                }
                className="w-full h-10 rounded-lg bg-[#09090E] border border-white/[0.1] px-3 text-sm font-bold text-white tabular-nums outline-none focus:border-[#2DD4BF]"
              />
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-medium text-[#9A9CAE] block">
                حد المخالفات للإيقاف التلقائي
              </span>
              <input
                type="number"
                min={2}
                max={10}
                value={draftConfig.autoBanStrikeLimit}
                onChange={(e) =>
                  setDraftConfig((p) => ({
                    ...p,
                    autoBanStrikeLimit: Math.max(2, Math.min(10, Number(e.target.value) || 2)),
                  }))
                }
                className="w-full h-10 rounded-lg bg-[#09090E] border border-white/[0.1] px-3 text-sm font-bold text-white tabular-nums outline-none focus:border-[#2DD4BF]"
              />
            </label>
          </div>

          <div className="divide-y divide-white/[0.06] border-t border-b border-white/[0.06]">
            <div className="py-3 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-white">حظر الرسائل المكررة</p>
                <p className="text-[11px] text-[#8C8F9E]">يمنع إعادة إرسال نفس النص خلال 20 ثانية</p>
              </div>
              <ToggleSwitch
                checked={draftConfig.blockDuplicateMessages}
                ariaLabel="حظر الرسائل المكررة"
                onChange={(next) =>
                  setDraftConfig((p) => ({ ...p, blockDuplicateMessages: next }))
                }
              />
            </div>

            <div className="py-3 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-white">منع الروابط الخارجية</p>
                <p className="text-[11px] text-[#8C8F9E]">يحمي الغرف من الروابط المشبوهة والإعلانات</p>
              </div>
              <ToggleSwitch
                checked={draftConfig.blockExternalLinks}
                ariaLabel="منع الروابط الخارجية"
                onChange={(next) =>
                  setDraftConfig((p) => ({ ...p, blockExternalLinks: next }))
                }
              />
            </div>
          </div>

          <div className="flex justify-end">
            <GoldButton
              size="sm"
              disabled={savingConfig}
              onClick={() => void handleSaveConfig()}
            >
              <span className="inline-flex items-center gap-1.5">
                <Save className="h-3.5 w-3.5" />
                <span>{savingConfig ? 'جاري الحفظ...' : 'حفظ سياسة الحماية'}</span>
              </span>
            </GoldButton>
          </div>
        </div>
      </section>

      {/* 2. Role Permissions Matrix */}
      <section className="rounded-xl border border-white/[0.08] bg-[#111118] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-4 border-b border-white/[0.07]">
          <div>
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <UserCog className="h-4 w-4 text-[#F5B82E]" />
              <span>مصفوفة صلاحيات الرتب</span>
            </h2>
            <p className="mt-0.5 text-xs text-[#8C8F9E]">
              يمتلك الأدمن كافة الصلاحيات دائماً؛ خصص صلاحيات المشرفين والأعضاء من هنا.
            </p>
          </div>

          <AdminFilterBar
            ariaLabel="اختيار الرتبة"
            activeId={selectedRole}
            onSelect={setSelectedRole}
            items={[
              { id: 'moderator', label: 'المشرفون' },
              { id: 'member', label: 'الأعضاء' },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:gap-px md:bg-white/[0.06]">
          {APP_PERMISSION_META.map((meta) => {
            const enabled = Boolean(rolePerms[meta.key]);
            return (
              <div
                key={meta.key}
                className="bg-[#111118] px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-[#15151E] transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white flex items-center gap-2">
                    {enabled ? (
                      <ShieldCheck className="h-3.5 w-3.5 text-[#2DD4BF] shrink-0" />
                    ) : (
                      <Lock className="h-3.5 w-3.5 text-[#6B6E7D] shrink-0" />
                    )}
                    <span className="truncate">{meta.label}</span>
                  </p>
                  <p className="text-[11px] text-[#8C8F9E] mt-0.5 leading-snug">
                    {meta.description}
                  </p>
                </div>
                <ToggleSwitch
                  checked={enabled}
                  ariaLabel={meta.label}
                  onChange={() => handleTogglePerm(meta.key)}
                />
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-3.5 border-t border-white/[0.07]">
          <button
            type="button"
            onClick={() => setRolePerms(ROLE_DEFAULT_PERMISSIONS[selectedRole])}
            className="h-9 px-3 rounded-lg border border-white/[0.1] hover:bg-white/[0.06] text-xs font-semibold text-[#C8CAD6] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>استعادة الافتراضي</span>
          </button>

          <GoldButton
            size="sm"
            disabled={savingPerms}
            onClick={() => void handleSavePerms()}
          >
            <span className="inline-flex items-center gap-1.5">
              <Shield className="h-3.5 w-3.5" />
              <span>{savingPerms ? 'جاري التحديث...' : 'حفظ صلاحيات الرتبة'}</span>
            </span>
          </GoldButton>
        </div>
      </section>

      {/* 3. Warnings Ledger */}
      <section className="rounded-xl border border-white/[0.08] bg-[#111118] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-4 border-b border-white/[0.07]">
          <div>
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-rose-400" />
              <span>سجل الإنذارات والمخالفات</span>
            </h2>
            <p className="mt-0.5 text-xs text-[#8C8F9E] tabular-nums">
              {numberFormat.format(activeWarningsCount)} نشط ·{' '}
              {numberFormat.format(revokedWarnings.length)} ملغى ·{' '}
              {numberFormat.format(recentWarnings.length)} إجمالي
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <AdminFilterBar
              ariaLabel="تصفية الإنذارات"
              activeId={warningFilter}
              onSelect={setWarningFilter}
              items={[
                { id: 'active', label: 'النشطة', count: activeWarningsCount },
                { id: 'revoked', label: 'الملغاة', count: revokedWarnings.length },
                { id: 'all', label: 'الكل', count: recentWarnings.length },
              ]}
            />
          </div>
        </div>

        <div className="px-4 sm:px-5 py-3 border-b border-white/[0.06] flex flex-wrap items-center gap-2.5">
          <div className="flex-1 min-w-[200px]">
            <AdminSearchInput
              value={warningSearch}
              onChange={setWarningSearch}
              placeholder="ابحث باسم العضو أو سبب الإنذار أو المنفّذ..."
            />
          </div>
          {(revokedWarnings.length > 0 || recentWarnings.length > 0) && (
            <div className="flex items-center gap-2 shrink-0">
              {revokedWarnings.length > 0 && (
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setDeleteConfirm({ mode: 'revoked', items: revokedWarnings })}
                  className="h-9 px-3 rounded-lg border border-white/[0.12] bg-white/[0.04] hover:bg-rose-500/12 hover:border-rose-500/35 text-[#C8CAD6] hover:text-rose-300 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50 transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>حذف الملغاة ({numberFormat.format(revokedWarnings.length)})</span>
                </button>
              )}
              {recentWarnings.length > 0 && (
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setDeleteConfirm({ mode: 'all', items: recentWarnings })}
                  className="h-9 px-3 rounded-lg border border-rose-500/35 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50 transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>حذف الكل</span>
                </button>
              )}
            </div>
          )}
        </div>

        {filteredWarnings.length === 0 ? (
          <div className="py-12 px-4 text-center">
            <ShieldCheck className="h-7 w-7 text-[#2DD4BF]/70 mx-auto mb-2" />
            <p className="text-sm font-bold text-[#E2E4EC]">لا توجد إنذارات مطابقة</p>
            <p className="text-xs text-[#8C8F9E] mt-1">
              يمكنك إصدار إنذار متدرج مباشرة من تبويب البلاغات أو ملف العضو.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.06] max-h-[420px] overflow-y-auto">
            {filteredWarnings.map((w) => {
              const targetUser = usersById[w.userId];
              return (
                <article
                  key={w.id}
                  className={`px-4 sm:px-5 py-3.5 flex flex-wrap items-start justify-between gap-3 hover:bg-white/[0.025] transition-colors ${
                    w.isActive ? '' : 'opacity-60'
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                      <span className={`font-bold ${WARNING_TEXT_CLS[w.severity]}`}>
                        {WARNING_SEVERITY_LABELS[w.severity]} #{w.strikeNumber}
                      </span>
                      <span className="text-[#6B6E7D]">·</span>
                      <span className="text-[#9A9CAE]">
                        {CATEGORY_LABELS[w.category] || w.category}
                      </span>
                      {!w.isActive && (
                        <>
                          <span className="text-[#6B6E7D]">·</span>
                          <span className="text-[#2DD4BF] font-semibold">ملغى</span>
                        </>
                      )}
                      <span className="text-[#6B6E7D]">·</span>
                      <span className="text-[#6B6E7D] tabular-nums">
                        {formatTimeAgo(w.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-white">
                      {targetUser
                        ? `${targetUser.displayName} (ID ${formatPublicId(targetUser.publicId)})`
                        : `مستخدم: ${w.userId.slice(0, 12)}…`}
                    </p>
                    <p className="text-xs text-[#C8CAD6] leading-relaxed">{w.reason}</p>
                    <p className="text-[11px] text-[#6B6E7D]">بواسطة: {w.issuerName}</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {w.isActive && (
                      <button
                        type="button"
                        disabled={revokingId === w.id || deleting}
                        onClick={() => void handleRevoke(w)}
                        className="h-8 px-3 rounded-md border border-[#2DD4BF]/35 bg-[#2DD4BF]/10 hover:bg-[#2DD4BF]/20 text-[#2DD4BF] text-[11px] font-bold cursor-pointer disabled:opacity-50 shrink-0 whitespace-nowrap transition-colors"
                      >
                        {revokingId === w.id ? 'جاري الإلغاء...' : 'إلغاء الإنذار'}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={deleting || revokingId === w.id}
                      onClick={() => setDeleteConfirm({ mode: 'single', warning: w })}
                      className="h-8 px-2.5 rounded-md border border-rose-500/35 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 shrink-0 whitespace-nowrap transition-colors"
                      aria-label={`حذف الإنذار #${w.strikeNumber}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>حذف</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <ConfirmDialogModal
        open={Boolean(deleteConfirm)}
        onClose={() => {
          if (!deleting) setDeleteConfirm(null);
        }}
        title={
          deleteConfirm?.mode === 'single'
            ? 'حذف الإنذار نهائياً'
            : deleteConfirm?.mode === 'revoked'
              ? 'حذف جميع الإنذارات الملغاة'
              : 'حذف جميع الإنذارات'
        }
        message={
          deleteConfirm?.mode === 'single'
            ? `هل أنت متأكد من حذف الإنذار #${deleteConfirm.warning.strikeNumber} نهائياً من السجل؟ لا يمكن التراجع عن هذا الإجراء.`
            : deleteConfirm?.mode === 'revoked'
              ? `سيتم حذف ${numberFormat.format(deleteConfirm.items.length)} إنذار ملغى نهائياً من السجل. لا يمكن التراجع عن هذا الإجراء.`
              : deleteConfirm?.mode === 'all'
                ? `سيتم حذف جميع الإنذارات المعروضة (${numberFormat.format(deleteConfirm.items.length)}) نهائياً من قاعدة البيانات بما فيها النشطة. لا يمكن التراجع عن هذا الإجراء.`
                : ''
        }
        confirmLabel={deleteConfirm?.mode === 'single' ? 'حذف الإنذار' : 'تأكيد الحذف النهائي'}
        tone="danger"
        loading={deleting}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
};
