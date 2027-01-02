import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  Coins,
  Crown,
  ExternalLink,
  KeyRound,
  Shield,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import {
  PUBLIC_ID_LENGTH_OPTIONS,
  PUBLIC_ID_STYLES,
  PublicIdLength,
  PublicIdStyleId,
  STAFF_BADGE_CATALOG,
  StaffBadgeId,
  UserProfile,
  VIP_LEVELS,
  WarningCategory,
  formatNum,
  formatPublicId,
  normalizeAsciiDigits,
  vipLevelFor,
} from '../../types/app';
import {
  BottomSheetModal,
  GoldAvatar,
  GoldButton,
  PublicIdBadge,
  SecondaryButton,
  StaffProfileBanner,
  VipBadge,
  VipUsername,
} from '../ui/LuxUI';
import { LevelCrestSvg, computeAccountDisplayLevel } from '../profile/ProfileShowcaseParts';
import { ROLE_META, numberFormat } from './adminShared';

type EditorTabId = 'identity' | 'vip_wallet' | 'role_banner' | 'moderation';

interface AdminMemberEditorModalProps {
  open: boolean;
  editingUser: UserProfile | null;
  actorId: string;
  onClose: () => void;
  onOpenUserProfile?: (userId: string) => void;
  // Balance
  targetBalance: number | null;
  balanceStatus: 'loading' | 'ready' | 'missing';
  customCoinsDelta: string;
  setCustomCoinsDelta: (val: string) => void;
  onGrantCoins: (delta: number) => Promise<void>;
  // VIP
  selectedVipLevel: number;
  customPointsInput: string;
  vipChanged: boolean;
  onSelectVipPreset: (lvl: number) => void;
  onChangeCustomPoints: (raw: string) => void;
  onSaveVip: () => Promise<void>;
  // Account Display Level (LV.1–LV.99, 0 = auto)
  selectedDisplayLevelOverride: number;
  displayLevelChanged: boolean;
  onChangeDisplayLevelOverride: (lvl: number) => void;
  onSaveDisplayLevel: () => Promise<void>;
  // Public ID
  customPublicIdInput: string;
  selectedPublicIdLength: PublicIdLength | 'custom';
  selectedPublicIdStyle: PublicIdStyleId;
  publicIdServerError: string;
  publicIdValidation:
    | { ok: true; value: number; isUnchangedId: boolean }
    | { ok: false; error: string; isUnchangedId: boolean }
    | null;
  publicIdChanged: boolean;
  onChangePublicIdInput: (val: string) => void;
  onSelectPublicIdLength: (len: PublicIdLength | 'custom') => void;
  onSelectPublicIdStyle: (style: PublicIdStyleId) => void;
  onGenerateRandomPublicId: (lenChoice?: PublicIdLength | 'custom') => void;
  onSavePublicId: () => Promise<void>;
  // Role
  selectedRole: UserProfile['role'];
  onRequestRoleChange: (role: UserProfile['role']) => void;
  // Staff Badge
  selectedStaffBadgeId: StaffBadgeId;
  customStaffBadgeTitle: string;
  staffPreviewVariant: 'banner' | 'compact' | 'pill';
  staffBadgeChanged: boolean;
  onSelectStaffBadgeId: (id: StaffBadgeId) => void;
  onChangeCustomStaffBadgeTitle: (val: string) => void;
  onSelectStaffPreviewVariant: (v: 'banner' | 'compact' | 'pill') => void;
  onSaveStaffBadge: () => Promise<void>;
  // Moderation
  busyKey: string | null;
  onRequestBanToggle: () => void;
  onOpenWarning: (payload: { user: UserProfile; initialCategory?: WarningCategory }) => void;
  onInvalidCoinsToast: () => void;
}

const EDITOR_TABS: Array<{
  id: EditorTabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'identity', label: 'الهوية والمعرّف', icon: KeyRound },
  { id: 'vip_wallet', label: 'VIP والرصيد', icon: Crown },
  { id: 'role_banner', label: 'الرتبة والبنر', icon: ShieldCheck },
  { id: 'moderation', label: 'الإنذار والحظر', icon: Shield },
];

