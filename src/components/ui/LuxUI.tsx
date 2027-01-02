import React, {
  Component,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { useBodyScrollLock } from '../../hooks/useBodyScrollLock';
import { hapticLight } from '../../utils/haptics';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Crown,
  Headphones,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import {
  PublicIdStyleId,
  formatPublicId,
  isNonRandomPublicId,
  resolvePublicIdStyle,
  resolveStaffBadge,
  vipColors,
  vipNameVisualFor,
} from '../../types/app';

export const GoldButton: React.FC<{
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  type?: 'button' | 'submit';
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}> = ({ children, onClick, disabled, type = 'button', className = '', size = 'md' }) => {
  const sizeClass =
    size === 'sm'
      ? 'min-h-[40px] px-4 py-2 text-xs rounded-xl'
      : size === 'lg'
        ? 'min-h-[50px] px-6 py-3.5 text-base rounded-2xl'
        : 'min-h-[44px] px-5 py-2.5 text-sm rounded-2xl';

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`relative overflow-hidden lux-gold-gradient text-black font-extrabold inline-flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(245,184,46,0.26),inset_0_1px_0_rgba(255,255,255,0.62)] hover:brightness-[1.06] hover:shadow-[0_10px_28px_rgba(245,184,46,0.34),inset_0_1px_0_rgba(255,255,255,0.72)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDE68A] transition-all duration-150 disabled:opacity-45 disabled:pointer-events-none cursor-pointer ${sizeClass} ${className}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/30 to-transparent"
      />
      <span className="relative z-10 inline-flex items-center justify-center gap-2">{children}</span>
    </button>
  );
};

export const SecondaryButton: React.FC<{
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  type?: 'button' | 'submit';
  variant?: 'neutral' | 'teal' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}> = ({
  children,
  onClick,
  disabled,
  type = 'button',
  variant = 'neutral',
  size = 'md',
  className = '',
}) => {
  const sizeClass =
    size === 'sm'
      ? 'min-h-[40px] px-4 py-2 text-xs rounded-xl'
      : size === 'lg'
        ? 'min-h-[50px] px-6 py-3.5 text-base rounded-2xl'
        : 'min-h-[44px] px-5 py-2.5 text-sm rounded-2xl';

  const toneClass =
    variant === 'teal'
      ? 'relative overflow-hidden lux-teal-gradient text-black font-black shadow-[0_8px_24px_rgba(45,212,191,0.25),inset_0_1px_0_rgba(255,255,255,0.56)] hover:brightness-[1.06]'
      : variant === 'danger'
        ? 'bg-[#E5484D]/12 dark:bg-[#E5484D]/14 border border-[#E5484D]/40 dark:border-[#E5484D]/45 text-[#DC2626] dark:text-[#FF8C90] hover:bg-[#E5484D]/20 dark:hover:bg-[#E5484D]/22 font-extrabold'
        : variant === 'ghost'
          ? 'bg-transparent text-[#5C6070] hover:text-[#15161D] hover:bg-black/[0.045] dark:text-[#9A9AA6] dark:hover:text-white dark:hover:bg-white/[0.05] font-bold'
          : 'bg-gradient-to-b from-white to-[#F2EFE8] dark:from-[#20202B] dark:to-[#171720] border border-black/[0.1] dark:border-white/[0.1] text-[#15161D] dark:text-white hover:border-black/20 dark:hover:border-white/25 dark:hover:from-[#262634] dark:hover:to-[#1C1C27] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_3px_10px_rgba(20,20,30,0.06)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.09),0_4px_12px_rgba(0,0,0,0.24)] font-extrabold';

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-2 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2DD4BF]/70 transition-all duration-150 disabled:opacity-45 disabled:pointer-events-none cursor-pointer ${sizeClass} ${toneClass} ${className}`}
    >
      {children}
    </button>
  );
};

export const SurfaceCard: React.FC<{
  children: React.ReactNode;
  className?: string;
  elevated?: boolean;
}> = ({ children, className = '', elevated = false }) => (
  <div
    className={`rounded-2xl sm:rounded-3xl ${
      elevated ? 'lux-surface-elevated' : 'lux-surface'
    } ${className}`}
  >
    {children}
  </div>
);

export const SectionHeader: React.FC<{
  title: string;
  actionLabel?: string;
  onAction?: () => void;
  trailing?: React.ReactNode;
}> = ({ title, actionLabel, onAction, trailing }) => (
  <div className="flex items-center justify-between gap-3">
    <h3 className="font-display text-lg font-extrabold text-[#15161D] dark:text-white">{title}</h3>
    {trailing}
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="min-h-[44px] px-2.5 -my-1 rounded-xl text-xs font-bold text-[#0D9488] hover:text-[#0F766E] hover:bg-black/[0.03] dark:text-[#2DD4BF] dark:hover:text-[#5EEAD4] dark:hover:bg-white/[0.04] inline-flex items-center gap-1 transition-colors cursor-pointer"
      >
        <span>{actionLabel}</span>
        <ChevronLeft className="w-3.5 h-3.5" />
      </button>
    )}
  </div>
);

export const PageHeader: React.FC<{
  title: string;
  subtitle?: string;
  leading?: React.ReactNode;
  center?: React.ReactNode;
  trailing?: React.ReactNode;
  sticky?: boolean;
  className?: string;
}> = ({ title, subtitle, leading, center, trailing, sticky = true, className = '' }) => (
  <header
    className={`${
      sticky ? 'sticky top-0 z-20' : 'relative'
    } lux-glass border-b border-black/[0.06] dark:border-white/[0.08] pt-[max(0.5rem,env(safe-area-inset-top))] pb-2.5 pl-[max(0.875rem,env(safe-area-inset-left))] pr-[max(0.875rem,env(safe-area-inset-right))] sm:px-6 ${className}`}
  >
    <div className="max-w-6xl mx-auto min-h-[48px] flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5 min-w-0">
        {leading}
        <div className="min-w-0">
          <h1 className="font-display text-lg sm:text-xl font-black text-[#15161D] dark:text-white truncate leading-tight">
            {title}
          </h1>
          {subtitle && (
            <p className="text-[11px] font-semibold text-[#5C6070] dark:text-[#9A9CAE] truncate mt-0.5">
              {subtitle}
            </p>
          )}
        </div>
      </div>
      {center && <div className="hidden sm:flex items-center justify-center shrink-0">{center}</div>}
      {trailing && <div className="flex items-center gap-2 shrink-0">{trailing}</div>}
    </div>
  </header>
);

export const SkeletonBlock: React.FC<{ className?: string }> = ({ className = 'h-4 w-full' }) => (
  <div aria-hidden="true" className={`fff-skeleton rounded-xl ${className}`} />
);

export const SkeletonCard: React.FC<{
  variant?: 'room' | 'row' | 'post' | 'tile';
  className?: string;
}> = ({ variant = 'row', className = '' }) => {
  if (variant === 'tile') {
    return (
      <div
        aria-hidden="true"
        className={`lux-surface rounded-2xl p-3.5 space-y-3 ${className}`}
      >
        <div className="fff-skeleton h-28 w-full rounded-xl" />
        <div className="fff-skeleton h-4 w-3/4 rounded-lg" />
        <div className="fff-skeleton h-3 w-1/2 rounded-lg" />
      </div>
    );
  }

  if (variant === 'post') {
    return (
      <div
        aria-hidden="true"
        className={`lux-surface rounded-2xl sm:rounded-3xl p-4 space-y-3.5 ${className}`}
      >
        <div className="flex items-center gap-3">
          <div className="fff-skeleton w-11 h-11 rounded-full shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="fff-skeleton h-3.5 w-32 rounded-lg" />
            <div className="fff-skeleton h-2.5 w-20 rounded-lg" />
          </div>
        </div>
        <div className="space-y-2">
          <div className="fff-skeleton h-3.5 w-full rounded-lg" />
          <div className="fff-skeleton h-3.5 w-5/6 rounded-lg" />
        </div>
        <div className="fff-skeleton h-40 w-full rounded-2xl" />
      </div>
    );
  }

  if (variant === 'room') {
    return (
      <div
        aria-hidden="true"
        className={`lux-surface rounded-2xl p-3 flex items-center gap-3.5 ${className}`}
      >
        <div className="fff-skeleton w-16 h-16 rounded-2xl shrink-0" />
        <div className="flex-1 min-w-0 space-y-2">
          <div className="fff-skeleton h-4 w-2/3 rounded-lg" />
          <div className="fff-skeleton h-3 w-1/2 rounded-lg" />
          <div className="flex items-center gap-2 pt-0.5">
            <div className="fff-skeleton h-5 w-16 rounded-full" />
            <div className="fff-skeleton h-5 w-14 rounded-full" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`lux-surface rounded-2xl p-3.5 flex items-center gap-3 ${className}`}
    >
      <div className="fff-skeleton w-11 h-11 rounded-full shrink-0" />
      <div className="flex-1 min-w-0 space-y-2">
        <div className="fff-skeleton h-3.5 w-2/5 rounded-lg" />
        <div className="fff-skeleton h-3 w-3/4 rounded-lg" />
      </div>
      <div className="fff-skeleton w-12 h-6 rounded-xl shrink-0" />
    </div>
  );
};

export const SkeletonList: React.FC<{
  count?: number;
  variant?: 'room' | 'row' | 'post' | 'tile';
  className?: string;
}> = ({ count = 4, variant = 'row', className = '' }) => (
  <div
    role="status"
    aria-label="جاري التحميل"
    className={
      variant === 'tile'
        ? `grid grid-cols-2 gap-3 ${className}`
        : `space-y-2.5 ${className}`
    }
  >
    {Array.from({ length: count }).map((_, idx) => (
      <SkeletonCard key={idx} variant={variant} />
    ))}
  </div>
);

export const EmptyState: React.FC<{
  icon?: React.ReactNode;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  actionTone?: 'gold' | 'teal' | 'neutral';
  compact?: boolean;
  className?: string;
}> = ({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  actionTone = 'gold',
  compact = false,
  className = '',
}) => (
  <div
    className={`lux-surface rounded-3xl text-center flex flex-col items-center justify-center ${
      compact ? 'px-5 py-7 gap-2.5' : 'px-6 py-10 gap-3.5'
    } ${className}`}
  >
    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#F5B82E]/16 via-[#2DD4BF]/12 to-[#A78BFA]/12 border border-black/[0.07] dark:border-white/[0.1] text-[#B47709] dark:text-[#F5B82E] flex items-center justify-center shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]">
      {icon || <Sparkles className="w-6 h-6" />}
    </div>
    <div className="space-y-1 max-w-xs">
      <h4 className="font-display text-base font-extrabold text-[#15161D] dark:text-white">
        {title}
      </h4>
      {description && (
        <p className="text-xs sm:text-[13px] text-[#5C6070] dark:text-[#9A9CAE] leading-relaxed">
          {description}
        </p>
      )}
    </div>
    {actionLabel && onAction && (
      <div className="pt-1">
        {actionTone === 'gold' ? (
          <GoldButton size="md" onClick={onAction}>
            {actionLabel}
          </GoldButton>
        ) : (
          <SecondaryButton
            variant={actionTone === 'teal' ? 'teal' : 'neutral'}
            size="md"
            onClick={onAction}
          >
            {actionLabel}
          </SecondaryButton>
        )}
      </div>
    )}
  </div>
);

export const ErrorState: React.FC<{
  title?: string;
  description?: string;
  retryLabel?: string;
  onRetry?: () => void;
  retrying?: boolean;
  compact?: boolean;
  className?: string;
}> = ({
  title = 'تعذر تحميل البيانات',
  description = 'تأكد من اتصالك بالإنترنت ثم حاول مرة أخرى.',
  retryLabel = 'إعادة المحاولة',
  onRetry,
  retrying = false,
  compact = false,
  className = '',
}) => (
  <div
    role="alert"
    className={`lux-surface border-[#E5484D]/30 rounded-3xl text-center flex flex-col items-center justify-center ${
      compact ? 'px-5 py-7 gap-2.5' : 'px-6 py-10 gap-3.5'
    } ${className}`}
  >
    <div className="w-14 h-14 rounded-2xl bg-[#E5484D]/14 border border-[#E5484D]/35 text-[#DC2626] dark:text-[#FB7185] flex items-center justify-center">
      <AlertTriangle className="w-6 h-6" />
    </div>
    <div className="space-y-1 max-w-xs">
      <h4 className="font-display text-base font-extrabold text-[#15161D] dark:text-white">
        {title}
      </h4>
      <p className="text-xs sm:text-[13px] text-[#5C6070] dark:text-[#9A9CAE] leading-relaxed">
        {description}
      </p>
    </div>
    {onRetry && (
      <div className="pt-1">
        <SecondaryButton variant="teal" size="md" disabled={retrying} onClick={onRetry}>
          <RefreshCw className={`w-4 h-4 ${retrying ? 'animate-spin' : ''}`} />
          <span>{retrying ? 'جاري المحاولة...' : retryLabel}</span>
        </SecondaryButton>
      </div>
    )}
  </div>
);

export const MenuGroup: React.FC<{
  label?: string;
  children: React.ReactNode;
  className?: string;
}> = ({ label, children, className = '' }) => (
  <div className={`space-y-2 ${className}`}>
    {label && (
      <p className="text-[11px] font-extrabold text-[#5C6070] dark:text-[#9A9AA8] tracking-wide px-1.5 flex items-center gap-2">
        <span>{label}</span>
        <span aria-hidden="true" className="flex-1 h-px bg-gradient-to-l from-black/[0.08] dark:from-white/[0.09] to-transparent" />
      </p>
    )}
    <div className="lux-surface rounded-2xl overflow-hidden divide-y divide-black/[0.06] dark:divide-white/[0.055]">
      {children}
    </div>
  </div>
);

export const MenuListItem: React.FC<{
  icon: React.ReactNode;
  iconClass?: string;
  iconBgClass?: string;
  title: string;
  subtitle?: string;
  rightBadge?: React.ReactNode;
  hideChevron?: boolean;
  disabled?: boolean;
  onClick: () => void;
}> = ({
  icon,
  iconClass = 'text-[#0D9488] dark:text-[#2DD4BF]',
  iconBgClass = 'bg-black/[0.04] dark:bg-white/[0.04]',
  title,
  subtitle,
  rightBadge,
  hideChevron = false,
  disabled = false,
  onClick,
}) => (
  <button
    type="button"
    disabled={disabled}
    onClick={onClick}
    className="group w-full min-h-[58px] px-4 py-3 flex items-center justify-between gap-3 hover:bg-gradient-to-l hover:from-black/[0.03] dark:hover:from-white/[0.045] hover:to-transparent active:bg-black/[0.05] dark:active:bg-white/[0.06] focus-visible:outline-none focus-visible:bg-black/[0.03] dark:focus-visible:bg-white/[0.045] transition-all duration-150 text-right cursor-pointer disabled:opacity-50"
  >
    <div className="flex items-center gap-3.5 min-w-0 flex-1">
      <span
        className={`w-10 h-10 rounded-xl ${iconBgClass} ${iconClass} border border-black/[0.06] dark:border-white/[0.07] shadow-[inset_0_1px_0_rgba(255,255,255,0.6)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-[1.05]`}
      >
        {icon}
      </span>
      <div className="min-w-0">
        <span className="text-[15px] font-extrabold text-[#15161D] group-hover:text-black dark:text-[#F6F6F9] dark:group-hover:text-white block truncate transition-colors">
          {title}
        </span>
        {subtitle && (
          <span className="text-xs text-[#5C6070] dark:text-[#90909E] block truncate mt-0.5">{subtitle}</span>
        )}
      </div>
    </div>
    <div className="flex items-center gap-2 shrink-0">
      {rightBadge}
      {!hideChevron && (
        <ChevronLeft className="w-4 h-4 text-[#8C90A0] group-hover:text-[#15161D] dark:text-[#7C7C88] dark:group-hover:text-[#D4D4DE] group-hover:-translate-x-0.5 transition-all duration-150" />
      )}
    </div>
  </button>
);

export const ActionSheetOption: React.FC<{
  label: string;
  hint?: string;
  icon?: React.ReactNode;
  variant?: 'teal' | 'gold' | 'default' | 'danger' | 'ghost';
  disabled?: boolean;
  trailing?: React.ReactNode;
  onClick: () => void;
}> = ({
  label,
  hint,
  icon,
  variant = 'default',
  disabled = false,
  trailing,
  onClick,
}) => {
  const toneClass =
    variant === 'teal'
      ? 'lux-teal-gradient text-black font-black shadow-[0_6px_18px_rgba(45,212,191,0.25)]'
      : variant === 'gold'
        ? 'lux-gold-gradient text-black font-black shadow-[0_6px_18px_rgba(245,184,46,0.25)]'
        : variant === 'danger'
          ? 'bg-[#E5484D]/10 dark:bg-[#E5484D]/14 border border-[#E5484D]/35 text-[#DC2626] dark:text-[#FF8C90] hover:bg-[#E5484D]/18 dark:hover:bg-[#E5484D]/22 font-extrabold'
          : variant === 'ghost'
            ? 'bg-transparent text-[#5C6070] hover:text-[#15161D] hover:bg-black/[0.04] dark:text-[#9A9AA6] dark:hover:text-white dark:hover:bg-white/[0.04] font-bold'
            : 'bg-[#1C1C20] border border-white/[0.08] hover:border-white/[0.18] hover:bg-[#242429] text-[#EAEAEF] font-bold';

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`w-full min-h-[48px] px-4 py-3 rounded-2xl flex items-center justify-between gap-3 text-sm active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2DD4BF]/70 transition-all cursor-pointer disabled:opacity-45 disabled:pointer-events-none ${toneClass}`}
    >
      <div className="flex items-center gap-3 min-w-0">
        {icon && <span className="shrink-0">{icon}</span>}
        <div className="text-right min-w-0">
          <span className="block truncate">{label}</span>
          {hint && (
            <span
              className={`block text-[11px] font-medium truncate ${
                variant === 'teal' || variant === 'gold' ? 'text-black/70' : 'text-[#8E8E9B]'
              }`}
            >
              {hint}
            </span>
          )}
        </div>
      </div>
      {trailing && <span className="shrink-0">{trailing}</span>}
    </button>
  );
};

