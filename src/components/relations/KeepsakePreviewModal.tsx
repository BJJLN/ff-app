import React, { useEffect, useState } from 'react';
import { Check, Sparkles, X } from 'lucide-react';
import {
  KeepsakeDefinition,
  formatNum,
  keepsakeEvolutionTier,
} from '../../types/app';
import { KeepsakeArtwork } from './KeepsakeArtwork';

const PREVIEW_TIERS: Array<{ level: number; label: string; badge: string }> = [
  { level: 1, label: 'البداية', badge: 'L1' },
  { level: 5, label: 'التلألؤ', badge: 'L5' },
  { level: 15, label: 'الذهبي', badge: 'L15' },
  { level: 30, label: 'الملكي', badge: 'L30' },
  { level: 60, label: 'الخلود', badge: 'L60' },
];

const CATEGORY_LABELS: Record<KeepsakeDefinition['category'], string> = {
  bag: 'حقيبة فاخرة',
  flower: 'زهرة رمزية',
  ring: 'خاتم مرصع',
  watch: 'ساعة ملكية',
};

export const KeepsakePreviewModal: React.FC<{
  keepsake: KeepsakeDefinition | null;
  initialLevel?: number;
  owned?: boolean;
  busy?: boolean;
  onBuy?: (ks: KeepsakeDefinition) => void;
  onClose: () => void;
}> = ({
  keepsake,
  initialLevel = 15,
  owned = false,
  busy = false,
  onBuy,
  onClose,
}) => {
  const [previewLevel, setPreviewLevel] = useState<number>(initialLevel);
  const [tapCount, setTapCount] = useState(0);

  useEffect(() => {
    if (!keepsake) return;
    setPreviewLevel(initialLevel);
    setTapCount(0);
  }, [keepsake, initialLevel]);

  if (!keepsake) return null;

  const evo = keepsakeEvolutionTier(previewLevel);

  return (
    <div
      role="dialog"
      aria-label={`معاينة تذكار ${keepsake.name}`}
      onClick={onClose}
      className="dark fixed inset-0 z-[130] obsidian-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4 animate-[fadeIn_0.18s_ease-out]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full sm:max-w-md rounded-t-[28px] sm:rounded-[28px] obsidian-sheet-surface overflow-hidden animate-[sheetSlideUp_0.22s_cubic-bezier(0.16,1,0.3,1)] pb-[env(safe-area-inset-bottom)]"
      >
        {/* Top Ambient Royal Glow Stage */}
        <div
          className="relative pt-5 pb-6 px-5 flex flex-col items-center overflow-hidden"
          style={{
            background: `radial-gradient(ellipse 85% 75% at 50% 44%, ${keepsake.accentHex}2A 0%, ${evo.auraHex}1A 38%, #090A14 78%, #06060B 100%)`,
          }}
        >
          {/* Close button */}
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق المعاينة"
            className="absolute top-3.5 left-3.5 z-20 w-10 h-10 rounded-2xl obsidian-close-btn flex items-center justify-center cursor-pointer active:scale-95"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Subtle category + grade eyebrow */}
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#B8BCCB] mb-2">
            <span>{CATEGORY_LABELS[keepsake.category]}</span>
            <span aria-hidden="true" className="text-white/25">·</span>
            <span style={{ color: keepsake.accentHex }}>الفئة {keepsake.grade}</span>
          </div>

          {/* Giant 3D Interactive Keepsake Pedestal */}
          <div className="relative py-2 flex items-center justify-center">
            <KeepsakeArtwork
              keepsake={keepsake}
              level={previewLevel}
              size="xl"
              interactive
              floating
              onTapBurst={() => setTapCount((c) => c + 1)}
            />
          </div>

          {/* Subtle pedestal floor ellipse */}
          <div
            aria-hidden="true"
            className="w-40 h-3 rounded-full -mt-3 blur-sm"
            style={{
              background: `radial-gradient(ellipse, ${evo.auraHex}66 0%, transparent 72%)`,
            }}
          />

          <p className="mt-3 text-[11px] font-semibold text-[#9498AC] inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" style={{ color: evo.auraHex }} />
            <span>
              {tapCount > 0
                ? 'حرّك إصبعك لتدوير التذكار أو اضغط للمزيد من البريق'
                : 'اضغط على التذكار للتفاعل أو حرّكه لاكتشاف اللمعان'}
            </span>
          </p>
        </div>

        {/* Details & Evolution Preview Controls */}
        <div className="px-5 pt-4 pb-5 space-y-4 bg-[#13131C] border-t border-white/[0.06]">
          <div className="text-center space-y-1">
            <h3 className="text-[18px] font-extrabold text-[#F3F5FA]">
              {keepsake.name}
            </h3>
            <p className="text-[12.5px] text-[#9498AC] leading-relaxed">
              {keepsake.description}
            </p>
          </div>

          {/* Interactive Evolution Tier Preview Selector */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11.5px]">
              <span className="font-bold text-[#B8BCCB]">معاينة التطور حسب المستوى</span>
              <span className="font-bold" style={{ color: evo.auraHex }}>
                {evo.title}
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1.5 p-1 rounded-2xl bg-[#0B0B12] border border-white/[0.06]">
              {PREVIEW_TIERS.map((tier) => {
                const active =
                  tier.level === 60
                    ? previewLevel >= 60
                    : tier.level === 30
                      ? previewLevel >= 30 && previewLevel < 60
                      : tier.level === 15
                        ? previewLevel >= 15 && previewLevel < 30
                        : tier.level === 5
                          ? previewLevel >= 5 && previewLevel < 15
                          : previewLevel < 5;
                return (
                  <button
                    key={tier.badge}
                    type="button"
                    onClick={() => setPreviewLevel(tier.level)}
                    className={`min-h-[38px] rounded-xl text-center transition-all cursor-pointer flex flex-col items-center justify-center leading-tight ${
                      active
                        ? 'bg-[#1D1D2C] text-white border border-white/[0.14]'
                        : 'text-[#7F8499] hover:text-[#D5D9E6] border border-transparent'
                    }`}
                  >
                    <span className="text-[11px] font-extrabold tabular-nums">{tier.badge}</span>
                    <span className="text-[9.5px] font-medium opacity-80">{tier.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Primary Action */}
          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[46px] px-5 rounded-2xl bg-white/[0.06] hover:bg-white/[0.1] text-[#D8DCE8] text-[13px] font-bold cursor-pointer transition-colors"
            >
              إغلاق
            </button>

            {owned ? (
              <div className="flex-1 min-h-[46px] rounded-2xl bg-[#2DD4BF]/12 border border-[#2DD4BF]/35 text-[#2DD4BF] text-[13px] font-extrabold inline-flex items-center justify-center gap-1.5">
                <Check className="w-4 h-4" />
                <span>تذكار مملوك في حسابك</span>
              </div>
            ) : onBuy && keepsake.price > 0 ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => onBuy(keepsake)}
                className="flex-1 min-h-[46px] rounded-2xl bg-[#2DD4BF] hover:bg-[#5EEAD4] text-[#07211E] text-[13.5px] font-extrabold tabular-nums cursor-pointer active:scale-[0.98] transition-all disabled:opacity-50"
              >
                {busy ? 'جاري الشراء...' : `شراء (${formatNum(keepsake.price)} عملة)`}
              </button>
            ) : (
              <div className="flex-1 min-h-[46px] rounded-2xl bg-[#F5B82E]/12 border border-[#F5B82E]/30 text-[#F5DE9A] text-[13px] font-extrabold inline-flex items-center justify-center">
                {keepsake.isStarter ? 'التذكار الافتراضي المجاني' : `${formatNum(keepsake.price)} عملة`}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