export const AdminMemberEditorModal: React.FC<AdminMemberEditorModalProps> = ({
  open,
  editingUser,
  actorId,
  onClose,
  onOpenUserProfile,
  targetBalance,
  balanceStatus,
  customCoinsDelta,
  setCustomCoinsDelta,
  onGrantCoins,
  selectedVipLevel,
  customPointsInput,
  vipChanged,
  onSelectVipPreset,
  onChangeCustomPoints,
  onSaveVip,
  selectedDisplayLevelOverride,
  displayLevelChanged,
  onChangeDisplayLevelOverride,
  onSaveDisplayLevel,
  customPublicIdInput,
  selectedPublicIdLength,
  selectedPublicIdStyle,
  publicIdServerError,
  publicIdValidation,
  publicIdChanged,
  onChangePublicIdInput,
  onSelectPublicIdLength,
  onSelectPublicIdStyle,
  onGenerateRandomPublicId,
  onSavePublicId,
  selectedRole,
  onRequestRoleChange,
  selectedStaffBadgeId,
  customStaffBadgeTitle,
  staffPreviewVariant,
  staffBadgeChanged,
  onSelectStaffBadgeId,
  onChangeCustomStaffBadgeTitle,
  onSelectStaffPreviewVariant,
  onSaveStaffBadge,
  busyKey,
  onRequestBanToggle,
  onOpenWarning,
  onInvalidCoinsToast,
}) => {
  const [section, setSection] = useState<EditorTabId>('identity');

  useEffect(() => {
    if (open && editingUser) {
      setSection('identity');
    }
  }, [open, editingUser?.id]);

  return (
    <BottomSheetModal
      open={open && Boolean(editingUser)}
      backdropBlur={false}
      onClose={onClose}
      title={editingUser ? `إدارة العضو: ${editingUser.displayName}` : 'إدارة العضو'}
      footer={
        <div className="flex items-center gap-2">
          {editingUser && onOpenUserProfile && (
            <button
              type="button"
              onClick={() => onOpenUserProfile(editingUser.id)}
              className="h-11 px-4 rounded-xl border border-white/[0.12] bg-white/[0.04] hover:bg-white/[0.09] text-xs font-bold text-[#E2E4EC] inline-flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
            >
              <ExternalLink className="h-3.5 w-3.5 text-[#2DD4BF]" />
              <span>فتح الملف</span>
            </button>
          )}
          <SecondaryButton variant="neutral" className="flex-1" onClick={onClose}>
            إغلاق
          </SecondaryButton>
        </div>
      }
    >
      {editingUser && (
        <div className="space-y-4 text-white">
          {/* Compact Identity Summary */}
          <div className="rounded-xl border border-white/[0.09] bg-[#111118] p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <GoldAvatar
                url={editingUser.avatarUrl}
                name={editingUser.displayName}
                size="md"
                frameId={editingUser.activeFrameId}
                vipLevel={selectedVipLevel}
              />
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <VipUsername
                    name={editingUser.displayName}
                    vipLevel={selectedVipLevel}
                    className="font-bold text-sm text-white truncate"
                  />
                  <VipBadge level={selectedVipLevel} size="sm" />
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#8C8F9E] tabular-nums">
                  <span className={(ROLE_META[editingUser.role] || ROLE_META.member).textClass}>
                    {(ROLE_META[editingUser.role] || ROLE_META.member).label}
                  </span>
                  <span>·</span>
                  <span>ID {formatPublicId(editingUser.publicId)}</span>
                  <span>·</span>
                  <span>{numberFormat.format(editingUser.vipPoints || 0)} نقطة</span>
                  {editingUser.isBanned && (
                    <>
                      <span>·</span>
                      <span className="font-bold text-rose-400">موقوف</span>
                    </>
                  )}
                </div>
              </div>
            </div>
            <div className="text-left shrink-0 tabular-nums">
              {balanceStatus === 'loading' ? (
                <span className="text-[11px] text-[#6B6E7D]">...</span>
              ) : balanceStatus === 'missing' ? (
                <span className="text-[11px] text-[#6B6E7D]">بدون محفظة</span>
              ) : (
                <div>
                  <span className="block text-sm font-bold text-[#F5B82E]">
                    {numberFormat.format(targetBalance ?? 0)}
                  </span>
                  <span className="block text-[10px] text-[#8C8F9E]">عملة</span>
                </div>
              )}
            </div>
          </div>

          {/* Section Switcher */}
          <div className="grid grid-cols-4 gap-1 rounded-lg border border-white/[0.08] bg-[#111118] p-1">
            {EDITOR_TABS.map((t) => {
              const Icon = t.icon;
              const active = section === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSection(t.id)}
                  className={`min-h-[38px] px-1.5 rounded-md text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-white/[0.11] text-white'
                      : 'text-[#8C8F9E] hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0 hidden sm:block" />
                  <span className="truncate">{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* SECTION 1: PUBLIC ID & STYLE */}
          {section === 'identity' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-[#9A9CAE]">
                  تعديل رقم الحساب الظاهر ونمط شارة المعرّف دون المساس بمعرّف قاعدة البيانات.
                </p>
                <span
                  className="text-[10px] font-mono text-[#6B6E7D] shrink-0"
                  title={editingUser.id}
                >
                  {editingUser.id.slice(0, 8)}…
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {PUBLIC_ID_LENGTH_OPTIONS.map((len) => {
                  const active = selectedPublicIdLength === len;
                  return (
                    <button
                      key={len}
                      type="button"
                      onClick={() => onSelectPublicIdLength(len)}
                      className={`min-h-[34px] px-2.5 rounded-lg border text-[11px] font-bold tabular-nums transition-colors cursor-pointer ${
                        active
                          ? 'border-[#2DD4BF] bg-[#2DD4BF]/15 text-[#5EEAD4]'
                          : 'border-white/[0.08] bg-[#111118] text-[#9A9CAE] hover:text-white'
                      }`}
                    >
                      {len} أرقام
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => onSelectPublicIdLength('custom')}
                  className={`min-h-[34px] px-2.5 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer ${
                    selectedPublicIdLength === 'custom'
                      ? 'border-[#F5B82E] bg-[#F5B82E]/15 text-[#FDE68A]'
                      : 'border-white/[0.08] bg-[#111118] text-[#9A9CAE] hover:text-white'
                  }`}
                >
                  مخصص
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  dir="ltr"
                  inputMode="numeric"
                  maxLength={10}
                  value={customPublicIdInput}
                  onChange={(e) => {
                    const normalized = normalizeAsciiDigits(e.target.value)
                      .replace(/[^0-9]/g, '')
                      .slice(0, 10);
                    onChangePublicIdInput(normalized);
                  }}
                  placeholder="1 إلى 10 أرقام..."
                  className="flex-1 min-w-[150px] h-10 px-3 rounded-lg bg-[#111118] border border-white/[0.1] text-sm font-bold font-mono text-white tabular-nums text-right outline-none focus:border-[#2DD4BF]"
                />
                <button
                  type="button"
                  onClick={() => onGenerateRandomPublicId(selectedPublicIdLength)}
                  className="h-10 px-3.5 rounded-lg border border-white/[0.12] bg-white/[0.05] hover:bg-white/[0.1] text-xs font-bold text-[#2DD4BF] inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>توليد عشوائي</span>
                </button>
              </div>

              <div className="space-y-1.5">
                <span className="block text-[11px] font-semibold text-[#9A9CAE]">نمط الشارة</span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {PUBLIC_ID_STYLES.map((st) => {
                    const active = selectedPublicIdStyle === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => onSelectPublicIdStyle(st.id)}
                        className={`min-h-[36px] px-2 rounded-lg border text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                          active
                            ? 'border-[#F5B82E]/75 bg-[#F5B82E]/12 text-[#FDE68A]'
                            : 'border-white/[0.08] bg-[#111118] text-[#9A9CAE] hover:text-white'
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

              <div className="rounded-lg border border-white/[0.07] bg-[#0B0B11] px-3.5 py-2.5 flex items-center justify-between gap-2">
                <span className="text-[11px] text-[#8C8F9E]">المعاينة الفورية</span>
                <div className="flex items-center gap-2">
                  <VipUsername
                    name={editingUser.displayName}
                    vipLevel={selectedVipLevel}
                    className="text-xs font-bold text-white"
                  />
                  <PublicIdBadge
                    publicId={customPublicIdInput.trim() || editingUser.publicId}
                    styleId={selectedPublicIdStyle}
                    size="md"
                  />
                </div>
              </div>

              {(publicIdServerError ||
                (publicIdValidation && !publicIdValidation.ok && customPublicIdInput.trim() !== '')) && (
                <div className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-200 flex items-center gap-2">
                  <AlertTriangle className="h-3.5 w-3.5 text-rose-400 shrink-0" />
                  <span>
                    {publicIdServerError ||
                      (publicIdValidation && !publicIdValidation.ok ? publicIdValidation.error : '')}
                  </span>
                </div>
              )}

              <div className="flex justify-end pt-1">
                <GoldButton
                  size="sm"
                  disabled={
                    busyKey === 'publicId' ||
                    !publicIdChanged ||
                    (publicIdValidation !== null && !publicIdValidation.ok)
                  }
                  onClick={() => void onSavePublicId()}
                >
                  {busyKey === 'publicId' ? 'جاري الحفظ...' : 'حفظ المعرّف والنمط'}
                </GoldButton>
              </div>
            </div>
          )}

          {/* SECTION 2: VIP & COINS */}
          {section === 'vip_wallet' && (
            <div className="space-y-5">
              {/* VIP */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Crown className="h-4 w-4 text-[#F5B82E]" />
                    <span>مستوى VIP</span>
                  </h4>
                  <span className="text-xs font-bold text-[#2DD4BF] tabular-nums">
                    المختار: VIP {selectedVipLevel}
                  </span>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5 max-h-[190px] overflow-y-auto p-0.5 no-scrollbar">
                  <button
                    type="button"
                    onClick={() => onSelectVipPreset(0)}
                    className={`min-h-[40px] rounded-lg border text-xs font-bold transition-colors cursor-pointer ${
                      selectedVipLevel === 0
                        ? 'border-[#2DD4BF] bg-[#2DD4BF]/15 text-[#5EEAD4]'
                        : 'border-white/[0.08] bg-[#111118] text-[#9A9CAE] hover:text-white'
                    }`}
                  >
                    VIP 0
                  </button>
                  {VIP_LEVELS.map((v) => (
                    <button
                      key={v.level}
                      type="button"
                      onClick={() => onSelectVipPreset(v.level)}
                      className={`min-h-[40px] rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                        selectedVipLevel === v.level
                          ? 'border-[#2DD4BF] bg-[#2DD4BF]/15'
                          : 'border-white/[0.08] bg-[#111118] opacity-80 hover:opacity-100'
                      }`}
                    >
                      <VipBadge level={v.level} size="sm" staticMode />
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    dir="ltr"
                    min={0}
                    max={1000000000}
                    value={customPointsInput}
                    onChange={(e) => onChangeCustomPoints(e.target.value)}
                    placeholder="نقاط VIP مخصصة"
                    className="flex-1 h-10 px-3 rounded-lg bg-[#111118] border border-white/[0.1] text-xs font-bold text-white tabular-nums text-right outline-none focus:border-[#2DD4BF]"
                  />
                  <GoldButton
                    size="sm"
                    disabled={busyKey === 'vip' || !vipChanged}
                    onClick={() => void onSaveVip()}
                  >
                    {busyKey === 'vip' ? 'جاري الحفظ...' : `حفظ VIP ${selectedVipLevel}`}
                  </GoldButton>
                </div>
              </div>

              {/* Account Display Level (LV.1–LV.99) */}
              {(() => {
                const receivedCoins = Math.max(0, Number(editingUser.receivedGiftCoins) || 0);
                const autoLevel = computeAccountDisplayLevel(receivedCoins, 0);
                const isManual = selectedDisplayLevelOverride >= 1;
                const previewLvl = isManual ? selectedDisplayLevelOverride : autoLevel;
                const LV_PRESETS = [0, 10, 25, 45, 65, 80, 99];
                return (
                  <div className="border-t border-white/[0.07] pt-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                        <Sparkles className="h-4 w-4 text-[#F3D27A]" />
                        <span>مستوى الهدايا المستلمة (LV)</span>
                      </h4>
                      <span className="text-[11px] font-bold text-[#F3D27A] tabular-nums">
                        {isManual ? `يدوي: LV.${selectedDisplayLevelOverride}` : `تلقائي: LV.${autoLevel}`}
                      </span>
                    </div>

                    {/* Live Crest Preview */}
                    <div className="rounded-xl bg-[#0B0B11] px-3.5 py-3 flex items-center justify-between gap-3">
                      <div className="text-right space-y-0.5 min-w-0">
                        <p className="text-[11px] font-semibold text-white/85">معاينة الشارة</p>
                        <p className="text-[10px] text-white/45 tabular-nums">
                          {isManual
                            ? `مثبت يدوياً على LV.${selectedDisplayLevelOverride}`
                            : `محسوب تلقائياً من الهدايا المستلمة (${formatNum(receivedCoins)} عملة)`}
                        </p>
                      </div>
                      <div className="shrink-0 overflow-visible py-0.5">
                        <LevelCrestSvg displayLevel={previewLvl} heightClass="h-[22px]" />
                      </div>
                    </div>

                    {/* Quick Presets */}
                    <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
                      {LV_PRESETS.map((preset) => {
                        const active = selectedDisplayLevelOverride === preset;
                        return (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => onChangeDisplayLevelOverride(preset)}
                            className={`min-h-[36px] rounded-lg border text-[11px] font-bold tabular-nums transition-colors cursor-pointer ${
                              active
                                ? 'border-[#F3D27A] bg-[#F3D27A]/15 text-[#FFF6DA]'
                                : 'border-white/[0.08] bg-[#111118] text-[#9A9CAE] hover:text-white'
                            }`}
                          >
                            {preset === 0 ? 'تلقائي' : `LV.${preset}`}
                          </button>
                        );
                      })}
                    </div>

                    {/* Slider + Exact Input + Save */}
                    <div className="flex items-center gap-2.5">
                      <input
                        type="range"
                        min={1}
                        max={99}
                        value={previewLvl}
                        onChange={(e) => onChangeDisplayLevelOverride(Number(e.target.value))}
                        aria-label="مستوى الحساب LV"
                        className="flex-1 accent-[#F3D27A] cursor-pointer"
                      />
                      <input
                        type="number"
                        dir="ltr"
                        min={1}
                        max={99}
                        value={isManual ? selectedDisplayLevelOverride : ''}
                        onChange={(e) => {
                          const raw = e.target.value.trim();
                          if (!raw) {
                            onChangeDisplayLevelOverride(0);
                            return;
                          }
                          const n = Number(raw);
                          if (Number.isFinite(n)) {
                            onChangeDisplayLevelOverride(Math.max(1, Math.min(99, Math.floor(n))));
                          }
                        }}
                        placeholder={String(autoLevel)}
                        className="w-16 h-10 px-2 rounded-lg bg-[#111118] border border-white/[0.1] text-xs font-bold text-white tabular-nums text-center outline-none focus:border-[#F3D27A]"
                      />
                      <GoldButton
                        size="sm"
                        disabled={busyKey === 'displayLevel' || !displayLevelChanged}
                        onClick={() => void onSaveDisplayLevel()}
                      >
                        {busyKey === 'displayLevel'
                          ? 'جاري الحفظ...'
                          : isManual
                            ? `حفظ LV.${selectedDisplayLevelOverride}`
                            : 'إعادة للتلقائي'}
                      </GoldButton>
                    </div>
                  </div>
                );
              })()}

              <div className="border-t border-white/[0.07] pt-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Coins className="h-4 w-4 text-[#F5B82E]" />
                    <span>تعديل رصيد العملات</span>
                  </h4>
                  <span className="text-[11px] text-[#8C8F9E] tabular-nums">
                    الحالي:{' '}
                    {balanceStatus === 'ready'
                      ? numberFormat.format(targetBalance ?? 0)
                      : '—'}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {[10000, 100000, 1000000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      disabled={busyKey === 'coins' || balanceStatus === 'missing'}
                      onClick={() => void onGrantCoins(amt)}
                      className="h-10 rounded-lg border border-white/[0.1] bg-[#111118] hover:bg-white/[0.08] text-xs font-bold text-white tabular-nums cursor-pointer disabled:opacity-40 transition-colors"
                    >
                      +{numberFormat.format(amt)}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    dir="ltr"
                    value={customCoinsDelta}
                    onChange={(e) => setCustomCoinsDelta(e.target.value)}
                    placeholder="مبلغ مخصص (+ أو -)"
                    className="flex-1 h-10 px-3 rounded-lg bg-[#111118] border border-white/[0.1] text-xs font-bold text-white tabular-nums text-right outline-none focus:border-[#2DD4BF]"
                  />
                  <SecondaryButton
                    size="sm"
                    disabled={busyKey === 'coins' || balanceStatus === 'missing'}
                    onClick={() => {
                      const val = Math.trunc(Number(customCoinsDelta));
                      if (!Number.isFinite(val) || val === 0) {
                        onInvalidCoinsToast();
                        return;
                      }
                      void onGrantCoins(val);
                    }}
                  >
                    {busyKey === 'coins' ? 'جاري التنفيذ...' : 'تطبيق'}
                  </SecondaryButton>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 3: ROLE & STAFF BANNER */}
          {section === 'role_banner' && (
            <div className="space-y-5">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-white">رتبة الحساب</h4>
                  {editingUser.id === actorId && (
                    <span className="text-[11px] text-[#8C8F9E]">حسابك الحالي</span>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(['member', 'moderator', 'admin'] as const).map((r) => {
                    const active = selectedRole === r;
                    const selfDemoteLocked = editingUser.id === actorId && r !== 'admin';
                    return (
                      <button
                        key={r}
                        type="button"
                        disabled={busyKey === 'role' || selfDemoteLocked}
                        onClick={() => onRequestRoleChange(r)}
                        className={`h-10 rounded-lg border text-xs font-bold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                          active
                            ? 'border-[#2DD4BF] bg-[#2DD4BF]/15 text-[#5EEAD4]'
                            : 'border-white/[0.08] bg-[#111118] text-[#9A9CAE] hover:text-white'
                        }`}
                      >
                        {ROLE_META[r].label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-white/[0.07] pt-4 space-y-3">
                <h4 className="text-xs font-bold text-white">البنر الإداري على الملف</h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectStaffBadgeId('none');
                      onChangeCustomStaffBadgeTitle('');
                    }}
                    className={`min-h-[38px] px-2.5 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer ${
                      selectedStaffBadgeId === 'none'
                        ? 'border-white/40 bg-white/[0.12] text-white'
                        : 'border-white/[0.08] bg-[#111118] text-[#9A9CAE] hover:text-white'
                    }`}
                  >
                    بدون بنر
                  </button>
                  {STAFF_BADGE_CATALOG.map((preset) => {
                    const active = selectedStaffBadgeId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => onSelectStaffBadgeId(preset.id)}
                        className={`min-h-[38px] px-2.5 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                          active
                            ? 'text-white'
                            : 'border-white/[0.08] bg-[#111118] text-[#C8CAD6] hover:text-white'
                        }`}
                        style={
                          active
                            ? {
                                borderColor: preset.accentHex,
                                background: `${preset.secondaryHex}35`,
                              }
                            : undefined
                        }
                      >
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: preset.accentHex }}
                        />
                        <span className="truncate">{preset.title}</span>
                      </button>
                    );
                  })}
                </div>

                {selectedStaffBadgeId !== 'none' && (() => {
                  const activePreset = STAFF_BADGE_CATALOG.find(
                    (p) => p.id === selectedStaffBadgeId
                  );
                  return (
                    <div className="space-y-3">
                      <input
                        type="text"
                        maxLength={32}
                        value={customStaffBadgeTitle}
                        onChange={(e) => onChangeCustomStaffBadgeTitle(e.target.value)}
                        placeholder={activePreset?.title || 'مسمى مخصص للبنر (اختياري)'}
                        className="w-full h-10 px-3 rounded-lg bg-[#111118] border border-white/[0.1] text-xs font-bold text-white outline-none focus:border-[#F5B82E]"
                      />
                      {activePreset?.titlePresets && activePreset.titlePresets.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {activePreset.titlePresets.map((label) => (
                            <button
                              key={label}
                              type="button"
                              onClick={() => onChangeCustomStaffBadgeTitle(label)}
                              className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold cursor-pointer transition-colors ${
                                customStaffBadgeTitle.trim() === label
                                  ? 'border-[#F5B82E]/70 bg-[#F5B82E]/15 text-[#FDE68A]'
                                  : 'border-white/[0.08] bg-[#111118] text-[#9A9CAE] hover:text-white'
                              }`}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      )}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] text-[#8C8F9E]">معاينة الظهور</span>
                          <div className="inline-flex rounded-md border border-white/[0.08] bg-[#111118] p-0.5 gap-0.5">
                            {(
                              [
                                { id: 'banner', label: 'بنر' },
                                { id: 'compact', label: 'مختصر' },
                                { id: 'pill', label: 'شارة' },
                              ] as const
                            ).map((m) => (
                              <button
                                key={m.id}
                                type="button"
                                onClick={() => onSelectStaffPreviewVariant(m.id)}
                                className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                                  staffPreviewVariant === m.id
                                    ? 'bg-white/[0.12] text-white'
                                    : 'text-[#8C8F9E] hover:text-white'
                                }`}
                              >
                                {m.label}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div className="rounded-lg border border-white/[0.06] bg-[#0B0B11] p-3 flex items-center justify-center">
                          <StaffProfileBanner
                            badgeId={selectedStaffBadgeId}
                            customTitle={customStaffBadgeTitle}
                            variant={staffPreviewVariant}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })()}

                <div className="flex justify-end">
                  <GoldButton
                    size="sm"
                    disabled={busyKey === 'staffBadge' || !staffBadgeChanged}
                    onClick={() => void onSaveStaffBadge()}
                  >
                    {busyKey === 'staffBadge'
                      ? 'جاري الحفظ...'
                      : selectedStaffBadgeId === 'none'
                        ? 'إزالة البنر'
                        : 'حفظ البنر'}
                  </GoldButton>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 4: MODERATION & BAN */}
          {section === 'moderation' && (
            <div className="space-y-3">
              <div className="rounded-xl border border-white/[0.08] bg-[#111118] p-4 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[#8C8F9E]">الحالة الحالية</span>
                  <span className={editingUser.isBanned ? 'font-bold text-rose-400' : 'font-bold text-emerald-400'}>
                    {editingUser.isBanned ? 'موقوف' : 'نشط'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#8C8F9E]">المستوى</span>
                  <span className="font-bold text-white tabular-nums">
                    VIP {vipLevelFor(editingUser.vipPoints || 0)}
                  </span>
                </div>
              </div>

              {editingUser.id === actorId ? (
                <div className="rounded-xl border border-white/[0.08] bg-[#111118] p-4 text-center text-xs text-[#8C8F9E]">
                  لا يمكن إصدار إنذار أو إيقاف حسابك الإداري الشخصي.
                </div>
              ) : (
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() =>
                      onOpenWarning({
                        user: editingUser,
                        initialCategory: 'other',
                      })
                    }
                    className="w-full h-11 rounded-lg border border-amber-500/35 bg-amber-500/12 hover:bg-amber-500/20 text-amber-200 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <AlertTriangle className="h-4 w-4" />
                    <span>إصدار إنذار متدرج للعضو</span>
                  </button>

                  <button
                    type="button"
                    disabled={busyKey === 'ban'}
                    onClick={onRequestBanToggle}
                    className={`w-full h-11 rounded-lg border text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-50 ${
                      editingUser.isBanned
                        ? 'border-teal-500/40 bg-teal-500/12 text-teal-300 hover:bg-teal-500/22'
                        : 'border-rose-500/40 bg-rose-500/12 text-rose-300 hover:bg-rose-500/22'
                    }`}
                  >
                    {editingUser.isBanned ? (
                      <>
                        <UserCheck className="h-4 w-4" />
                        <span>إلغاء إيقاف الحساب</span>
                      </>
                    ) : (
                      <>
                        <Ban className="h-4 w-4" />
                        <span>إيقاف وحظر الحساب</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </BottomSheetModal>
  );
};