export interface TabOption<T extends string> {
  id: T;
  label: string;
  badge?: number | string;
}

export function SegmentedTabs<T extends string>({
  options,
  value,
  onChange,
  accent = 'teal',
  fullWidth = false,
  className = '',
}: {
  options: readonly TabOption<T>[];
  value: T;
  onChange: (next: T) => void;
  accent?: 'teal' | 'gold' | 'surface';
  fullWidth?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`inline-flex items-center gap-1 bg-black/[0.05] dark:bg-[#13131C]/95 p-1 rounded-2xl border border-black/[0.07] dark:border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] ${
        fullWidth ? 'w-full grid' : ''
      } ${className}`}
      style={fullWidth ? { gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` } : undefined}
    >
      {options.map((opt) => {
        const active = opt.id === value;
        const activeClass =
          accent === 'gold'
            ? 'lux-gold-gradient text-black font-black shadow-[0_3px_12px_rgba(245,184,46,0.28)]'
            : accent === 'surface'
              ? 'bg-white text-[#0F766E] dark:bg-[#232332] dark:text-[#2DD4BF] font-black shadow-sm dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]'
              : 'lux-teal-gradient text-black font-black shadow-[0_3px_12px_rgba(45,212,191,0.26)]';

        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            className={`min-h-[40px] px-3.5 rounded-xl text-xs whitespace-nowrap inline-flex items-center justify-center gap-1.5 transition-all duration-150 cursor-pointer ${
              active ? activeClass : 'text-[#5C6070] hover:text-[#15161D] dark:text-[#9A9CAE] dark:hover:text-white font-bold'
            }`}
          >
            <span>{opt.label}</span>
            {opt.badge !== undefined && (
              <span className="tabular-nums opacity-85">({opt.badge})</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export interface VipWaveMeta {
  tier: number;
  title: string;
  description: string;
  primary: string;
  secondary: string;
  accent: string;
  ringCount: number;
  wide: boolean;
  hasOrbit: boolean;
  hasDoubleOrbit: boolean;
  sparkCount: number;
}

export function vipWaveMeta(vipLevel: number): VipWaveMeta {
  if (vipLevel >= 24) {
    return {
      tier: 12,
      title: 'العرش الأسمى المشع (V24)',
      description: 'موجات أوبسيديان سباعية الحلقات بهالة ذهب ملكي مشع وبريق عاجي',
      primary: '#FFE484',
      secondary: '#D97706',
      accent: '#FFFBEB',
      ringCount: 7,
      wide: true,
      hasOrbit: true,
      hasDoubleOrbit: true,
      sparkCount: 14,
    };
  }
  if (vipLevel >= 23) {
    return {
      tier: 11,
      title: 'الكسوف الأسود المضيء (V23)',
      description: 'موجات أوبسيديان سوداء سداسية الحلقات بحافة فضية ثلجية عالية التباين',
      primary: '#F4F4F5',
      secondary: '#71717A',
      accent: '#FFFFFF',
      ringCount: 6,
      wide: true,
      hasOrbit: true,
      hasDoubleOrbit: true,
      sparkCount: 12,
    };
  }
  if (vipLevel >= 22) {
    return {
      tier: 10,
      title: 'النصل البلاتيني الكرومي (V22)',
      description: 'موجات كروم فضي وأزرق فولاذي خماسية الحلقات بهالة مزدوجة',
      primary: '#F8FAFC',
      secondary: '#60A5FA',
      accent: '#FFFFFF',
      ringCount: 5,
      wide: true,
      hasOrbit: true,
      hasDoubleOrbit: true,
      sparkCount: 8,
    };
  }
  if (vipLevel >= 21) {
    return {
      tier: 9,
      title: 'التاج الوردي المضيء (V21)',
      description: 'موجات فوشي وردي وأوركيد كهربائي خماسية الحلقات ببريق لؤلؤي',
      primary: '#FF4EC6',
      secondary: '#D946EF',
      accent: '#FFF1F8',
      ringCount: 5,
      wide: true,
      hasOrbit: true,
      hasDoubleOrbit: true,
      sparkCount: 8,
    };
  }
  if (vipLevel >= 20) {
    return {
      tier: 8,
      title: 'العنقاء القرمزية الإمبراطورية (V20)',
      description: 'موجات ياقوت قرمزي وذهب مشع خماسية الحلقات بهالة نارية مصقولة',
      primary: '#FF2A6D',
      secondary: '#FFD93D',
      accent: '#FFF3B0',
      ringCount: 5,
      wide: true,
      hasOrbit: true,
      hasDoubleOrbit: true,
      sparkCount: 7,
    };
  }
  if (vipLevel >= 19) {
    return {
      tier: 7,
      title: 'المنشور الماسي الكهربائي (V19)',
      description: 'موجات سماوي ليزري وأزرق كوبالت رباعية الحلقات عالية النقاء',
      primary: '#22E6FF',
      secondary: '#2563EB',
      accent: '#F0FDFF',
      ringCount: 4,
      wide: true,
      hasOrbit: true,
      hasDoubleOrbit: true,
      sparkCount: 6,
    };
  }
  if (vipLevel === 18) {
    return {
      tier: 6,
      title: 'الختم الملكي المزدوج (V18)',
      description: 'موجات بنفسجي ملكي كهربائي وذهب شمسي رباعية الحلقات متناغمة',
      primary: '#C084FC',
      secondary: '#FFE566',
      accent: '#FAF5FF',
      ringCount: 4,
      wide: true,
      hasOrbit: true,
      hasDoubleOrbit: true,
      sparkCount: 5,
    };
  }
  if (vipLevel >= 17) {
    return {
      tier: 6,
      title: 'موجات الفوشي الوردي (V17)',
      description: 'موجات حريرية وردية وذهبية مع هالة ضوئية مزدوجة فائقة النعومة',
      primary: '#FF4FA3',
      secondary: '#FDE68A',
      accent: '#FCE7F3',
      ringCount: 3,
      wide: true,
      hasOrbit: true,
      hasDoubleOrbit: true,
      sparkCount: 4,
    };
  }
  if (vipLevel === 16) {
    return {
      tier: 6,
      title: 'موجات البرغندي الملكي (V16)',
      description: 'موجات برغندي مخملية بلمسة ذهب شامبانيا وهالة ضوئية مزدوجة فاخرة',
      primary: '#B81D46',
      secondary: '#E5B974',
      accent: '#FDE4EB',
      ringCount: 4,
      wide: true,
      hasOrbit: true,
      hasDoubleOrbit: true,
      sparkCount: 5,
    };
  }
  if (vipLevel >= 13) {
    return {
      tier: 5,
      title: 'موجات نارية ذهبية (V13–V15)',
      description: 'نبضات عنبرية وذهبية ناعمة مع طوق إضاءة حريري مزدوج',
      primary: '#FF7A45',
      secondary: '#F5B82E',
      accent: '#FEF3C7',
      ringCount: 3,
      wide: true,
      hasOrbit: true,
      hasDoubleOrbit: true,
      sparkCount: 2,
    };
  }
  if (vipLevel >= 10) {
    return {
      tier: 4,
      title: 'موجات ملكية أرجوانية (V10–V12)',
      description: 'تموجات بنفسجية ناعمة مع مسار ضوئي حريري حول الصورة',
      primary: '#C084FC',
      secondary: '#7C3AED',
      accent: '#F3E8FF',
      ringCount: 3,
      wide: true,
      hasOrbit: true,
      hasDoubleOrbit: false,
      sparkCount: 0,
    };
  }
  if (vipLevel >= 7) {
    return {
      tier: 3,
      title: 'موجات سماوية متطورة (V7–V9)',
      description: 'موجات سماوية شفافة مع هالة ضوئية متصلة تدور بنعومة',
      primary: '#4FC3FF',
      secondary: '#1769C2',
      accent: '#E0F2FE',
      ringCount: 2,
      wide: false,
      hasOrbit: true,
      hasDoubleOrbit: false,
      sparkCount: 0,
    };
  }
  if (vipLevel >= 4) {
    return {
      tier: 2,
      title: 'موجات زمردية ثنائية (V4–V6)',
      description: 'موجتان زمرديتان ناعمتان مع توهج هادئ حول الإطار',
      primary: '#5BE0A0',
      secondary: '#168A55',
      accent: '#D1FAE5',
      ringCount: 2,
      wide: false,
      hasOrbit: false,
      hasDoubleOrbit: false,
      sparkCount: 0,
    };
  }
  if (vipLevel >= 1) {
    return {
      tier: 1,
      title: 'موجات فضية ثنائية (V1–V3)',
      description: 'نبضة فضية راقية وخفيفة متفاعلة مع الصوت',
      primary: '#E2E4F0',
      secondary: '#7E8299',
      accent: '#FFFFFF',
      ringCount: 2,
      wide: false,
      hasOrbit: false,
      hasDoubleOrbit: false,
      sparkCount: 0,
    };
  }
  return {
    tier: 0,
    title: 'موجة صوتية أساسية (VIP 0)',
    description: 'هالة صوتية ناعمة ومتفاعلة مع نبض المايك',
    primary: '#2DD4BF',
    secondary: '#0D9488',
    accent: '#CCFBF1',
    ringCount: 2,
    wide: false,
    hasOrbit: false,
    hasDoubleOrbit: false,
    sparkCount: 0,
  };
}

export const VipVoiceWaves: React.FC<{
  vipLevel?: number;
  active: boolean;
  intensity?: number;
}> = React.memo(({ vipLevel = 0, active, intensity = 55 }) => {
  if (!active) return null;

  const meta = vipWaveMeta(vipLevel);
  const clampedIntensity = Math.min(100, Math.max(0, intensity));
  const baseDuration = meta.tier >= 5 ? 1650 : meta.tier >= 3 ? 1850 : 2050;
  const ampScale = 1 + clampedIntensity * 0.0009;
  const auraOpacity = 0.42 + (clampedIntensity / 100) * 0.34;
  const waveAnim = meta.wide ? 'vipWaveExpandWide' : 'vipWaveExpand';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 rounded-full transition-transform duration-300 ease-out"
      style={{ transform: `scale(${ampScale})` }}
    >
      {/* Velvety reactive ambient halo */}
      <span
        className="absolute -inset-[6px] rounded-full blur-[7px] will-change-transform"
        style={{
          opacity: auraOpacity,
          background: `radial-gradient(circle, ${meta.primary}44 35%, ${meta.secondary}22 68%, transparent 100%)`,
          animation: 'vipNeonBreath 2.1s cubic-bezier(0.4, 0, 0.2, 1) infinite',
        }}
      />

      {/* Hairline luminous inner rim */}
      <span
        className="absolute -inset-[1.5px] rounded-full will-change-transform"
        style={{
          border: `1.5px solid ${meta.accent}AA`,
          boxShadow: `0 0 10px ${meta.primary}66, inset 0 0 5px ${meta.primary}33`,
          animation: 'vipNeonRimPulse 1.8s cubic-bezier(0.4, 0, 0.2, 1) infinite',
        }}
      />

      {/* Smooth silk expanding acoustic ripples */}
      {Array.from({ length: meta.ringCount }).map((_, idx) => {
        const ringColor = idx % 2 === 1 ? meta.secondary : meta.primary;
        const delayMs = Math.round((baseDuration / meta.ringCount) * idx);
        return (
          <span
            key={idx}
            className="absolute inset-0 rounded-full will-change-transform"
            style={{
              border: `1px solid ${ringColor}B3`,
              boxShadow: `0 0 6px ${ringColor}40`,
              animation: `${waveAnim} ${baseDuration}ms cubic-bezier(0.16, 1, 0.3, 1) ${delayMs}ms infinite`,
            }}
          />
        );
      })}

      {/* Conic liquid-light sweep (Tier 3+) */}
      {meta.hasOrbit && (
        <span
          className="vip-silk-ring absolute -inset-[3px] rounded-full p-[1.5px] will-change-transform"
          style={{
            background: `conic-gradient(from 0deg, transparent 0deg, ${meta.primary}E6 55deg, ${meta.accent} 95deg, ${meta.secondary}88 145deg, transparent 215deg, transparent 360deg)`,
            filter: `drop-shadow(0 0 5px ${meta.primary}66)`,
            animation: `vipOrbitSpin ${meta.tier >= 5 ? 2.4 : 3.2}s linear infinite`,
          }}
        />
      )}

      {/* Counter-rotating subtle secondary prism sweep (Tier 5-6) */}
      {meta.hasDoubleOrbit && (
        <span
          className="vip-silk-ring absolute -inset-[6px] rounded-full p-[1.25px] will-change-transform"
          style={{
            background: `conic-gradient(from 180deg, transparent 0deg, ${meta.secondary}CC 50deg, #FFFFFFCC 85deg, ${meta.primary}80 130deg, transparent 195deg, transparent 360deg)`,
            opacity: 0.78,
            animation: 'vipOrbitCounterSpin 3.6s linear infinite',
          }}
        />
      )}
    </div>
  );
});

export interface AvatarFrameSpec {
  ringClass: string;
  shadowStyle?: string;
  outerHaloBg?: string;
  animated?: boolean;
}

export const AVATAR_FRAME_STYLES: Record<string, AvatarFrameSpec> = {
  frame_obsidian_gold: {
    ringClass:
      'p-[2.5px] bg-[conic-gradient(from_135deg,#92400E,#F5B82E,#FEF08A,#D97706,#FFF7C2,#92400E)]',
    shadowStyle: '0 0 16px rgba(245,184,46,0.48), inset 0 0 0 1px rgba(255,255,255,0.35)',
    outerHaloBg: 'conic-gradient(from 0deg, transparent 0deg, rgba(254,240,138,0.85) 60deg, transparent 150deg, transparent 360deg)',
    animated: true,
  },
  frame_desert_teal: {
    ringClass:
      'p-[2.5px] bg-[conic-gradient(from_135deg,#0F766E,#2DD4BF,#CCFBF1,#0D9488,#5EEAD4,#0F766E)]',
    shadowStyle: '0 0 16px rgba(45,212,191,0.46), inset 0 0 0 1px rgba(204,251,241,0.35)',
    outerHaloBg: 'conic-gradient(from 0deg, transparent 0deg, rgba(153,246,228,0.85) 65deg, transparent 155deg, transparent 360deg)',
    animated: true,
  },
  frame_royal_violet: {
    ringClass:
      'p-[2.5px] bg-[conic-gradient(from_135deg,#6D28D9,#C084FC,#FDE68A,#9333EA,#F5D0FE,#6D28D9)]',
    shadowStyle: '0 0 18px rgba(168,85,247,0.52), inset 0 0 0 1px rgba(253,230,138,0.35)',
    outerHaloBg: 'conic-gradient(from 0deg, transparent 0deg, rgba(233,213,255,0.85) 55deg, rgba(253,230,138,0.65) 95deg, transparent 170deg, transparent 360deg)',
    animated: true,
  },
  frame_celestial_nova: {
    ringClass:
      'p-[3px] bg-[conic-gradient(from_180deg,#38BDF8,#F5B82E,#FB7185,#A78BFA,#2DD4BF,#38BDF8)]',
    shadowStyle: '0 0 20px rgba(56,189,248,0.56), 0 0 10px rgba(251,113,133,0.32)',
    outerHaloBg: 'conic-gradient(from 0deg, transparent 0deg, rgba(186,230,253,0.9) 55deg, rgba(254,240,138,0.75) 105deg, transparent 180deg, transparent 360deg)',
    animated: true,
  },
  frame_imperial_crimson: {
    ringClass:
      'p-[3px] bg-[conic-gradient(from_140deg,#7F1D1D,#E11D48,#FDE68A,#FB7185,#B45309,#7F1D1D)]',
    shadowStyle: '0 0 18px rgba(225,29,72,0.52), 0 0 10px rgba(245,184,46,0.32)',
    outerHaloBg: 'conic-gradient(from 0deg, transparent 0deg, rgba(253,230,138,0.9) 60deg, rgba(251,113,133,0.6) 110deg, transparent 185deg, transparent 360deg)',
    animated: true,
  },
  frame_obsidian_sovereign: {
    ringClass:
      'p-[3px] bg-[conic-gradient(from_140deg,#09090D,#FFFFFF,#52525B,#F4F4F5,#18181B,#09090D)]',
    shadowStyle: '0 0 18px rgba(255,255,255,0.45), 0 2px 10px rgba(0,0,0,0.85)',
    outerHaloBg: 'conic-gradient(from 0deg, transparent 0deg, rgba(255,255,255,0.95) 50deg, transparent 140deg, transparent 360deg)',
    animated: true,
  },
};

export function resolveVipAvatarFrame(vipLevel: number): AvatarFrameSpec | null {
  if (vipLevel >= 24) {
    return {
      ringClass:
        'p-[3px] bg-[conic-gradient(from_100deg,#070502,#FFFBEB,#FFE484,#D97706,#F5B82E,#120D05,#FFE484,#FFFBEB,#070502)]',
      shadowStyle:
        '0 0 22px rgba(255,228,132,0.58), 0 0 42px rgba(217,119,6,0.42), 0 4px 18px rgba(0,0,0,0.98)',
      outerHaloBg:
        'conic-gradient(from 0deg, transparent 0deg, rgba(255,251,235,0.95) 40deg, rgba(245,184,46,0.78) 76deg, transparent 138deg, transparent 180deg, rgba(255,228,132,0.88) 220deg, rgba(217,119,6,0.58) 254deg, transparent 312deg, transparent 360deg)',
      animated: true,
    };
  }
  if (vipLevel >= 23) {
    return {
      ringClass:
        'p-[3px] bg-[conic-gradient(from_120deg,#050507,#FFFFFF,#71717A,#E4E4E7,#0B0B0F,#A1A1AA,#27272A,#F4F4F5,#050507)]',
      shadowStyle:
        '0 0 20px rgba(244,244,245,0.5), 0 0 36px rgba(113,113,122,0.42), 0 4px 18px rgba(0,0,0,0.98)',
      outerHaloBg:
        'conic-gradient(from 0deg, transparent 0deg, rgba(255,255,255,0.92) 38deg, rgba(161,161,170,0.68) 70deg, transparent 134deg, transparent 180deg, rgba(244,244,245,0.76) 218deg, transparent 282deg, transparent 360deg)',
      animated: true,
    };
  }
  if (vipLevel >= 22) {
    return {
      ringClass:
        'p-[2.5px] bg-[conic-gradient(from_90deg,#090D16,#FFFFFF,#60A5FA,#334155,#E2E8F0,#60A5FA,#090D16)]',
      shadowStyle:
        '0 0 18px rgba(96,165,250,0.52), 0 0 30px rgba(248,250,252,0.28), 0 3px 12px rgba(0,0,0,0.9)',
      outerHaloBg:
        'conic-gradient(from 0deg, transparent 0deg, rgba(255,255,255,0.88) 36deg, rgba(96,165,250,0.72) 72deg, transparent 138deg, transparent 210deg, rgba(96,165,250,0.55) 260deg, transparent 320deg)',
      animated: true,
    };
  }
  if (vipLevel >= 21) {
    return {
      ringClass:
        'p-[2.5px] bg-[conic-gradient(from_110deg,#170414,#FFF1F8,#FF4EC6,#D946EF,#F9A8D4,#FF4EC6,#170414)]',
      shadowStyle:
        '0 0 18px rgba(255,78,198,0.56), 0 0 30px rgba(217,70,239,0.34), 0 3px 12px rgba(0,0,0,0.9)',
      outerHaloBg:
        'conic-gradient(from 0deg, transparent 0deg, rgba(255,241,248,0.9) 36deg, rgba(255,78,198,0.76) 72deg, transparent 140deg, transparent 210deg, rgba(217,70,239,0.62) 260deg, transparent 322deg)',
      animated: true,
    };
  }
  if (vipLevel >= 20) {
    return {
      ringClass:
        'p-[2.5px] bg-[conic-gradient(from_100deg,#18040A,#FFF3B0,#FF2A6D,#881337,#FFD93D,#FF2A6D,#18040A)]',
      shadowStyle:
        '0 0 18px rgba(255,42,109,0.56), 0 0 30px rgba(255,217,61,0.3), 0 3px 12px rgba(0,0,0,0.9)',
      outerHaloBg:
        'conic-gradient(from 0deg, transparent 0deg, rgba(255,217,61,0.88) 34deg, rgba(255,42,109,0.78) 70deg, transparent 138deg, transparent 210deg, rgba(255,42,109,0.6) 258deg, transparent 322deg)',
      animated: true,
    };
  }
  if (vipLevel >= 19) {
    return {
      ringClass:
        'p-[2.5px] bg-[conic-gradient(from_120deg,#030E21,#F0FDFF,#22E6FF,#2563EB,#A5F3FC,#22E6FF,#030E21)]',
      shadowStyle:
        '0 0 18px rgba(34,230,255,0.58), 0 0 30px rgba(37,99,235,0.38), 0 3px 12px rgba(0,0,0,0.9)',
      outerHaloBg:
        'conic-gradient(from 0deg, transparent 0deg, rgba(240,253,255,0.92) 34deg, rgba(34,230,255,0.78) 72deg, transparent 138deg, transparent 210deg, rgba(37,99,235,0.62) 260deg, transparent 322deg)',
      animated: true,
    };
  }
  if (vipLevel >= 18) {
    return {
      ringClass:
        'p-[2.5px] bg-[conic-gradient(from_105deg,#0D071A,#FAF5FF,#C084FC,#7E22CE,#FFE566,#C084FC,#0D071A)]',
      shadowStyle:
        '0 0 17px rgba(192,132,252,0.52), 0 0 28px rgba(255,229,102,0.28), 0 3px 12px rgba(0,0,0,0.88)',
      outerHaloBg:
        'conic-gradient(from 0deg, transparent 0deg, rgba(255,229,102,0.84) 34deg, rgba(192,132,252,0.74) 70deg, transparent 138deg, transparent 210deg, rgba(192,132,252,0.52) 256deg, transparent 318deg)',
      animated: true,
    };
  }
  if (vipLevel >= 16) {
    return {
      ringClass: 'p-[2px] bg-gradient-to-tr from-[#881337] via-[#F5DE9A] to-[#FB7185]',
      shadowStyle: '0 0 13px rgba(244,63,94,0.38)',
    };
  }
  if (vipLevel >= 13) {
    return {
      ringClass: 'p-[2px] bg-gradient-to-tr from-[#B45309] via-[#FEF08A] to-[#F5B82E]',
      shadowStyle: '0 0 12px rgba(245,184,46,0.36)',
    };
  }
  if (vipLevel >= 10) {
    return {
      ringClass: 'p-[2px] bg-gradient-to-tr from-[#6D28D9] via-[#E9D5FF] to-[#A78BFA]',
      shadowStyle: '0 0 11px rgba(167,139,250,0.35)',
    };
  }
  if (vipLevel >= 7) {
    return {
      ringClass: 'p-[2px] bg-gradient-to-tr from-[#0369A1] via-[#BAE6FD] to-[#38BDF8]',
      shadowStyle: '0 0 10px rgba(56,189,248,0.3)',
    };
  }
  if (vipLevel >= 4) {
    return {
      ringClass: 'p-[1.5px] bg-gradient-to-tr from-[#0F766E] via-[#99F6E4] to-[#2DD4BF]',
      shadowStyle: '0 0 9px rgba(45,212,191,0.28)',
    };
  }
  return null;
}

export const GoldAvatar: React.FC<{
  url?: string;
  name?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  frameId?: string;
  vipLevel?: number;
  isSpeaking?: boolean;
  speakingIntensity?: number;
  isMuted?: boolean;
  onImageError?: () => void;
  onImageLoad?: () => void;
}> = React.memo(({
  url,
  name = '؟',
  size = 'md',
  frameId = '',
  vipLevel = 0,
  isSpeaking = false,
  speakingIntensity = 55,
  onImageError,
  onImageLoad,
}) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [url]);

  const dims =
    size === 'xs'
      ? 'w-8 h-8 text-xs'
      : size === 'sm'
        ? 'w-11 h-11 text-sm'
        : size === 'lg'
          ? 'w-16 h-16 text-xl'
          : size === 'xl'
            ? 'w-24 h-24 text-3xl'
            : 'w-14 h-14 text-base';

  const initial = name.trim().charAt(0) || '؟';
  const cleanUrl = url?.trim() || '';
  const frameSpec =
    (frameId ? AVATAR_FRAME_STYLES[frameId] || null : null) ||
    resolveVipAvatarFrame(vipLevel);
  const showAnimatedHalo = Boolean(frameSpec?.animated && frameSpec.outerHaloBg && size !== 'xs');

  return (
    <div className={`relative rounded-full shrink-0 ${dims}`}>
      <VipVoiceWaves
        vipLevel={vipLevel}
        active={isSpeaking}
        intensity={speakingIntensity}
      />
      {showAnimatedHalo && !isSpeaking && (
        <span
          aria-hidden="true"
          className="vip-silk-ring lux-frame-spin pointer-events-none absolute -inset-[2px] rounded-full p-[1.5px] opacity-80"
          style={{ background: frameSpec?.outerHaloBg }}
        />
      )}
      <div
        style={frameSpec?.shadowStyle ? { boxShadow: frameSpec.shadowStyle } : undefined}
        className={`relative z-10 w-full h-full rounded-full transition-transform duration-300 ease-out ${
          frameSpec ? frameSpec.ringClass : 'p-[1px] bg-black/[0.08] dark:bg-white/[0.1]'
        } ${isSpeaking ? 'scale-[1.03]' : ''}`}
      >
        <div
          className={`w-full h-full rounded-full overflow-hidden bg-[#181824] flex items-center justify-center ${
            frameSpec ? 'ring-1 ring-[#08080D]' : ''
          }`}
        >
          {cleanUrl && !imgError ? (
            <img
              src={cleanUrl}
              alt={name}
              decoding="async"
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
              onLoad={() => {
                setImgError(false);
                onImageLoad?.();
              }}
              onError={() => {
                setImgError(true);
                onImageError?.();
              }}
            />
          ) : (
            <span className="font-extrabold text-[#F5B82E] select-none">{initial}</span>
          )}
        </div>
      </div>
    </div>
  );
});

export const VipUsername: React.FC<{
  name: string;
  vipLevel?: number;
  suffix?: string;
  truncate?: boolean;
  className?: string;
}> = React.memo(({ name, vipLevel = 0, suffix = '', truncate = true, className = '' }) => {
  const display = suffix ? `${name}${suffix}` : name;
  const spec = vipNameVisualFor(vipLevel);

  // Strip any accidental overflow-hidden utility from outer wrapper so drop-shadow glow is never clipped
  const wrapperClass = className
    .split(/\s+/)
    .filter((tok) => tok && tok !== 'truncate')
    .join(' ');

  if (spec.tier === 'none') {
    return (
      <span className={`inline-flex items-center max-w-full min-w-0 align-middle ${wrapperClass}`}>
        <span
          className={`text-[#171820] dark:text-[#F7F3E8] ${truncate ? 'inline-block max-w-full truncate' : 'inline-block'}`}
        >
          {display}
        </span>
      </span>
    );
  }

  let backgroundImage = spec.baseGradient;
  let backgroundSize = '100% 100%';
  let glyphAnimClass = '';
  let wrapperAnimClass = '';

  if (spec.tier === 'shimmer') {
    const shimmerBeam = `linear-gradient(108deg, transparent 0%, transparent 31%, rgba(255,255,255,0.08) 38%, rgba(255,255,255,0.28) 44%, ${spec.highlightColor} 50%, rgba(255,255,255,0.28) 56%, rgba(255,255,255,0.08) 62%, transparent 69%, transparent 100%)`;
    backgroundImage = `${shimmerBeam}, ${spec.baseGradient}`;
    backgroundSize = '270% 100%, 100% 100%';
    glyphAnimClass = 'vip-name-shimmer';
  } else if (spec.tier === 'glow_shimmer') {
    if (vipLevel === 16) {
      const goldEdge =
        'linear-gradient(106deg, transparent 0%, transparent 34%, rgba(229,185,116,0.28) 42%, rgba(255,244,214,0.96) 50%, rgba(229,185,116,0.68) 54%, rgba(214,52,95,0.24) 60%, transparent 66%, transparent 100%)';
      const velvetWave =
        'linear-gradient(112deg, transparent 0%, transparent 24%, rgba(163,22,59,0.22) 34%, rgba(255,214,224,0.48) 46%, rgba(255,248,230,0.78) 52%, rgba(184,29,70,0.3) 60%, transparent 72%, transparent 100%)';
      backgroundImage = `${goldEdge}, ${velvetWave}, ${spec.baseGradient}`;
      backgroundSize = '250% 100%, 300% 100%, 100% 100%';
      glyphAnimClass = 'vip-name-shimmer-strong';
      wrapperAnimClass = 'vip-name-burgundy-aura';
    } else {
      const strongBeam = `linear-gradient(108deg, transparent 0%, transparent 26%, rgba(255,255,255,0.12) 33%, rgba(255,255,255,0.3) 39%, transparent 43%, rgba(255,255,255,0.36) 46%, ${spec.highlightColor} 51%, rgba(255,255,255,0.36) 56%, transparent 61%, rgba(255,255,255,0.18) 66%, transparent 72%, transparent 100%)`;
      backgroundImage = `${strongBeam}, ${spec.baseGradient}`;
      backgroundSize = '290% 100%, 100% 100%';
      glyphAnimClass = 'vip-name-shimmer-strong';
    }
  } else if (spec.tier === 'sovereign') {
    const sovereignEdge =
      'linear-gradient(106deg, transparent 0%, transparent 36%, rgba(255,251,235,0.56) 44%, rgba(255,255,255,1) 50%, rgba(255,228,132,0.92) 54%, rgba(217,119,6,0.34) 59%, transparent 64%, transparent 100%)';
    const champagneWave =
      'linear-gradient(114deg, transparent 0%, transparent 22%, rgba(245,184,46,0.28) 34%, rgba(255,251,235,0.68) 44%, rgba(255,228,132,0.96) 50%, rgba(217,119,6,0.5) 58%, rgba(255,251,235,0.22) 66%, transparent 74%, transparent 100%)';
    backgroundImage = `${sovereignEdge}, ${champagneWave}, ${spec.baseGradient}`;
    backgroundSize = '235% 100%, 285% 100%, 100% 100%';
    glyphAnimClass = 'vip-name-sovereign';
    wrapperAnimClass = 'vip-name-sovereign-aura';
  } else if (spec.tier === 'obsidian') {
    const obsidianEdge =
      'linear-gradient(106deg, transparent 0%, transparent 37%, rgba(255,255,255,0.5) 45%, rgba(255,255,255,1) 50%, rgba(244,244,245,0.86) 53.5%, rgba(161,161,170,0.28) 58%, transparent 63%, transparent 100%)';
    const silverVoidWave =
      'linear-gradient(114deg, transparent 0%, transparent 23%, rgba(255,255,255,0.18) 34%, rgba(244,244,245,0.62) 44%, rgba(255,255,255,0.96) 50%, rgba(39,39,42,0.44) 57%, rgba(255,255,255,0.2) 66%, transparent 74%, transparent 100%)';
    backgroundImage = `${obsidianEdge}, ${silverVoidWave}, ${spec.baseGradient}`;
    backgroundSize = '240% 100%, 290% 100%, 100% 100%';
    glyphAnimClass = 'vip-name-obsidian';
    wrapperAnimClass = 'vip-name-obsidian-aura';
  } else if (spec.tier === 'legendary') {
    const isV22 = vipLevel === 22;
    const isV21 = vipLevel === 21;
    const isV20 = vipLevel === 20;
    const isV19 = vipLevel === 19;
    const edgeCrystal = isV22
      ? 'linear-gradient(106deg, transparent 0%, transparent 36%, rgba(96,165,250,0.38) 44%, rgba(255,255,255,1) 50%, rgba(96,165,250,0.78) 53.5%, rgba(248,250,252,0.22) 58%, transparent 63%, transparent 100%)'
      : isV21
        ? 'linear-gradient(106deg, transparent 0%, transparent 36%, rgba(255,78,198,0.42) 44%, rgba(255,241,248,1) 50%, rgba(217,70,239,0.78) 53.5%, rgba(255,78,198,0.24) 58%, transparent 63%, transparent 100%)'
        : isV20
          ? 'linear-gradient(106deg, transparent 0%, transparent 36%, rgba(255,217,61,0.38) 44%, rgba(255,248,214,1) 50%, rgba(255,42,109,0.76) 53.5%, rgba(255,217,61,0.22) 58%, transparent 63%, transparent 100%)'
          : isV19
            ? 'linear-gradient(106deg, transparent 0%, transparent 36%, rgba(34,230,255,0.42) 44%, rgba(240,253,255,1) 50%, rgba(37,99,235,0.76) 53.5%, rgba(34,230,255,0.24) 58%, transparent 63%, transparent 100%)'
            : 'linear-gradient(106deg, transparent 0%, transparent 36%, rgba(192,132,252,0.38) 44%, rgba(255,248,214,0.98) 50%, rgba(255,229,102,0.76) 53.5%, rgba(192,132,252,0.24) 58%, transparent 63%, transparent 100%)';
    const tierWave = isV22
      ? 'linear-gradient(114deg, transparent 0%, transparent 25%, rgba(96,165,250,0.28) 35%, rgba(248,250,252,0.68) 43%, rgba(255,255,255,0.92) 50%, rgba(96,165,250,0.48) 58%, rgba(30,41,59,0.16) 65%, transparent 72%, transparent 100%)'
      : isV21
        ? 'linear-gradient(114deg, transparent 0%, transparent 25%, rgba(255,78,198,0.3) 35%, rgba(255,194,236,0.66) 43%, rgba(255,241,248,0.94) 50%, rgba(217,70,239,0.48) 58%, rgba(217,70,239,0.16) 65%, transparent 72%, transparent 100%)'
        : isV20
          ? 'linear-gradient(114deg, transparent 0%, transparent 25%, rgba(255,217,61,0.28) 35%, rgba(255,235,133,0.64) 43%, rgba(255,248,214,0.9) 50%, rgba(255,42,109,0.48) 58%, rgba(136,19,55,0.18) 65%, transparent 72%, transparent 100%)'
          : isV19
            ? 'linear-gradient(114deg, transparent 0%, transparent 25%, rgba(34,230,255,0.3) 35%, rgba(165,243,252,0.66) 43%, rgba(240,253,255,0.94) 50%, rgba(37,99,235,0.48) 58%, rgba(37,99,235,0.16) 65%, transparent 72%, transparent 100%)'
            : 'linear-gradient(114deg, transparent 0%, transparent 25%, rgba(192,132,252,0.28) 35%, rgba(255,229,102,0.62) 43%, rgba(250,245,255,0.9) 50%, rgba(147,51,234,0.46) 58%, rgba(147,51,234,0.14) 65%, transparent 72%, transparent 100%)';
    backgroundImage = `${edgeCrystal}, ${tierWave}, ${spec.baseGradient}`;
    backgroundSize = '255% 100%, 310% 100%, 100% 100%';
    glyphAnimClass = 'vip-name-legend';
    wrapperAnimClass = isV22
      ? 'vip-name-platinum-aura'
      : isV21
        ? 'vip-name-rose-aura'
        : isV20
          ? 'vip-name-imperial-aura'
          : isV19
            ? 'vip-name-diamond-aura'
            : 'vip-name-legend-aura';
  }

  const hasAnimatedAura =
    spec.tier === 'legendary' || spec.tier === 'obsidian' || spec.tier === 'sovereign';

  return (
    <span
      style={hasAnimatedAura ? undefined : { filter: spec.glowFilter }}
      className={`inline-flex items-center max-w-full min-w-0 align-middle ${wrapperAnimClass} ${wrapperClass}`}
    >
      <span
        style={{
          backgroundImage,
          backgroundSize,
          backgroundPosition: hasAnimatedAura
            ? '0% 0%, 0% 0%, 0% 0%'
            : spec.tier === 'shimmer' || spec.tier === 'glow_shimmer'
              ? '0% 0%, 0% 0%'
              : '0% 0%',
        }}
        className={`vip-name-glyph py-[1px] ${glyphAnimClass} ${
          truncate ? 'max-w-full truncate' : ''
        }`}
      >
        {display}
      </span>
    </span>
  );
});

export const VipBadge: React.FC<{ level: number; size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'; staticMode?: boolean }> = React.memo(({
  level,
  size = 'sm',
  staticMode = false,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [level]);

  if (level <= 0) return null;

  const clamped = Math.min(24, Math.max(1, Math.floor(level)));
  const usePngAsset = clamped >= 4 && clamped <= 17 && !imgFailed;
  const [c1, c2] = vipColors(clamped);

  const heightClass =
    size === 'xl'
      ? 'h-20 sm:h-24'
      : size === 'lg'
        ? 'h-14'
        : size === 'md'
          ? 'h-9'
          : size === 'xs'
            ? 'h-[20px]'
            : 'h-[26px]';

  if (clamped === 24) {
    return (
      <span
        dir="ltr"
        className={`relative inline-flex items-center justify-center shrink-0 select-none ${heightClass}`}
        title="VIP 24 — العرش الأسمى المشع"
      >
        {!staticMode && (
          <>
            <span
              aria-hidden="true"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(255,228,132,0.62) 0%, rgba(217,119,6,0.38) 38%, rgba(26,18,5,0.72) 64%, rgba(0,0,0,0.92) 80%, transparent 94%)',
              }}
              className="pointer-events-none absolute -inset-3 rounded-full vip-badge-aura-sovereign"
            />
            <span
              aria-hidden="true"
              style={{
                border: '1px solid rgba(255,228,132,0.64)',
                boxShadow:
                  '0 0 22px rgba(255,228,132,0.4), inset 0 0 14px rgba(0,0,0,0.95)',
              }}
              className="pointer-events-none absolute -inset-[4px] rounded-full opacity-95 vip-badge-sovereign-rim"
            />
          </>
        )}
        <svg
          viewBox="0 0 460 150"
          aria-label="VIP 24"
          style={
            staticMode
              ? undefined
              : {
                  filter:
                    'drop-shadow(0 0 14px rgba(255,228,132,0.72)) drop-shadow(0 0 24px rgba(217,119,6,0.38)) drop-shadow(0 4px 14px rgba(0,0,0,0.98))',
                }
          }
          className={`relative z-10 ${heightClass} w-auto overflow-visible`}
        >
          <defs>
            <linearGradient id="vip-bezel-v24" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFF6DA" />
              <stop offset="18%" stopColor="#F3D27A" />
              <stop offset="40%" stopColor="#D4A24C" />
              <stop offset="56%" stopColor="#5C4115" />
              <stop offset="76%" stopColor="#F3D27A" />
              <stop offset="90%" stopColor="#9E7428" />
              <stop offset="100%" stopColor="#FFF6DA" />
            </linearGradient>
            <linearGradient id="vip-plate-v24" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#050402" />
              <stop offset="28%" stopColor="#1A1409" />
              <stop offset="50%" stopColor="#070604" />
              <stop offset="74%" stopColor="#231A0C" />
              <stop offset="100%" stopColor="#030201" />
            </linearGradient>
            <linearGradient id="vip-wing-v24" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F3D27A" />
              <stop offset="34%" stopColor="#9E7428" />
              <stop offset="68%" stopColor="#3B2A0F" />
              <stop offset="100%" stopColor="#0B0905" />
            </linearGradient>
            <linearGradient id="vip-gold-glint-v24" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFF6DA" />
              <stop offset="46%" stopColor="#F3D27A" />
              <stop offset="100%" stopColor="#9E7428" />
            </linearGradient>
            <linearGradient id="vip-facet-v24" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="rgba(243,210,122,0)" />
              <stop offset="50%" stopColor="rgba(243,210,122,0.16)" />
              <stop offset="100%" stopColor="rgba(243,210,122,0)" />
            </linearGradient>
            <linearGradient id="vip-gloss-v24" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="rgba(255,246,218,0.24)" />
              <stop offset="40%" stopColor="rgba(243,210,122,0.05)" />
              <stop offset="54%" stopColor="rgba(0,0,0,0.48)" />
              <stop offset="100%" stopColor="rgba(158,116,40,0.2)" />
            </linearGradient>
            <linearGradient id="vip-crown-v24" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFF6DA" />
              <stop offset="28%" stopColor="#F3D27A" />
              <stop offset="56%" stopColor="#D4A24C" />
              <stop offset="82%" stopColor="#9E7428" />
              <stop offset="100%" stopColor="#3B2A0F" />
            </linearGradient>
            <linearGradient id="vip-text-v24" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFF6DA" />
              <stop offset="46%" stopColor="#F3D27A" />
              <stop offset="100%" stopColor="#C8963E" />
            </linearGradient>
            <clipPath id="vip-clip-v24">
              <polygon points="74,47 386,47 412,77 386,125 74,125 48,77" />
            </clipPath>
          </defs>

          {/* Glowing Celestial Astral Ring Behind Sovereign Plate */}
          <ellipse
            cx="230"
            cy="86"
            rx="168"
            ry="58"
            fill="none"
            stroke="url(#vip-bezel-v24)"
            strokeWidth="1.6"
            opacity="0.48"
            strokeDasharray="10 6"
          />

          {/* Grand Double-Tier Luminous Gold & Obsidian Wings */}
          <g stroke="#000000" strokeWidth="2.2" strokeLinejoin="round">
            <path d="M68,61 L4,32 L30,66 L8,76 L34,83 L14,107 L64,95 Z" fill="url(#vip-wing-v24)" />
            <path d="M65,67 L26,50 L42,74 L28,90 L61,85 Z" fill="#0B0905" stroke="url(#vip-bezel-v24)" strokeWidth="1.6" />
            <path d="M392,61 L456,32 L430,66 L452,76 L426,83 L446,107 L396,95 Z" fill="url(#vip-wing-v24)" />
            <path d="M395,67 L434,50 L418,74 L432,90 L399,85 Z" fill="#0B0905" stroke="url(#vip-bezel-v24)" strokeWidth="1.6" />
          </g>

          {/* Outer Pitch-Black Crest Silhouette with Gold Rim */}
          <polygon
            points="62,42 398,42 426,77 398,132 62,132 34,77"
            fill="#000000"
            stroke="rgba(243,210,122,0.6)"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Sculpted Antique Champagne Gold Bevel */}
          <polygon
            points="67,45 393,45 419,77 393,127 67,127 41,77"
            fill="url(#vip-bezel-v24)"
            stroke="#000000"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Recessed Deep Obsidian Trench */}
          <polygon
            points="74,50 386,50 409,77 386,121 74,121 51,77"
            fill="#060503"
            stroke="url(#vip-bezel-v24)"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Inner Faceted Sovereign Plate */}
          <polygon
            points="80,54 380,54 401,77 380,117 80,117 59,77"
            fill="url(#vip-plate-v24)"
            stroke="#F3D27A"
            strokeWidth="1.35"
            strokeLinejoin="round"
          />

          {/* Subtle Champagne-Gold Facets & Horology Hairline */}
          <g clipPath="url(#vip-clip-v24)" opacity="0.95">
            <polygon points="116,54 188,54 146,117 74,117" fill="url(#vip-facet-v24)" />
            <polygon points="272,54 344,54 386,117 314,117" fill="url(#vip-facet-v24)" />
            <polygon points="208,54 252,54 230,117 186,117" fill="rgba(243,210,122,0.08)" />
            <line x1="60" y1="77" x2="400" y2="77" stroke="rgba(243,210,122,0.16)" strokeWidth="1" />
          </g>

          {/* Satin Gloss Coat */}
          <polygon
            points="80,54 380,54 401,77 380,117 80,117 59,77"
            fill="url(#vip-gloss-v24)"
            clipPath="url(#vip-clip-v24)"
          />

          {/* Sovereign Twin Chevrons & Diamond Studs */}
          <polyline
            points="100,64 81,85.5 100,107"
            fill="none"
            stroke="url(#vip-gold-glint-v24)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polyline
            points="360,64 379,85.5 360,107"
            fill="none"
            stroke="url(#vip-gold-glint-v24)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polygon points="116,85.5 123,78 130,85.5 123,93" fill="url(#vip-gold-glint-v24)" stroke="#000000" strokeWidth="1.2" />
          <polygon points="344,85.5 337,78 330,85.5 337,93" fill="url(#vip-gold-glint-v24)" stroke="#000000" strokeWidth="1.2" />

          {/* Corner Ivory Star Sparklers */}
          <g fill="#FFF6DA" className={!staticMode ? 'vip-crown-glint-24' : undefined}>
            <path d="M84,59 L86.5,64.5 L92,67 L86.5,69.5 L84,75 L81.5,69.5 L76,67 L81.5,64.5 Z" />
            <path d="M376,59 L378.5,64.5 L384,67 L378.5,69.5 L376,75 L373.5,69.5 L368,67 L373.5,64.5 Z" />
            <circle cx="84" cy="110" r="2.5" fill="#F3D27A" />
            <circle cx="376" cy="110" r="2.5" fill="#F3D27A" />
          </g>

          {/* Grand 11-Point Sovereign Champagne Gold Crown */}
          <g>
            <polygon
              points="152,48 130,22 158,31 168,14 184,28 196,10 212,25 230,3 248,25 264,10 276,28 292,14 302,31 330,22 308,48"
              fill="url(#vip-crown-v24)"
              stroke="#000000"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <polygon
              points="166,44 150,27 170,35 182,21 198,32 230,11 262,32 278,21 290,35 310,27 294,44"
              fill="#0B0905"
              opacity="0.92"
            />
            <rect
              x="156"
              y="43"
              width="148"
              height="7.5"
              rx="3.75"
              fill="url(#vip-bezel-v24)"
              stroke="#000000"
              strokeWidth="1.8"
            />
            {/* Crown Tip Ivory & Champagne Pearls */}
            <circle cx="130" cy="21" r="3.4" fill="#F3D27A" stroke="#000000" strokeWidth="1.4" />
            <circle cx="168" cy="13" r="3.6" fill="#FFF6DA" stroke="#000000" strokeWidth="1.4" />
            <circle cx="196" cy="9" r="3.8" fill="#F3D27A" stroke="#000000" strokeWidth="1.4" />
            <circle cx="230" cy="3" r="4.5" fill="#FFF6DA" stroke="#000000" strokeWidth="1.5" />
            <circle cx="264" cy="9" r="3.8" fill="#F3D27A" stroke="#000000" strokeWidth="1.4" />
            <circle cx="292" cy="13" r="3.6" fill="#FFF6DA" stroke="#000000" strokeWidth="1.4" />
            <circle cx="330" cy="21" r="3.4" fill="#F3D27A" stroke="#000000" strokeWidth="1.4" />
            {/* Sovereign Faceted Diamond Centerpiece */}
            <polygon
              points="230,16 240,28.5 230,41 220,28.5"
              fill="url(#vip-gold-glint-v24)"
              stroke="#000000"
              strokeWidth="1.5"
            />
            <polygon points="230,19 236,28.5 230,28.5" fill="#FFF6DA" opacity="0.92" />
          </g>

          {/* Bottom Sovereign Gold Diamond Clasp */}
          <polygon
            points="230,118 240,127 230,136 220,127"
            fill="url(#vip-gold-glint-v24)"
            stroke="#000000"
            strokeWidth="1.6"
          />

          {/* Razor-sharp Sovereign Italic Typography */}
          <text
            x="230"
            y="101"
            textAnchor="middle"
            fontFamily="system-ui, -apple-system, 'Segoe UI', sans-serif"
            fontSize="45"
            fontWeight="900"
            fontStyle="italic"
            letterSpacing="2"
            fill="url(#vip-text-v24)"
            stroke="#000000"
            strokeWidth="8.5"
            paintOrder="stroke fill"
          >
            VIP 24
          </text>
        </svg>

        {!staticMode && (
          <span
            aria-hidden="true"
            style={{
              clipPath: 'polygon(14% 28%, 86% 28%, 92% 52%, 86% 86%, 14% 86%, 8% 52%)',
            }}
            className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
          >
            <span
              style={{
                background:
                  'linear-gradient(106deg, transparent 0%, rgba(243,210,122,0.22) 24%, rgba(255,246,218,0.88) 50%, rgba(158,116,40,0.28) 76%, transparent 100%)',
              }}
              className="vip-badge-sheen vip-badge-sheen-sovereign"
            />
          </span>
        )}
      </span>
    );
  }

  if (clamped === 23) {
    return (
      <span
        dir="ltr"
        className={`relative inline-flex items-center justify-center shrink-0 select-none ${heightClass}`}
        title="VIP 23 — الكسوف الأسود المضيء"
      >
        {/* Multi-layer Pitch-Black Obsidian & Razor Ice-White Neon Rim Aura */}
        {!staticMode && (
          <>
            <span
              aria-hidden="true"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(244,244,245,0.52) 0%, rgba(161,161,170,0.3) 36%, rgba(24,24,27,0.72) 62%, rgba(0,0,0,0.94) 78%, transparent 92%)',
              }}
              className="pointer-events-none absolute -inset-2.5 rounded-full vip-badge-aura-obsidian"
            />
            <span
              aria-hidden="true"
              style={{
                border: '1px solid rgba(244,244,245,0.56)',
                boxShadow:
                  '0 0 18px rgba(244,244,245,0.34), inset 0 0 12px rgba(0,0,0,0.96)',
              }}
              className="pointer-events-none absolute -inset-[3.5px] rounded-full opacity-90 vip-badge-obsidian-rim"
            />
          </>
        )}
        <svg
          viewBox="0 0 436 140"
          aria-label="VIP 23"
          style={
            staticMode
              ? undefined
              : {
                  filter:
                    'drop-shadow(0 0 12px rgba(244,244,245,0.6)) drop-shadow(0 4px 12px rgba(0,0,0,0.98))',
                }
          }
          className={`relative z-10 ${heightClass} w-auto overflow-visible`}
        >
          <defs>
            <linearGradient id="vip-bezel-v23" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#D4D4D8" />
              <stop offset="22%" stopColor="#A1A1AA" />
              <stop offset="44%" stopColor="#52525B" />
              <stop offset="56%" stopColor="#18181B" />
              <stop offset="76%" stopColor="#A1A1AA" />
              <stop offset="90%" stopColor="#52525B" />
              <stop offset="100%" stopColor="#D4D4D8" />
            </linearGradient>
            <linearGradient id="vip-plate-v23" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#030304" />
              <stop offset="26%" stopColor="#141417" />
              <stop offset="50%" stopColor="#060607" />
              <stop offset="74%" stopColor="#1C1C21" />
              <stop offset="100%" stopColor="#020203" />
            </linearGradient>
            <linearGradient id="vip-wing-v23" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#A1A1AA" />
              <stop offset="38%" stopColor="#52525B" />
              <stop offset="72%" stopColor="#27272A" />
              <stop offset="100%" stopColor="#09090B" />
            </linearGradient>
            <linearGradient id="vip-gold-glint-v23" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#E4E4E7" />
              <stop offset="45%" stopColor="#A1A1AA" />
              <stop offset="100%" stopColor="#3F3F46" />
            </linearGradient>
            <linearGradient id="vip-facet-v23" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="rgba(161,161,170,0)" />
              <stop offset="50%" stopColor="rgba(161,161,170,0.14)" />
              <stop offset="100%" stopColor="rgba(161,161,170,0)" />
            </linearGradient>
            <linearGradient id="vip-gloss-v23" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="rgba(228,228,231,0.2)" />
              <stop offset="40%" stopColor="rgba(161,161,170,0.04)" />
              <stop offset="54%" stopColor="rgba(0,0,0,0.5)" />
              <stop offset="100%" stopColor="rgba(82,82,91,0.16)" />
            </linearGradient>
            <linearGradient id="vip-crown-v23" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#E4E4E7" />
              <stop offset="28%" stopColor="#A1A1AA" />
              <stop offset="56%" stopColor="#52525B" />
              <stop offset="82%" stopColor="#71717A" />
              <stop offset="100%" stopColor="#18181B" />
            </linearGradient>
            <linearGradient id="vip-text-v23" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#E4E4E7" />
              <stop offset="48%" stopColor="#A1A1AA" />
              <stop offset="100%" stopColor="#71717A" />
            </linearGradient>
            <clipPath id="vip-clip-v23">
              <polygon points="66,42 370,42 394,72 370,120 66,120 42,72" />
            </clipPath>
          </defs>

          {/* Sweeping Matte Black & Smoked-Gray Blade Wings (Left & Right) */}
          <g stroke="#000000" strokeWidth="2.2" strokeLinejoin="round">
            <path d="M58,58 L4,34 L26,64 L10,72 L30,78 L14,98 L56,88 Z" fill="url(#vip-wing-v23)" />
            <path d="M56,64 L22,50 L36,70 L24,84 L54,80 Z" fill="#09090B" stroke="url(#vip-bezel-v23)" strokeWidth="1.2" />
            <path d="M378,58 L432,34 L410,64 L426,72 L406,78 L422,98 L380,88 Z" fill="url(#vip-wing-v23)" />
            <path d="M380,64 L414,50 L400,70 L412,84 L382,80 Z" fill="#09090B" stroke="url(#vip-bezel-v23)" strokeWidth="1.2" />
          </g>

          {/* Outer Pitch-Black Crest Silhouette with High-Contrast Neon-White Rim */}
          <polygon
            points="54,37 382,37 408,72 382,127 54,127 28,72"
            fill="#000000"
            stroke="rgba(244,244,245,0.82)"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Primary Sculpted Brushed-Gray Bevel */}
          <polygon
            points="59,40 377,40 401,72 377,122 59,122 35,72"
            fill="url(#vip-bezel-v23)"
            stroke="#000000"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Recessed Deep Black Trench */}
          <polygon
            points="66,45 370,45 391,72 370,116 66,116 45,72"
            fill="#040405"
            stroke="url(#vip-bezel-v23)"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Inner Multi-Facet Matte Obsidian Plate */}
          <polygon
            points="72,49 364,49 384,72 364,112 72,112 52,72"
            fill="url(#vip-plate-v23)"
            stroke="#F4F4F5"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />

          {/* Razor Ice-White Angular Light Slits & Smoked-Gray Facets */}
          <g clipPath="url(#vip-clip-v23)" opacity="0.98">
            <polygon points="105,49 175,49 135,112 65,112" fill="url(#vip-facet-v23)" />
            <polygon points="261,49 331,49 371,112 301,112" fill="url(#vip-facet-v23)" />
            <polygon points="196,49 240,49 218,112 174,112" fill="rgba(244,244,245,0.08)" />
            <line x1="56" y1="62" x2="108" y2="62" stroke="#FFFFFF" strokeWidth="1.4" opacity="0.72" />
            <line x1="328" y1="62" x2="380" y2="62" stroke="#FFFFFF" strokeWidth="1.4" opacity="0.72" />
            <line x1="52" y1="72" x2="384" y2="72" stroke="rgba(244,244,245,0.22)" strokeWidth="1" />
          </g>

          {/* Satin Gloss Top Coat */}
          <polygon
            points="72,49 364,49 384,72 364,112 72,112 52,72"
            fill="url(#vip-gloss-v23)"
            clipPath="url(#vip-clip-v23)"
          />

          {/* Twin Gray Chevrons & Graphite Studs */}
          <polyline
            points="92,59 74,80.5 92,102"
            fill="none"
            stroke="url(#vip-gold-glint-v23)"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polyline
            points="344,59 362,80.5 344,102"
            fill="none"
            stroke="url(#vip-gold-glint-v23)"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polygon points="108,80.5 115,73.5 122,80.5 115,87.5" fill="url(#vip-gold-glint-v23)" stroke="#000000" strokeWidth="1.2" />
          <polygon points="328,80.5 321,73.5 314,80.5 321,87.5" fill="url(#vip-gold-glint-v23)" stroke="#000000" strokeWidth="1.2" />

          {/* Four-Point Soft-Gray Star Sparklers on Corners */}
          <g fill="#D4D4D8" className={!staticMode ? 'vip-crown-glint-23' : undefined}>
            <path d="M74,55 L76,60 L81,62 L76,64 L74,69 L72,64 L67,62 L72,60 Z" />
            <path d="M362,55 L364,60 L369,62 L364,64 L362,69 L360,64 L355,62 L360,60 Z" />
            <circle cx="74" cy="105" r="2.2" fill="#71717A" />
            <circle cx="362" cy="105" r="2.2" fill="#71717A" />
          </g>

          {/* Grand 9-Point Stealth Obsidian & Brushed-Gray Crown */}
          <g>
            <polygon
              points="154,43 136,18 162,28 172,11 186,25 198,6 218,22 238,6 250,25 264,11 274,28 300,18 282,43"
              fill="url(#vip-crown-v23)"
              stroke="#000000"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <polygon
              points="165,39 152,24 170,32 180,20 194,30 218,12 242,30 256,20 266,32 284,24 271,39"
              fill="#070709"
              opacity="0.94"
            />
            <rect
              x="156"
              y="38"
              width="124"
              height="7"
              rx="3.5"
              fill="url(#vip-bezel-v23)"
              stroke="#000000"
              strokeWidth="1.8"
            />
            {/* Crown Tip Gray Pearls */}
            <circle cx="136" cy="17" r="3.4" fill="#D4D4D8" stroke="#000000" strokeWidth="1.4" />
            <circle cx="172" cy="10" r="3.6" fill="#A1A1AA" stroke="#000000" strokeWidth="1.4" />
            <circle cx="198" cy="5.5" r="3.8" fill="#E4E4E7" stroke="#000000" strokeWidth="1.4" />
            <circle cx="238" cy="5.5" r="3.8" fill="#E4E4E7" stroke="#000000" strokeWidth="1.4" />
            <circle cx="264" cy="10" r="3.6" fill="#A1A1AA" stroke="#000000" strokeWidth="1.4" />
            <circle cx="300" cy="17" r="3.4" fill="#D4D4D8" stroke="#000000" strokeWidth="1.4" />
            {/* Sovereign Faceted Smoked-Gray Center Jewel */}
            <polygon
              points="218,15 227,26 218,37 209,26"
              fill="url(#vip-gold-glint-v23)"
              stroke="#000000"
              strokeWidth="1.5"
            />
            <polygon points="218,18 223,26 218,26" fill="#E4E4E7" opacity="0.88" />
          </g>

          {/* Bottom Sovereign Jewel Clasp */}
          <polygon
            points="218,113 227,121 218,129 209,121"
            fill="url(#vip-gold-glint-v23)"
            stroke="#000000"
            strokeWidth="1.6"
          />

          {/* Razor-sharp Imperial Italic Typography */}
          <text
            x="218"
            y="95"
            textAnchor="middle"
            fontFamily="system-ui, -apple-system, 'Segoe UI', sans-serif"
            fontSize="43"
            fontWeight="900"
            fontStyle="italic"
            letterSpacing="2"
            fill="url(#vip-text-v23)"
            stroke="#000000"
            strokeWidth="8.5"
            paintOrder="stroke fill"
          >
            VIP 23
          </text>
        </svg>

        {/* Subtle Satin-Gray Diagonal Sheen Sweep */}
        {!staticMode && (
          <span
            aria-hidden="true"
            style={{
              clipPath: 'polygon(14% 28%, 86% 28%, 92% 52%, 86% 86%, 14% 86%, 8% 52%)',
            }}
            className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
          >
            <span
              style={{
                background:
                  'linear-gradient(106deg, transparent 0%, rgba(161,161,170,0.2) 24%, rgba(228,228,231,0.78) 50%, rgba(82,82,91,0.24) 76%, transparent 100%)',
              }}
              className="vip-badge-sheen vip-badge-sheen-obsidian"
            />
          </span>
        )}
      </span>
    );
  }

  /* VIP 22 — النصل البلاتيني الكرومي (Angular Stealth Armored Blade) */
  if (clamped === 22) {
    return (
      <span
        dir="ltr"
        className={`relative inline-flex items-center justify-center shrink-0 select-none ${heightClass}`}
        title="VIP 22 — النصل البلاتيني الكرومي"
      >
        {!staticMode && (
          <span
            aria-hidden="true"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(96,165,250,0.48) 0%, rgba(248,250,252,0.22) 48%, transparent 78%)',
            }}
            className="pointer-events-none absolute -inset-1.5 rounded-full blur-[5px] vip-badge-aura-glow"
          />
        )}
        <svg
          viewBox="0 0 388 124"
          aria-label="VIP 22"
          style={
            staticMode
              ? undefined
              : {
                  filter:
                    'drop-shadow(0 0 9px rgba(96,165,250,0.72)) drop-shadow(0 0 16px rgba(248,250,252,0.34)) drop-shadow(0 3px 8px rgba(0,0,0,0.88))',
                }
          }
          className={`relative z-10 ${heightClass} w-auto overflow-visible`}
        >
          <defs>
            <linearGradient id="vip-bezel-v22" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="28%" stopColor="#CBD5E1" />
              <stop offset="52%" stopColor="#60A5FA" />
              <stop offset="78%" stopColor="#334155" />
              <stop offset="100%" stopColor="#F8FAFC" />
            </linearGradient>
            <linearGradient id="vip-plate-v22" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#090D16" />
              <stop offset="35%" stopColor="#1E293B" />
              <stop offset="55%" stopColor="#0F172A" />
              <stop offset="80%" stopColor="#1E3A5F" />
              <stop offset="100%" stopColor="#070A12" />
            </linearGradient>
            <linearGradient id="vip-fin-v22" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F8FAFC" />
              <stop offset="45%" stopColor="#60A5FA" />
              <stop offset="100%" stopColor="#1E293B" />
            </linearGradient>
            <clipPath id="vip-clip-v22">
              <polygon points="74,30 330,30 314,96 58,96" />
            </clipPath>
          </defs>

          {/* Angular Stealth Side Fins */}
          <g stroke="#05070C" strokeWidth="2" strokeLinejoin="round">
            <polygon points="62,40 8,24 38,63 14,94 58,86" fill="url(#vip-fin-v22)" />
            <polygon points="326,40 380,24 350,63 374,94 330,86" fill="url(#vip-fin-v22)" />
            <polygon points="56,50 26,40 46,63 29,82 54,78" fill="#090D16" stroke="#60A5FA" strokeWidth="1.2" />
            <polygon points="332,50 362,40 342,63 359,82 334,78" fill="#090D16" stroke="#60A5FA" strokeWidth="1.2" />
          </g>

          {/* Outer Razor-Slanted Armored Blade */}
          <polygon
            points="64,22 346,22 324,104 42,104"
            fill="#04070D"
            stroke="#60A5FA"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <polygon
            points="70,26 338,26 318,100 50,100"
            fill="url(#vip-bezel-v22)"
            stroke="#05070C"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <polygon
            points="76,32 330,32 312,94 58,94"
            fill="url(#vip-plate-v22)"
            stroke="#F8FAFC"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />

          {/* Dual Diagonal Chrome Plasma Slash Lines */}
          <g clipPath="url(#vip-clip-v22)">
            <polygon points="96,32 114,32 90,94 72,94" fill="rgba(96,165,250,0.22)" />
            <polygon points="122,32 128,32 104,94 98,94" fill="rgba(255,255,255,0.4)" />
            <polygon points="282,32 296,32 272,94 258,94" fill="rgba(96,165,250,0.22)" />
            <line x1="60" y1="42" x2="326" y2="42" stroke="rgba(255,255,255,0.28)" strokeWidth="1.2" />
          </g>

          {/* Sharp Faceted Top Star Crest */}
          <g>
            <polygon points="194,3 206,20 226,22 206,28 194,40 182,28 162,22 182,20" fill="url(#vip-bezel-v22)" stroke="#05070C" strokeWidth="1.8" strokeLinejoin="round" />
            <polygon points="194,10 201,22 194,33 187,22" fill="#FFFFFF" />
          </g>

          <text
            x="194"
            y="78"
            textAnchor="middle"
            fontFamily="system-ui, -apple-system, 'Segoe UI', sans-serif"
            fontSize="39"
            fontWeight="900"
            fontStyle="italic"
            letterSpacing="1.8"
            fill="#F8FAFC"
            stroke="#05070C"
            strokeWidth="7.5"
            paintOrder="stroke fill"
          >
            VIP 22
          </text>
        </svg>
        {!staticMode && (
          <span
            aria-hidden="true"
            style={{ clipPath: 'polygon(19% 25%, 86% 25%, 81% 78%, 14% 78%)' }}
            className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
          >
            <span
              style={{
                background:
                  'linear-gradient(106deg, transparent 0%, rgba(96,165,250,0.28) 26%, rgba(255,255,255,0.96) 50%, rgba(96,165,250,0.32) 74%, transparent 100%)',
              }}
              className="vip-badge-sheen vip-badge-sheen-fast"
            />
          </span>
        )}
      </span>
    );
  }

  /* VIP 21 — التاج الوردي المضيء (Architectural Filigree Tiara & Scalloped Ribbon) */
  if (clamped === 21) {
    return (
      <span
        dir="ltr"
        className={`relative inline-flex items-center justify-center shrink-0 select-none ${heightClass}`}
        title="VIP 21 — التاج الوردي المضيء"
      >
        {!staticMode && (
          <span
            aria-hidden="true"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(255,78,198,0.54) 0%, rgba(217,70,239,0.28) 48%, transparent 78%)',
            }}
            className="pointer-events-none absolute -inset-1.5 rounded-full blur-[5px] vip-badge-aura-glow"
          />
        )}
        <svg
          viewBox="0 0 386 130"
          aria-label="VIP 21"
          style={
            staticMode
              ? undefined
              : {
                  filter:
                    'drop-shadow(0 0 10px rgba(255,78,198,0.78)) drop-shadow(0 0 18px rgba(217,70,239,0.44)) drop-shadow(0 3px 8px rgba(0,0,0,0.88))',
                }
          }
          className={`relative z-10 ${heightClass} w-auto overflow-visible`}
        >
          <defs>
            <linearGradient id="vip-bezel-v21" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFF1F8" />
              <stop offset="30%" stopColor="#FF4EC6" />
              <stop offset="56%" stopColor="#F9A8D4" />
              <stop offset="80%" stopColor="#D946EF" />
              <stop offset="100%" stopColor="#FFF1F8" />
            </linearGradient>
            <linearGradient id="vip-plate-v21" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#170414" />
              <stop offset="34%" stopColor="#581C87" />
              <stop offset="52%" stopColor="#831843" />
              <stop offset="78%" stopColor="#3B0764" />
              <stop offset="100%" stopColor="#120310" />
            </linearGradient>
            <clipPath id="vip-clip-v21">
              <path d="M58,42 Q193,26 328,42 Q350,74 328,104 Q193,118 58,104 Q36,74 58,42 Z" />
            </clipPath>
          </defs>

          {/* Swept Crescent Side Filigree Arcs */}
          <g fill="none" stroke="url(#vip-bezel-v21)" strokeWidth="4" strokeLinecap="round">
            <path d="M44,44 Q4,72 44,104" />
            <path d="M342,44 Q382,72 342,104" />
            <path d="M52,52 Q20,73 52,96" strokeWidth="1.8" opacity="0.82" />
            <path d="M334,52 Q366,73 334,96" strokeWidth="1.8" opacity="0.82" />
          </g>
          <circle cx="24" cy="73" r="5" fill="#FFF1F8" stroke="#D946EF" strokeWidth="2" />
          <circle cx="362" cy="73" r="5" fill="#FFF1F8" stroke="#D946EF" strokeWidth="2" />

          {/* Scalloped Velvet Tiara Plaque */}
          <path
            d="M50,36 Q193,18 336,36 Q362,73 336,110 Q193,128 50,110 Q24,73 50,36 Z"
            fill="#11030E"
            stroke="#FF4EC6"
            strokeWidth="2.4"
          />
          <path
            d="M55,40 Q193,23 331,40 Q355,73 331,106 Q193,123 55,106 Q31,73 55,40 Z"
            fill="url(#vip-bezel-v21)"
            stroke="#1F0419"
            strokeWidth="2"
          />
          <path
            d="M61,45 Q193,29 325,45 Q347,73 325,101 Q193,117 61,101 Q39,73 61,45 Z"
            fill="url(#vip-plate-v21)"
            stroke="#FFF1F8"
            strokeWidth="1.3"
          />

          {/* Inner Pearl Gloss Highlight */}
          <g clipPath="url(#vip-clip-v21)">
            <ellipse cx="193" cy="36" rx="135" ry="26" fill="rgba(255,241,248,0.16)" />
            <circle cx="80" cy="73" r="3.2" fill="#FFF1F8" />
            <circle cx="306" cy="73" r="3.2" fill="#FFF1F8" />
          </g>

          {/* Filigree Royal Tiara & Heart-Cut Rose Diamond */}
          <g>
            <path
              d="M148,36 Q158,12 174,25 Q184,4 193,18 Q202,4 212,25 Q228,12 238,36 Z"
              fill="url(#vip-bezel-v21)"
              stroke="#1F0419"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <polygon points="193,14 202,24 193,35 184,24" fill="#FFF1F8" stroke="#D946EF" strokeWidth="1.5" />
            <circle cx="155" cy="18" r="3" fill="#FFF1F8" />
            <circle cx="231" cy="18" r="3" fill="#FFF1F8" />
          </g>

          {/* Bottom Teardrop Rose Pearl */}
          <polygon points="193,106 200,115 193,124 186,115" fill="#FF4EC6" stroke="#FFF1F8" strokeWidth="1.4" />

          <text
            x="193"
            y="86"
            textAnchor="middle"
            fontFamily="system-ui, -apple-system, 'Segoe UI', sans-serif"
            fontSize="39"
            fontWeight="900"
            fontStyle="italic"
            letterSpacing="1.6"
            fill="#FFF1F8"
            stroke="#2D0422"
            strokeWidth="7.5"
            paintOrder="stroke fill"
          >
            VIP 21
          </text>
        </svg>
        {!staticMode && (
          <span
            aria-hidden="true"
            style={{ clipPath: 'ellipse(40% 34% at 50% 56%)' }}
            className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
          >
            <span
              style={{
                background:
                  'linear-gradient(106deg, transparent 0%, rgba(255,78,198,0.28) 26%, rgba(255,255,255,0.96) 50%, rgba(217,70,239,0.32) 74%, transparent 100%)',
              }}
              className="vip-badge-sheen vip-badge-sheen-fast"
            />
          </span>
        )}
      </span>
    );
  }

  /* VIP 20 — العنقاء القرمزية الإمبراطورية (Swept Phoenix Flame-Wing Shield) */
  if (clamped === 20) {
    return (
      <span
        dir="ltr"
        className={`relative inline-flex items-center justify-center shrink-0 select-none ${heightClass}`}
        title="VIP 20 — العنقاء القرمزية الإمبراطورية"
      >
        {!staticMode && (
          <span
            aria-hidden="true"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(255,42,109,0.52) 0%, rgba(255,217,61,0.24) 52%, transparent 78%)',
            }}
            className="pointer-events-none absolute -inset-1.5 rounded-full blur-[5px] vip-badge-aura-glow"
          />
        )}
        <svg
          viewBox="0 0 404 134"
          aria-label="VIP 20"
          style={
            staticMode
              ? undefined
              : {
                  filter:
                    'drop-shadow(0 0 10px rgba(255,42,109,0.78)) drop-shadow(0 0 18px rgba(255,217,61,0.4)) drop-shadow(0 3px 8px rgba(0,0,0,0.9))',
                }
          }
          className={`relative z-10 ${heightClass} w-auto overflow-visible`}
        >
          <defs>
            <linearGradient id="vip-bezel-v20" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFF3B0" />
              <stop offset="28%" stopColor="#FFD93D" />
              <stop offset="56%" stopColor="#FF2A6D" />
              <stop offset="82%" stopColor="#9F1239" />
              <stop offset="100%" stopColor="#FFE566" />
            </linearGradient>
            <linearGradient id="vip-plate-v20" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#18040A" />
              <stop offset="38%" stopColor="#4C0519" />
              <stop offset="58%" stopColor="#881337" />
              <stop offset="85%" stopColor="#2A0510" />
              <stop offset="100%" stopColor="#120207" />
            </linearGradient>
            <linearGradient id="vip-wing-v20" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFD93D" />
              <stop offset="48%" stopColor="#FF2A6D" />
              <stop offset="100%" stopColor="#4C0519" />
            </linearGradient>
            <clipPath id="vip-clip-v20">
              <path d="M68,38 L336,38 L342,84 L202,118 L62,84 Z" />
            </clipPath>
          </defs>

          {/* Swept Double-Layered Phoenix Flame Wings */}
          <g stroke="#1C0309" strokeWidth="2.2" strokeLinejoin="round">
            <path d="M72,56 Q24,34 6,16 Q28,48 48,60 Q18,52 8,44 Q28,68 58,76 Q34,76 24,72 Q40,92 68,94 Z" fill="url(#vip-wing-v20)" />
            <path d="M332,56 Q380,34 398,16 Q376,48 356,60 Q386,52 396,44 Q376,68 346,76 Q370,76 380,72 Q364,92 336,94 Z" fill="url(#vip-wing-v20)" />
          </g>

          {/* Heraldic Pointed Shield */}
          <path
            d="M62,30 L342,30 L350,88 L202,126 L54,88 Z"
            fill="#140207"
            stroke="#FF2A6D"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path
            d="M67,34 L337,34 L344,85 L202,120 L60,85 Z"
            fill="url(#vip-bezel-v20)"
            stroke="#1C0309"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M73,40 L331,40 L337,81 L202,113 L67,81 Z"
            fill="url(#vip-plate-v20)"
            stroke="#FFD93D"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />

          {/* Ember Facets */}
          <g clipPath="url(#vip-clip-v20)">
            <polygon points="73,40 140,40 100,104 67,81" fill="rgba(255,42,109,0.22)" />
            <polygon points="264,40 331,40 337,81 304,104" fill="rgba(255,42,109,0.22)" />
            <line x1="76" y1="48" x2="328" y2="48" stroke="rgba(255,217,61,0.34)" strokeWidth="1.2" />
          </g>

          {/* Blazing Gold Phoenix Crown */}
          <g>
            <polygon
              points="158,34 150,12 174,23 186,6 202,21 218,6 230,23 254,12 246,34"
              fill="url(#vip-bezel-v20)"
              stroke="#1C0309"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <polygon points="202,10 209,22 202,32 195,22" fill="#FF2A6D" stroke="#FFF3B0" strokeWidth="1.2" />
          </g>

          <text
            x="202"
            y="84"
            textAnchor="middle"
            fontFamily="system-ui, -apple-system, 'Segoe UI', sans-serif"
            fontSize="39"
            fontWeight="900"
            fontStyle="italic"
            letterSpacing="1.6"
            fill="#FFF8D6"
            stroke="#2D040F"
            strokeWidth="7.5"
            paintOrder="stroke fill"
          >
            VIP 20
          </text>
        </svg>
        {!staticMode && (
          <span
            aria-hidden="true"
            style={{ clipPath: 'polygon(16% 24%, 84% 24%, 86% 64%, 50% 92%, 14% 64%)' }}
            className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
          >
            <span
              style={{
                background:
                  'linear-gradient(106deg, transparent 0%, rgba(255,42,109,0.28) 26%, rgba(255,243,176,0.92) 50%, rgba(255,217,61,0.3) 74%, transparent 100%)',
              }}
              className="vip-badge-sheen vip-badge-sheen-fast"
            />
          </span>
        )}
      </span>
    );
  }

  /* VIP 19 — المنشور الماسي الكهربائي (Sharp Hexagonal Cryo Diamond Prism) */
  if (clamped === 19) {
    return (
      <span
        dir="ltr"
        className={`relative inline-flex items-center justify-center shrink-0 select-none ${heightClass}`}
        title="VIP 19 — المنشور الماسي الكهربائي"
      >
        {!staticMode && (
          <span
            aria-hidden="true"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(34,230,255,0.52) 0%, rgba(37,99,235,0.3) 50%, transparent 78%)',
            }}
            className="pointer-events-none absolute -inset-1.5 rounded-full blur-[5px] vip-badge-aura-glow"
          />
        )}
        <svg
          viewBox="0 0 396 128"
          aria-label="VIP 19"
          style={
            staticMode
              ? undefined
              : {
                  filter:
                    'drop-shadow(0 0 10px rgba(34,230,255,0.8)) drop-shadow(0 0 18px rgba(37,99,235,0.48)) drop-shadow(0 3px 8px rgba(0,0,0,0.86))',
                }
          }
          className={`relative z-10 ${heightClass} w-auto overflow-visible`}
        >
          <defs>
            <linearGradient id="vip-bezel-v19" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F0FDFF" />
              <stop offset="28%" stopColor="#22E6FF" />
              <stop offset="56%" stopColor="#60A5FA" />
              <stop offset="82%" stopColor="#2563EB" />
              <stop offset="100%" stopColor="#A5F3FC" />
            </linearGradient>
            <linearGradient id="vip-plate-v19" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#030E21" />
              <stop offset="35%" stopColor="#0C4A6E" />
              <stop offset="58%" stopColor="#1E3A8A" />
              <stop offset="84%" stopColor="#082F49" />
              <stop offset="100%" stopColor="#020A18" />
            </linearGradient>
            <clipPath id="vip-clip-v19">
              <polygon points="84,36 312,36 350,68 312,102 84,102 46,68" />
            </clipPath>
          </defs>

          {/* Protruding Crystalline Icicle Side Shards */}
          <g stroke="#041024" strokeWidth="2" strokeLinejoin="round">
            <polygon points="48,54 6,68 48,82 28,68" fill="url(#vip-bezel-v19)" />
            <polygon points="62,40 28,36 52,58" fill="#22E6FF" opacity="0.92" />
            <polygon points="62,96 28,100 52,78" fill="#2563EB" opacity="0.92" />
            <polygon points="348,54 390,68 348,82 368,68" fill="url(#vip-bezel-v19)" />
            <polygon points="334,40 368,36 344,58" fill="#22E6FF" opacity="0.92" />
            <polygon points="334,96 368,100 344,78" fill="#2563EB" opacity="0.92" />
          </g>

          {/* Sharp Hexagonal Diamond Prism */}
          <polygon
            points="78,28 318,28 362,68 318,110 78,110 34,68"
            fill="#020A18"
            stroke="#22E6FF"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <polygon
            points="82,32 314,32 356,68 314,106 82,106 40,68"
            fill="url(#vip-bezel-v19)"
            stroke="#041024"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <polygon
            points="88,38 308,38 346,68 308,100 88,100 50,68"
            fill="url(#vip-plate-v19)"
            stroke="#F0FDFF"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />

          {/* Cut Diamond Facet Geometry */}
          <g clipPath="url(#vip-clip-v19)">
            <polygon points="88,38 158,38 122,100 50,68" fill="rgba(34,230,255,0.16)" />
            <polygon points="238,38 308,38 346,68 274,100" fill="rgba(34,230,255,0.16)" />
            <polygon points="158,38 238,38 214,68 182,68" fill="rgba(240,253,255,0.16)" />
          </g>

          {/* Floating Apex Diamond Gem */}
          <g>
            <polygon points="198,3 218,22 198,40 178,22" fill="url(#vip-bezel-v19)" stroke="#020A18" strokeWidth="2.2" strokeLinejoin="round" />
            <polygon points="198,9 210,22 198,22" fill="#FFFFFF" />
            <polygon points="198,9 186,22 198,22" fill="#A5F3FC" />
          </g>

          <text
            x="198"
            y="84"
            textAnchor="middle"
            fontFamily="system-ui, -apple-system, 'Segoe UI', sans-serif"
            fontSize="39"
            fontWeight="900"
            fontStyle="italic"
            letterSpacing="1.6"
            fill="#F0FDFF"
            stroke="#021024"
            strokeWidth="7.5"
            paintOrder="stroke fill"
          >
            VIP 19
          </text>
        </svg>
        {!staticMode && (
          <span
            aria-hidden="true"
            style={{ clipPath: 'polygon(22% 28%, 78% 28%, 88% 53%, 78% 80%, 22% 80%, 12% 53%)' }}
            className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
          >
            <span
              style={{
                background:
                  'linear-gradient(106deg, transparent 0%, rgba(34,230,255,0.28) 26%, rgba(255,255,255,0.95) 50%, rgba(37,99,235,0.3) 74%, transparent 100%)',
              }}
              className="vip-badge-sheen vip-badge-sheen-fast"
            />
          </span>
        )}
      </span>
    );
  }

  /* VIP 18 — الختم الملكي المزدوج (Octagonal Royal Amethyst Crest) */
  if (clamped === 18) {
    return (
      <span
        dir="ltr"
        className={`relative inline-flex items-center justify-center shrink-0 select-none ${heightClass}`}
        title="VIP 18 — الختم الملكي المزدوج"
      >
        {!staticMode && (
          <span
            aria-hidden="true"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(192,132,252,0.5) 0%, rgba(255,229,102,0.26) 52%, transparent 78%)',
            }}
            className="pointer-events-none absolute -inset-1.5 rounded-full blur-[5px] vip-badge-aura-glow"
          />
        )}
        <svg
          viewBox="0 0 376 128"
          aria-label="VIP 18"
          style={
            staticMode
              ? undefined
              : {
                  filter:
                    'drop-shadow(0 0 9px rgba(192,132,252,0.74)) drop-shadow(0 0 16px rgba(255,229,102,0.4)) drop-shadow(0 3px 8px rgba(0,0,0,0.86))',
                }
          }
          className={`relative z-10 ${heightClass} w-auto overflow-visible`}
        >
          <defs>
            <linearGradient id="vip-bezel-v18" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFE566" />
              <stop offset="30%" stopColor="#C084FC" />
              <stop offset="56%" stopColor="#F3E8FF" />
              <stop offset="82%" stopColor="#9333EA" />
              <stop offset="100%" stopColor="#FFE566" />
            </linearGradient>
            <linearGradient id="vip-plate-v18" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#0D071A" />
              <stop offset="38%" stopColor="#3B0764" />
              <stop offset="62%" stopColor="#581C87" />
              <stop offset="100%" stopColor="#0A0514" />
            </linearGradient>
            <clipPath id="vip-clip-v18">
              <polygon points="62,36 314,36 334,54 334,88 314,106 62,106 42,88 42,54" />
            </clipPath>
          </defs>

          {/* Twin Side Spires */}
          <g stroke="#0A0414" strokeWidth="2" strokeLinejoin="round">
            <polygon points="36,52 10,71 36,90" fill="url(#vip-bezel-v18)" />
            <polygon points="340,52 366,71 340,90" fill="url(#vip-bezel-v18)" />
            <circle cx="14" cy="71" r="3" fill="#FFE566" />
            <circle cx="362" cy="71" r="3" fill="#FFE566" />
          </g>

          {/* Octagonal Cut-Corner Royal Seal */}
          <polygon
            points="54,28 322,28 346,50 346,92 322,114 54,114 30,92 30,50"
            fill="#0A0414"
            stroke="#C084FC"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <polygon
            points="58,32 318,32 340,52 340,90 318,110 58,110 36,90 36,52"
            fill="url(#vip-bezel-v18)"
            stroke="#0D061A"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <polygon
            points="64,38 312,38 332,56 332,86 312,104 64,104 44,86 44,56"
            fill="url(#vip-plate-v18)"
            stroke="#FFE566"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />

          {/* Internal Gold Studs & Bevel Sheen */}
          <g clipPath="url(#vip-clip-v18)">
            <rect x="44" y="38" width="288" height="24" fill="rgba(255,255,255,0.08)" />
            <polygon points="62,71 70,63 78,71 70,79" fill="#FFE566" />
            <polygon points="314,71 306,63 298,71 306,79" fill="#FFE566" />
          </g>

          {/* 5-Point Solar Gold Crown */}
          <g>
            <polygon
              points="154,32 148,14 170,24 188,5 206,24 228,14 222,32"
              fill="#FFE566"
              stroke="#1E0A36"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <circle cx="188" cy="5" r="3.4" fill="#FFFBEB" stroke="#1E0A36" strokeWidth="1.2" />
            <polygon points="188,16 194,24 188,31 182,24" fill="#C084FC" stroke="#1E0A36" strokeWidth="1.2" />
          </g>

          <text
            x="188"
            y="84"
            textAnchor="middle"
            fontFamily="system-ui, -apple-system, 'Segoe UI', sans-serif"
            fontSize="38"
            fontWeight="900"
            fontStyle="italic"
            letterSpacing="1.6"
            fill="#FAF5FF"
            stroke="#1A0730"
            strokeWidth="7.5"
            paintOrder="stroke fill"
          >
            VIP 18
          </text>
        </svg>
        {!staticMode && (
          <span
            aria-hidden="true"
            style={{ clipPath: 'polygon(16% 28%, 84% 28%, 90% 44%, 90% 70%, 84% 84%, 16% 84%, 10% 70%, 10% 44%)' }}
            className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
          >
            <span
              style={{
                background:
                  'linear-gradient(106deg, transparent 0%, rgba(192,132,252,0.28) 26%, rgba(255,248,214,0.92) 50%, rgba(255,229,102,0.28) 74%, transparent 100%)',
              }}
              className="vip-badge-sheen vip-badge-sheen-fast"
            />
          </span>
        )}
      </span>
    );
  }

  if (usePngAsset) {
    const badgeSrc =
      clamped === 16 ? `/assets/vip/vip-16.png?v=burgundy` : `/assets/vip/vip-${clamped}.png`;
    const isV16 = clamped === 16;
    const badgeGlow =
      clamped >= 18
        ? `drop-shadow(0 0 7px ${c1}aa) drop-shadow(0 0 12px rgba(168,85,247,0.45)) drop-shadow(0 2px 5px rgba(0,0,0,0.5))`
        : isV16
          ? `drop-shadow(0 0 8px rgba(184,29,70,0.82)) drop-shadow(0 0 14px rgba(229,185,116,0.38)) drop-shadow(0 2px 6px rgba(0,0,0,0.62))`
          : clamped >= 15
            ? `drop-shadow(0 0 6px ${c1}88) drop-shadow(0 2px 5px rgba(0,0,0,0.48))`
            : clamped >= 11
              ? `drop-shadow(0 0 4px ${c1}66) drop-shadow(0 2px 4px rgba(0,0,0,0.45))`
              : 'drop-shadow(0 2px 5px rgba(0,0,0,0.45))';

    const sheenGradient =
      clamped >= 18
        ? 'linear-gradient(106deg, transparent 0%, rgba(255,244,178,0.18) 28%, rgba(255,253,228,0.78) 50%, rgba(255,220,120,0.22) 72%, transparent 100%)'
        : isV16
          ? 'linear-gradient(106deg, transparent 0%, rgba(229,185,116,0.18) 26%, rgba(255,242,208,0.88) 49%, rgba(229,185,116,0.34) 62%, transparent 80%)'
          : clamped >= 15
            ? 'linear-gradient(106deg, transparent 0%, rgba(255,255,255,0.12) 28%, rgba(255,250,242,0.72) 50%, rgba(255,255,255,0.14) 72%, transparent 100%)'
            : 'linear-gradient(106deg, transparent 0%, rgba(255,255,255,0.08) 30%, rgba(255,255,255,0.56) 50%, rgba(255,255,255,0.08) 70%, transparent 100%)';

    return (
      <span
        dir="ltr"
        className={`relative inline-flex items-center justify-center shrink-0 select-none ${heightClass}`}
        title={`VIP ${clamped}`}
      >
        {!staticMode && isV16 ? (
          <span
            aria-hidden="true"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(184,29,70,0.52) 0%, rgba(229,185,116,0.24) 48%, transparent 78%)',
            }}
            className="pointer-events-none absolute -inset-1.5 rounded-full blur-[5px] vip-badge-aura-burgundy"
          />
        ) : (
          !staticMode &&
          clamped >= 15 && (
            <span
              aria-hidden="true"
              style={{
                background:
                  clamped >= 18
                    ? `radial-gradient(ellipse at center, ${c1}40 0%, rgba(168,85,247,0.2) 55%, transparent 78%)`
                    : `radial-gradient(ellipse at center, ${c1}36 0%, transparent 75%)`,
              }}
              className="pointer-events-none absolute -inset-1 rounded-full blur-[4px] vip-badge-aura-glow"
            />
          )
        )}
        <img
          src={badgeSrc}
          alt={`VIP ${clamped}`}
          decoding="async"
          draggable={false}
          onError={() => setImgFailed(true)}
          style={staticMode ? undefined : { filter: badgeGlow }}
          className={`relative z-10 ${heightClass} w-auto object-contain`}
        />
        {!staticMode && clamped >= 7 && (
          <span
            aria-hidden="true"
            style={{
              WebkitMaskImage: `url(${badgeSrc})`,
              WebkitMaskSize: 'contain',
              WebkitMaskRepeat: 'no-repeat',
              WebkitMaskPosition: 'center',
              maskImage: `url(${badgeSrc})`,
              maskSize: 'contain',
              maskRepeat: 'no-repeat',
              maskPosition: 'center',
            }}
            className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
          >
            <span
              style={{ background: sheenGradient }}
              className={`vip-badge-sheen ${clamped >= 15 ? 'vip-badge-sheen-fast' : ''}`}
            />
          </span>
        )}
        {!staticMode && isV16 && (size === 'md' || size === 'lg') && (
          <>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-0.5 right-[18%] z-30 h-1.5 w-1.5 rounded-full bg-[#FFF2D0] shadow-[0_0_6px_#E5B974,0_0_10px_#B81D46] animate-pulse"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-[6%] left-[16%] z-30 h-1 w-1 rounded-full bg-[#FFE4B5] shadow-[0_0_5px_#E5B974] animate-pulse"
              style={{ animationDelay: '0.9s' }}
            />
          </>
        )}
      </span>
    );
  }

  const sizeClass =
    size === 'lg'
      ? 'h-11 px-5 text-xl rounded-2xl border-2 gap-2'
      : size === 'md'
        ? 'h-7 px-3 text-sm rounded-xl border-[1.5px] gap-1.5'
        : size === 'xs'
          ? 'h-[18px] px-2 text-[9.5px] rounded-full border gap-1'
          : 'h-[22px] px-2.5 text-[11px] rounded-full border gap-1';

  const gemClass =
    size === 'lg'
      ? 'w-5 h-5'
      : size === 'md'
        ? 'w-3.5 h-3.5'
        : size === 'xs'
          ? 'w-2.5 h-2.5'
          : 'w-3 h-3';

  return (
    <span
      dir="ltr"
      title={`VIP ${clamped}`}
      style={{
        background: `linear-gradient(135deg, ${c1} 0%, ${c2} 55%, ${c1} 100%)`,
        borderColor: clamped <= 3 ? '#E2E8F0' : c1,
        boxShadow: `0 0 8px ${c1}66, 0 2px 6px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.42)`,
      }}
      className={`relative overflow-hidden inline-flex items-center justify-center font-black italic text-white tracking-wide shrink-0 select-none ${sizeClass}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/35 to-transparent"
      />
      {!staticMode && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -inset-y-1 left-0 w-4 room-vip-sheen"
          style={{
            background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.55), transparent)',
          }}
        />
      )}
      <svg viewBox="0 0 14 14" aria-hidden="true" className={`relative z-10 shrink-0 ${gemClass}`} fill="none">
        <path
          d="M7 1.2L12.6 5.6L7 12.8L1.4 5.6L7 1.2Z"
          fill="#FFFFFF"
          fillOpacity="0.92"
          stroke={clamped <= 3 ? '#475569' : '#1E1624'}
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
      </svg>
      <span className="relative z-10 drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)]">
        VIP {clamped}
      </span>
    </span>
  );
});

export const SettingsSwitchRow: React.FC<{
  icon: React.ReactNode;
  iconClass?: string;
  iconBgClass?: string;
  title: string;
  subtitle?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
}> = ({
  icon,
  iconClass = 'text-[#0D9488] dark:text-[#2DD4BF]',
  iconBgClass = 'bg-black/[0.04] dark:bg-white/[0.04]',
  title,
  subtitle,
  checked,
  onChange,
  disabled = false,
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    disabled={disabled}
    onClick={() => {
      hapticLight();
      onChange(!checked);
    }}
    className="group w-full min-h-[58px] px-4 py-3 flex items-center justify-between gap-3 hover:bg-black/[0.025] dark:hover:bg-white/[0.03] active:bg-black/[0.04] dark:active:bg-white/[0.04] transition-colors text-right cursor-pointer disabled:opacity-50"
  >
    <div className="flex items-center gap-3 min-w-0 flex-1">
      <span
        className={`w-9 h-9 rounded-xl ${iconBgClass} ${iconClass} flex items-center justify-center shrink-0`}
      >
        {icon}
      </span>
      <div className="min-w-0">
        <span className="text-[15px] font-extrabold text-[#15161D] dark:text-[#F4F4F7] block truncate">{title}</span>
        {subtitle && (
          <span className="text-xs text-[#5C6070] dark:text-[#8E8E9B] block truncate mt-0.5">{subtitle}</span>
        )}
      </div>
    </div>
    <span
      dir="ltr"
      className={`ios-switch-track w-[50px] h-[30px] rounded-full p-[3px] flex items-center shrink-0 ${
        checked
          ? 'bg-[#0D9488] dark:bg-[#2DD4BF] shadow-[inset_0_1px_2px_rgba(0,0,0,0.12)]'
          : 'bg-[#D6D3CB] dark:bg-[#2F2F3B] shadow-[inset_0_1px_3px_rgba(0,0,0,0.2)]'
      }`}
    >
      <span
        className={`ios-switch-thumb w-6 h-6 rounded-full bg-white shadow-[0_2px_5px_rgba(0,0,0,0.26),0_0_1px_rgba(0,0,0,0.18)] ${
          checked ? 'translate-x-5 ios-switch-thumb-on' : 'translate-x-0'
        }`}
      />
    </span>
  </button>
);

export const PushSubView: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  headerAction?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
  maxWidthClass?: string;
}> = ({
  open,
  onClose,
  title,
  subtitle,
  headerAction,
  footer,
  children,
  maxWidthClass = 'md:max-w-3xl',
}) => {
  const [rendered, setRendered] = useState(open);
  const [closing, setClosing] = useState(false);
  const [swipeX, setSwipeX] = useState(0);
  const [swiping, setSwiping] = useState(false);
  const swipeStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const renderedRef = useRef(rendered);
  renderedRef.current = rendered;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useBodyScrollLock(rendered && !closing);

  useEffect(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (open) {
      setRendered(true);
      setClosing(false);
      setSwipeX(0);
      setSwiping(false);
      return;
    }
    if (renderedRef.current) {
      setClosing(true);
      closeTimerRef.current = window.setTimeout(() => {
        setRendered(false);
        setClosing(false);
        setSwipeX(0);
      }, 240);
    }
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  // iOS RTL edge swipe-to-go-back (drag leftward from left edge or rightward from edge)
  const handleEdgeTouchStart = (e: React.TouchEvent) => {
    if (typeof window === 'undefined' || window.innerWidth >= 768) return;
    const t = e.touches[0];
    // PushSubView enters from left edge (-100%), so dragging left edge inward or from right edge
    if (t.clientX <= 28 || t.clientX >= window.innerWidth - 28) {
      swipeStartRef.current = { x: t.clientX, y: t.clientY, time: Date.now() };
    }
  };

  const handleEdgeTouchMove = (e: React.TouchEvent) => {
    const start = swipeStartRef.current;
    if (!start) return;
    const t = e.touches[0];
    const dx = t.clientX - start.x;
    const dy = Math.abs(t.clientY - start.y);
    if (!swiping) {
      if (dy > 16 && dy > Math.abs(dx)) {
        swipeStartRef.current = null;
        return;
      }
      if (Math.abs(dx) > 8) {
        setSwiping(true);
      }
    }
    // Slide toward the left edge where the RTL pushed screen came from
    if (dx < 0) {
      setSwipeX(dx);
    } else if (start.x <= 28 && dx > 0) {
      setSwipeX(-dx * 0.25);
    }
  };

  const handleEdgeTouchEnd = () => {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (!start) return;
    const elapsed = Math.max(1, Date.now() - start.time);
    const velocity = Math.abs(swipeX) / elapsed;
    setSwiping(false);
    if (Math.abs(swipeX) > 96 || (velocity > 0.55 && Math.abs(swipeX) > 36)) {
      hapticLight();
      setSwipeX(0);
      onClose();
      return;
    }
    setSwipeX(0);
  };

  if (!rendered) return null;

  const content = (
    <div
      role="dialog"
      aria-modal="true"
      className="dark fixed inset-0 z-[60] flex flex-col md:items-center md:justify-center md:p-6"
    >
      <div
        className={`hidden md:block absolute inset-0 obsidian-backdrop ${
          closing
            ? 'animate-[fadeOut_0.2s_ease-in_forwards]'
            : 'animate-[fadeIn_0.2s_ease-out]'
        }`}
        onClick={onClose}
      />
      <div
        onTouchStart={handleEdgeTouchStart}
        onTouchMove={handleEdgeTouchMove}
        onTouchEnd={handleEdgeTouchEnd}
        style={
          swipeX !== 0
            ? { transform: `translate3d(${swipeX}px, 0, 0)` }
            : undefined
        }
        className={`relative z-10 w-full h-full md:h-auto ${maxWidthClass} md:max-h-[88dvh] flex flex-col obsidian-dialog-surface text-[#F4F6FB] md:rounded-3xl overflow-hidden ios-gpu ${
          swiping
            ? ''
            : 'transition-transform duration-300 ios-spring'
        } ${
          closing
            ? 'animate-[pushSlideOutRTL_0.24s_cubic-bezier(0.32,0.72,0,1)_forwards] md:animate-[modalScaleOut_0.2s_cubic-bezier(0.32,0.72,0,1)_forwards]'
            : 'animate-[pushSlideInRTL_0.34s_cubic-bezier(0.32,0.72,0,1)] md:animate-[modalScaleIn_0.26s_cubic-bezier(0.32,0.72,0,1)]'
        }`}
      >
        <header className="shrink-0 obsidian-dialog-header pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] sm:px-5 pt-[max(0.6rem,env(safe-area-inset-top))] pb-2.5 flex items-center justify-between gap-2 min-h-[58px]">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onClose}
              aria-label="رجوع"
              className="min-w-[44px] min-h-[44px] rounded-2xl hover:bg-[#2DD4BF]/10 active:scale-95 text-[#2DD4BF] flex items-center justify-center transition-all ios-spring cursor-pointer shrink-0"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
            <div className="min-w-0">
              <h2 className="font-display text-lg font-black text-white truncate leading-tight">
                {title}
              </h2>
              {subtitle && (
                <p className="text-[11px] text-[#969CB0] truncate mt-0.5">{subtitle}</p>
              )}
            </div>
          </div>
          {headerAction ? (
            <div className="shrink-0">{headerAction}</div>
          ) : (
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق"
              className="hidden md:flex min-w-[44px] min-h-[44px] rounded-2xl obsidian-close-btn items-center justify-center cursor-pointer shrink-0 active:scale-95"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </header>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:px-6 py-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
          {children}
        </div>

        {footer && (
          <div className="shrink-0 obsidian-dialog-footer pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:px-6 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
            {footer}
          </div>
        )}
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content;
};

export const BottomSheetModal: React.FC<{
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  footer?: React.ReactNode;
  children: React.ReactNode;
  maxWidthClass?: string;
  backdropBlur?: boolean;
  zIndexClass?: string;
}> = ({ open, onClose, title, subtitle, footer, children, maxWidthClass = 'md:max-w-lg', backdropBlur = true, zIndexClass = 'z-[70]' }) => {
  const [rendered, setRendered] = useState(open);
  const [closing, setClosing] = useState(false);
  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const startRef = useRef<{ y: number; time: number } | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const renderedRef = useRef(rendered);
  renderedRef.current = rendered;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useBodyScrollLock(rendered && !closing);

  useEffect(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (open) {
      setRendered(true);
      setClosing(false);
      setDragY(0);
      setDragging(false);
      startRef.current = null;
      return;
    }
    if (renderedRef.current) {
      setClosing(true);
      setDragging(false);
      startRef.current = null;
      closeTimerRef.current = window.setTimeout(() => {
        setRendered(false);
        setClosing(false);
        setDragY(0);
      }, 240);
    }
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (scrollRef.current && scrollRef.current.scrollTop > 4) return;
    startRef.current = { y: e.touches[0].clientY, time: Date.now() };
    setDragging(true);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const start = startRef.current;
    if (!start) return;
    const delta = e.touches[0].clientY - start.y;
    if (delta > 0) {
      setDragY(Math.min(delta, 380));
    } else {
      // Soft iOS rubber-band pull resistance upward
      setDragY(-Math.pow(Math.abs(delta), 0.72) * 0.6);
    }
  };

  const handleTouchEnd = () => {
    const start = startRef.current;
    startRef.current = null;
    if (!start) return;
    const elapsed = Math.max(1, Date.now() - start.time);
    const velocity = dragY / elapsed;
    setDragging(false);
    // Flick dismiss OR drag past threshold (feels just like native iOS sheet!)
    if (dragY > 92 || (velocity > 0.5 && dragY > 28)) {
      hapticLight();
      setDragY(0);
      onClose();
      return;
    }
    setDragY(0);
  };

  if (!rendered) return null;

  const backdropOpacity = dragY > 0 ? Math.max(0.18, 1 - dragY / 320) : undefined;

  const sheet = (
    <div
      role="dialog"
      aria-modal="true"
      className={`dark fixed inset-0 ${zIndexClass} flex items-end md:items-center justify-center p-0 md:p-4`}
    >
      <div
        style={{ opacity: backdropOpacity }}
        className={`absolute inset-0 ${
          backdropBlur ? 'obsidian-backdrop' : 'bg-[#030307]/88'
        } transition-opacity duration-200 ${
          closing
            ? 'animate-[fadeOut_0.22s_ease-in_forwards]'
            : 'animate-[fadeIn_0.22s_ease-out]'
        }`}
        onClick={onClose}
      />
      <div
        style={
          dragY !== 0 && !closing
            ? { transform: `translate3d(0, ${dragY}px, 0)` }
            : undefined
        }
        className={`relative z-10 w-full ${maxWidthClass} max-h-[90dvh] flex flex-col obsidian-sheet-surface text-[#F4F6FB] rounded-t-3xl md:rounded-3xl overflow-hidden ios-gpu ${
          dragging ? '' : 'transition-transform duration-300 ios-spring'
        } ${
          closing
            ? 'animate-[sheetSlideDown_0.24s_cubic-bezier(0.32,0.72,0,1)_forwards] md:animate-[modalScaleOut_0.2s_cubic-bezier(0.32,0.72,0,1)_forwards]'
            : 'animate-[sheetSlideUp_0.36s_cubic-bezier(0.32,0.72,0,1)] md:animate-[modalScaleIn_0.26s_cubic-bezier(0.32,0.72,0,1)]'
        }`}
      >
        <div
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          className="shrink-0 touch-none select-none cursor-grab active:cursor-grabbing"
        >
          <div className="md:hidden w-10 h-1 bg-[#2DD4BF]/40 rounded-full mx-auto mt-2.5 mb-1.5" />
          {(title || subtitle) && (
            <div className="flex items-center justify-between gap-3 pl-[max(1.25rem,env(safe-area-inset-left))] pr-[max(1.25rem,env(safe-area-inset-right))] py-3 border-b border-[#2DD4BF]/[0.14]">
              <div className="min-w-0">
                {title && (
                  <h3 className="font-display text-lg font-black text-white truncate">{title}</h3>
                )}
                {subtitle && (
                  <p className="text-xs text-[#969CB0] mt-0.5 truncate">{subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="إغلاق"
                className="min-w-[44px] min-h-[44px] rounded-2xl obsidian-close-btn flex items-center justify-center cursor-pointer shrink-0 active:scale-95"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>
        <div
          ref={scrollRef}
          className={`overflow-y-auto overscroll-contain min-h-0 flex-1 pl-[max(1.25rem,env(safe-area-inset-left))] pr-[max(1.25rem,env(safe-area-inset-right))] pt-5 ${
            footer ? 'pb-5' : 'pb-[calc(1.25rem+env(safe-area-inset-bottom))]'
          }`}
        >
          {children}
        </div>
        {footer && (
          <div className="shrink-0 obsidian-dialog-footer pl-[max(1.25rem,env(safe-area-inset-left))] pr-[max(1.25rem,env(safe-area-inset-right))] py-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom))]">
            {footer}
          </div>
        )}
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(sheet, document.body) : sheet;
};

export const PickerSheet: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  options: readonly string[];
  selected: string;
  onSelect: (value: string) => void;
  columns?: 1 | 2;
}> = ({ open, onClose, title, subtitle, options, selected, onSelect, columns = 2 }) => (
  <BottomSheetModal
    open={open}
    onClose={onClose}
    title={title}
    subtitle={subtitle}
    footer={
      <SecondaryButton variant="neutral" className="w-full" onClick={onClose}>
        إغلاق
      </SecondaryButton>
    }
  >
    <div className={columns === 2 ? 'grid grid-cols-2 gap-2.5' : 'space-y-2'}>
      {options.map((item) => {
        const isSelected = item === selected;
        return (
          <button
            key={item}
            type="button"
            onClick={() => {
              onSelect(item);
              onClose();
            }}
            className={`min-h-[48px] px-4 rounded-2xl text-sm font-bold flex items-center justify-between gap-2 border transition-all cursor-pointer ${
              isSelected
                ? 'bg-[#2DD4BF]/14 border-[#2DD4BF]/65 text-[#5EEAD4] shadow-[0_0_16px_rgba(45,212,191,0.16)]'
                : 'bg-[#121320]/90 border-white/[0.08] text-[#E6E9F2] hover:border-[#2DD4BF]/35'
            }`}
          >
            <span className="truncate">{item}</span>
            {isSelected && <Check className="w-4 h-4 shrink-0" />}
          </button>
        );
      })}
    </div>
  </BottomSheetModal>
);

export const ConfirmDialogModal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: 'danger' | 'teal' | 'gold';
  loading?: boolean;
  onConfirm: () => void | Promise<void>;
}> = ({
  open,
  onClose,
  title,
  message,
  confirmLabel,
  cancelLabel = 'إلغاء',
  tone = 'teal',
  loading = false,
  onConfirm,
}) => (
  <BottomSheetModal
    open={open}
    onClose={onClose}
    title={title}
    maxWidthClass="md:max-w-md"
    zIndexClass="z-[75]"
    footer={
      <div className="grid grid-cols-2 gap-2.5">
        <SecondaryButton variant="neutral" onClick={onClose} disabled={loading}>
          {cancelLabel}
        </SecondaryButton>
        {tone === 'gold' ? (
          <GoldButton onClick={() => void onConfirm()} disabled={loading}>
            {loading ? 'جاري التنفيذ...' : confirmLabel}
          </GoldButton>
        ) : (
          <SecondaryButton
            variant={tone === 'danger' ? 'danger' : 'teal'}
            onClick={() => void onConfirm()}
            disabled={loading}
          >
            {loading ? 'جاري التنفيذ...' : confirmLabel}
          </SecondaryButton>
        )}
      </div>
    }
  >
    <p className="text-sm text-[#2D303A] dark:text-[#E4E4EA] leading-relaxed">{message}</p>
  </BottomSheetModal>
);

interface ToastItem {
  id: number;
  message: string;
  tone: 'gold' | 'error' | 'success';
}

const ToastContext = createContext<{
  showToast: (message: string, tone?: 'gold' | 'error' | 'success') => void;
}>({ showToast: () => {} });

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const showToast = useCallback((message: string, tone: 'gold' | 'error' | 'success' = 'gold') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const toastContextValue = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={toastContextValue}>
      {children}
      <div className="fixed top-[calc(env(safe-area-inset-top)+14px)] left-1/2 -translate-x-1/2 z-[80] flex flex-col gap-2 w-[92%] max-w-sm pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`px-4 py-3 rounded-2xl border backdrop-blur-2xl flex items-center gap-2.5 text-sm font-bold pointer-events-auto animate-[modalScaleIn_0.18s_ease-out] ${
              t.tone === 'error'
                ? 'obsidian-overlay-card-rose text-[#FFE4E8]'
                : t.tone === 'success'
                  ? 'obsidian-overlay-card text-[#D8FFF6]'
                  : 'obsidian-overlay-card-gold text-[#FEF3C7]'
            }`}
          >
            {t.tone === 'error' ? (
              <AlertTriangle className="w-4 h-4 text-[#FB7185] shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-[#2DD4BF] shrink-0" />
            )}
            <span className="leading-snug">{t.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export function useToast() {
  return useContext(ToastContext);
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(err: Error): ErrorBoundaryState {
    return { hasError: true, message: err.message };
  }

  render() {
    if (this.state.hasError) {
      const isChunkError =
        /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Loading chunk \d+ failed|Unable to preload CSS/i.test(
          this.state.message
        );
      return (
        <div className="min-h-screen bg-[#0B0B0D] text-[#E8E8EC] flex flex-col items-center justify-center p-6 text-center">
          <div className="w-16 h-16 rounded-2xl bg-[#E5484D]/15 border border-[#E5484D]/40 flex items-center justify-center mb-4">
            <AlertTriangle className="w-8 h-8 text-[#E5484D]" />
          </div>
          <h2 className="font-display text-2xl font-bold mb-2">
            {isChunkError ? 'تم تحديث الواجهة مؤقتاً' : 'حدث خطأ غير متوقع'}
          </h2>
          <p className="text-sm text-[#9A9AA3] max-w-md mb-6">
            {isChunkError
              ? 'تم تحديث الواجهة أو انقطع الاتصال مؤقتاً — أعد تحميل الصفحة للمتابعة.'
              : 'تعذر إكمال العملية الحالية. يمكنك إعادة تحميل الواجهة للمتابعة.'}
          </p>
          <GoldButton
            onClick={() => {
              try {
                sessionStorage.removeItem('fff_chunk_reload_v1');
              } catch {
                // Ignore storage restrictions
              }
              window.location.reload();
            }}
          >
            إعادة تحميل التطبيق
          </GoldButton>
        </div>
      );
    }
    return this.props.children;
  }
}

export const PublicIdBadge: React.FC<{
  publicId: number | string | null | undefined;
  styleId?: PublicIdStyleId | string | null;
  size?: 'xs' | 'sm' | 'md';
  showCopy?: boolean;
  forceGlow?: boolean;
  bare?: boolean;
  onClick?: () => void;
  id?: string;
  className?: string;
}> = ({
  publicId,
  styleId,
  size = 'sm',
  showCopy = false,
  forceGlow = false,
  bare = true,
  onClick,
  id,
  className = '',
}) => {
  const [bursting, setBursting] = useState(false);
  const spec = resolvePublicIdStyle(styleId);
  const formatted = formatPublicId(publicId);
  const isSpecialId = forceGlow || spec.id !== 'default' || isNonRandomPublicId(publicId);

  const handleTap = () => {
    setBursting(true);
    window.setTimeout(() => setBursting(false), 540);
    onClick?.();
  };

  if (bare) {
    const bareSizeClass =
      size === 'xs'
        ? 'text-[11px] gap-1'
        : size === 'md'
          ? 'text-[14.5px] gap-1.5'
          : 'text-[13px] gap-1.5';

    const bareContent = (
      <>
        <span className="font-bold text-[0.82em] text-[#6B7080] dark:text-[#8E8E9B] tracking-wide">
          ID
        </span>
        <span className="relative inline-flex items-center isolate">
          <span aria-hidden="true" className="public-id-bare-halo" />
          <span
            dir="ltr"
            className="public-id-glow-digits relative z-[1] font-mono font-black tabular-nums tracking-[0.07em]"
          >
            {formatted}
          </span>
        </span>
        {showCopy && (
          <Copy
            className={`text-[#6B7080] dark:text-[#8E8E9B] group-hover:text-[#0D9488] dark:group-hover:text-[#2DD4BF] transition-colors shrink-0 ${
              size === 'xs' ? 'w-3 h-3' : 'w-3.5 h-3.5'
            }`}
          />
        )}
      </>
    );

    const bareClasses = `public-id-bare public-id-badge--${spec.id} group inline-flex items-center bg-transparent border-0 shadow-none p-0 transition-transform active:scale-[0.97] ${bareSizeClass} ${
      onClick ? 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2DD4BF]/60 rounded' : ''
    } ${className}`;

    if (onClick) {
      return (
        <button
          type="button"
          id={id}
          onClick={handleTap}
          title={`نسخ المعرّف: ${formatted}`}
          className={bareClasses}
        >
          {bareContent}
        </button>
      );
    }

    return (
      <span id={id} className={bareClasses}>
        {bareContent}
      </span>
    );
  }

  if (isSpecialId) {
    const plaqueSizeClass =
      size === 'xs'
        ? 'gap-1.5 ps-1 pe-2 py-[2px]'
        : size === 'md'
          ? 'gap-2.5 ps-1.5 pe-3 py-[4px]'
          : 'gap-2 ps-1 pe-2.5 py-[3px]';

    const chipSizeClass =
      size === 'xs'
        ? 'h-[16px] px-1.5 text-[9px] rounded-full'
        : size === 'md'
          ? 'h-[24px] px-2.5 text-[11px] rounded-full'
          : 'h-[20px] px-2 text-[10px] rounded-full';

    const digitSizeClass =
      size === 'xs'
        ? 'text-[11px] tracking-[0.06em]'
        : size === 'md'
          ? 'text-[16px] sm:text-[17px] tracking-[0.08em]'
          : 'text-[13px] tracking-[0.07em]';

    const glowContent = (
      <>
        <span aria-hidden="true" className="public-id-glow-glass" />
        {size !== 'xs' && (
          <svg
            aria-hidden="true"
            viewBox="0 0 12 12"
            fill="currentColor"
            className={`public-id-glow-sparkle ${
              size === 'md' ? 'w-3 h-3 -top-1.5 -right-1' : 'w-2.5 h-2.5 -top-1 -right-0.5'
            }`}
          >
            <path d="M6 0L7.45 4.55L12 6L7.45 7.45L6 12L4.55 7.45L0 6L4.55 4.55L6 0Z" />
          </svg>
        )}
        {size === 'md' && (
          <svg
            aria-hidden="true"
            viewBox="0 0 12 12"
            fill="currentColor"
            className="public-id-glow-sparkle public-id-glow-sparkle--b w-2.5 h-2.5 -bottom-1 left-2.5"
          >
            <path d="M6 0L7.45 4.55L12 6L7.45 7.45L6 12L4.55 7.45L0 6L4.55 4.55L6 0Z" />
          </svg>
        )}
        <span className={`public-id-glow-chip ${chipSizeClass} shrink-0`}>ID</span>
        <span
          dir="ltr"
          className={`public-id-glow-digits font-mono font-black tabular-nums ${digitSizeClass}`}
        >
          {formatted}
        </span>
        {showCopy && (
          <Copy
            className={`relative z-[1] text-white/80 opacity-85 shrink-0 ${
              size === 'md' ? 'w-3.5 h-3.5' : 'w-3 h-3'
            }`}
          />
        )}
      </>
    );

    const glowClasses = `public-id-glow public-id-badge--${spec.id} ${plaqueSizeClass} ${
      bursting ? 'public-id-glow--burst' : ''
    } ${onClick ? 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2DD4BF]/60' : ''} ${className}`;

    if (onClick) {
      return (
        <button
          type="button"
          id={id}
          onClick={handleTap}
          title={`نسخ المعرّف المميز: ${formatted}`}
          className={glowClasses}
        >
          {glowContent}
        </button>
      );
    }

    return (
      <span id={id} className={glowClasses}>
        {glowContent}
      </span>
    );
  }

  const sizeClass =
    size === 'xs'
      ? 'px-2 py-0.5 text-[10px]'
      : size === 'md'
        ? 'px-3 py-1 text-[12px]'
        : 'px-2.5 py-0.5 text-[11px]';

  const interactiveClass = onClick
    ? 'public-id-badge--interactive cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2DD4BF]/60'
    : 'public-id-badge--interactive';

  const content = (
    <>
      <span className="public-id-badge-prefix">ID</span>
      <span dir="ltr" className="font-mono font-extrabold tabular-nums tracking-wider">
        {formatted}
      </span>
      {showCopy && <Copy className="w-3 h-3 opacity-75 shrink-0" />}
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        id={id}
        onClick={handleTap}
        title={`نسخ المعرّف: ${formatted}`}
        className={`public-id-badge public-id-badge--${spec.id} ${interactiveClass} ${sizeClass} ${className}`}
      >
        {content}
      </button>
    );
  }

  return (
    <span
      id={id}
      className={`public-id-badge public-id-badge--${spec.id} ${interactiveClass} ${sizeClass} ${className}`}
    >
      {content}
    </span>
  );
};

const StaffCrestEmblem: React.FC<{
  icon: 'crown' | 'shield_crown' | 'shield_check' | 'star_shield' | 'headset' | 'sparkles';
  accent: string;
  secondary: string;
  className?: string;
}> = ({ icon, accent, secondary, className = 'w-6 h-6' }) => {
  if (icon === 'crown') {
    return (
      <svg viewBox="0 0 32 32" aria-hidden="true" className={className} fill="none">
        <path
          d="M4 21.5L2.5 11L9.5 15.5L16 6.5L22.5 15.5L29.5 11L28 21.5H4Z"
          fill={accent}
          stroke={secondary}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path d="M9.5 15.5L16 9L22.5 15.5L16 20L9.5 15.5Z" fill="#FFFFFF" fillOpacity="0.42" />
        <rect x="4.5" y="21.5" width="23" height="3.2" rx="1.6" fill="#FFF8DC" stroke={secondary} strokeWidth="1.2" />
        <circle cx="16" cy="5.5" r="2" fill="#FFFFFF" />
        <circle cx="2.8" cy="10.2" r="1.5" fill="#FFF6CF" />
        <circle cx="29.2" cy="10.2" r="1.5" fill="#FFF6CF" />
        <circle cx="16" cy="16" r="1.9" fill={secondary} stroke="#FFFFFF" strokeWidth="0.9" />
      </svg>
    );
  }
  if (icon === 'shield_crown') {
    return (
      <svg viewBox="0 0 32 32" aria-hidden="true" className={className} fill="none">
        <path
          d="M16 3L26.5 7.5V15.5C26.5 22.1 21.9 26.8 16 29C10.1 26.8 5.5 22.1 5.5 15.5V7.5L16 3Z"
          fill={secondary}
          stroke={accent}
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path
          d="M16 5.4L24.2 8.9V15.2C24.2 20.5 20.6 24.4 16 26.3C11.4 24.4 7.8 20.5 7.8 15.2V8.9L16 5.4Z"
          fill="#000000"
          fillOpacity="0.28"
          stroke="#FFFFFF"
          strokeOpacity="0.25"
          strokeWidth="0.8"
        />
        <path
          d="M10.5 18.8L9.6 12.6L13.1 15L16 10.6L18.9 15L22.4 12.6L21.5 18.8H10.5Z"
          fill={accent}
        />
        <rect x="11" y="18.6" width="10" height="1.8" rx="0.9" fill="#FFF2D0" />
      </svg>
    );
  }
  if (icon === 'shield_check') {
    return (
      <svg viewBox="0 0 32 32" aria-hidden="true" className={className} fill="none">
        <path
          d="M16 3L26.5 7.5V15.5C26.5 22.1 21.9 26.8 16 29C10.1 26.8 5.5 22.1 5.5 15.5V7.5L16 3Z"
          fill={secondary}
          stroke={accent}
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path
          d="M11.2 16.2L14.6 19.6L21.2 12.6"
          stroke="#FFFFFF"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="16" cy="7.4" r="1.3" fill={accent} />
      </svg>
    );
  }
  if (icon === 'star_shield') {
    return (
      <svg viewBox="0 0 32 32" aria-hidden="true" className={className} fill="none">
        <path
          d="M16 3L26.5 7.5V15.5C26.5 22.1 21.9 26.8 16 29C10.1 26.8 5.5 22.1 5.5 15.5V7.5L16 3Z"
          fill={secondary}
          stroke={accent}
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path
          d="M16 9.5L18.1 13.8L22.8 14.5L19.4 17.8L20.2 22.4L16 20.2L11.8 22.4L12.6 17.8L9.2 14.5L13.9 13.8L16 9.5Z"
          fill={accent}
        />
      </svg>
    );
  }
  if (icon === 'headset') {
    return (
      <svg viewBox="0 0 32 32" aria-hidden="true" className={className} fill="none">
        <path
          d="M7.5 16.5V15C7.5 10.3 11.3 6.5 16 6.5C20.7 6.5 24.5 10.3 24.5 15V16.5"
          stroke={accent}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <rect x="5.5" y="15" width="4.6" height="8" rx="2.3" fill={accent} stroke={secondary} strokeWidth="1.1" />
        <rect x="21.9" y="15" width="4.6" height="8" rx="2.3" fill={accent} stroke={secondary} strokeWidth="1.1" />
        <path d="M24 22.5C24 25 21.5 26 18 26H16" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="15" cy="26" r="1.6" fill="#FFFFFF" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={className} fill="none">
      <path
        d="M16 4L18.8 12.6L27.5 15.5L18.8 18.4L16 27L13.2 18.4L4.5 15.5L13.2 12.6L16 4Z"
        fill={accent}
        stroke="#FFFFFF"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <circle cx="24.5" cy="7.5" r="1.9" fill="#FDE68A" />
      <circle cx="7.5" cy="23.5" r="1.4" fill="#FFFFFF" fillOpacity="0.9" />
    </svg>
  );
};

export const StaffProfileBanner: React.FC<{
  badgeId?: string | null;
  customTitle?: string | null;
  variant?: 'banner' | 'compact' | 'pill';
  className?: string;
}> = React.memo(({ badgeId, customTitle, variant = 'banner', className = '' }) => {
  const spec = resolveStaffBadge(badgeId, customTitle);
  if (!spec) return null;

  const isSovereign = spec.id === 'founder' || spec.id === 'director';

  if (variant === 'pill') {
    return (
      <span
        className={`relative inline-flex shrink-0 items-center justify-center rounded-full p-[1px] overflow-hidden select-none ${className}`}
        style={{
          background: spec.borderCss,
          boxShadow: `0 0 8px ${spec.accentHex}4d, 0 1px 4px rgba(0,0,0,0.45)`,
        }}
        title={spec.displayTitle}
      >
        <span
          className="relative inline-flex items-center gap-1 rounded-full px-2 py-[1.5px] text-[9.5px] font-black leading-tight whitespace-nowrap overflow-hidden"
          style={{
            background: spec.bgCss,
            color: spec.textHex,
          }}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 staff-banner-texture opacity-70"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -inset-y-1 left-0 w-6 staff-banner-sheen"
            style={{
              background: `linear-gradient(90deg, transparent, ${spec.accentHex}66, rgba(255,255,255,0.65), transparent)`,
            }}
          />
          <StaffCrestEmblem
            icon={spec.icon}
            accent={spec.accentHex}
            secondary={spec.secondaryHex}
            className="w-3 h-3 relative z-10 shrink-0"
          />
          <span
            className="relative z-10"
            style={{
              backgroundImage: spec.titleGradientCss,
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            {spec.displayTitle}
          </span>
        </span>
      </span>
    );
  }

  const isCompact = variant === 'compact';

  return (
    <div
      className={`relative inline-flex w-fit max-w-full rounded-full p-[1px] overflow-hidden select-none ${className}`}
      style={{
        background: spec.borderCss,
        boxShadow: isCompact
          ? `0 0 10px ${spec.accentHex}2E, 0 2px 8px rgba(0,0,0,0.45)`
          : `0 0 14px ${spec.accentHex}38, 0 3px 10px rgba(0,0,0,0.5)`,
      }}
      title={spec.subtitle}
    >
      <div
        className={`relative flex items-center gap-1.5 rounded-full overflow-hidden ${
          isCompact ? 'px-2 py-[3px]' : 'px-2.5 py-[3.5px]'
        }`}
        style={{ background: spec.bgCss }}
      >
        {/* Subtle engraved guilloche texture */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 staff-banner-texture opacity-75"
        />

        {/* Upper satin bevel sheen */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/[0.16] via-white/[0.04] to-transparent"
        />

        {/* Soft bottom metallic glint line */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-3 bottom-0 h-px opacity-50"
          style={{
            background: `linear-gradient(90deg, transparent, ${spec.accentHex}, transparent)`,
          }}
        />

        {/* Silky sweeping diagonal sheen */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-y-2 left-0 w-10 staff-banner-sheen"
          style={{
            background: `linear-gradient(90deg, transparent, ${spec.accentHex}55, rgba(255,255,255,0.62), transparent)`,
          }}
        />

        {/* Tiny jewel micro-glint for top ranks */}
        {isSovereign && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-[3px] left-[24%] w-[3px] h-[3px] rotate-45 rounded-[0.5px] staff-banner-glint"
            style={{
              backgroundColor: '#FFFFFF',
              boxShadow: `0 0 5px ${spec.accentHex}`,
            }}
          />
        )}

        {/* Bare refined crest emblem */}
        <StaffCrestEmblem
          icon={spec.icon}
          accent={spec.accentHex}
          secondary={spec.secondaryHex}
          className={`relative z-10 shrink-0 room-vip-crown-pulse ${
            isCompact ? 'w-3.5 h-3.5' : 'w-4 h-4'
          }`}
        />

        {/* Crisp metallic title */}
        <span
          className={`relative z-10 font-black leading-none whitespace-nowrap tracking-[0.01em] ${
            isCompact ? 'text-[10px]' : 'text-[10.5px]'
          }`}
          style={{
            backgroundImage: spec.titleGradientCss,
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            filter: 'drop-shadow(0 1px 3px rgba(0,0,0,0.7))',
          }}
        >
          {spec.displayTitle}
        </span>

        {/* Micro verified accent mark */}
        <CheckCircle2
          className={`relative z-10 shrink-0 ${isCompact ? 'w-2.5 h-2.5' : 'w-3 h-3'}`}
          style={{
            color: spec.accentHex,
            filter: `drop-shadow(0 0 4px ${spec.accentHex}88)`,
          }}
        />
      </div>
    </div>
  );
});


