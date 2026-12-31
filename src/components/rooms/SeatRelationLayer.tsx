import React, { useLayoutEffect, useState } from 'react';
import { Relationship, RelationType, relationTypeSpec } from '../../types/app';
import { SeatRelationBeam } from './SeatRelationBeam';

export interface SeatRelationBadge {
  accentHex: string;
  beamDeep: string;
  beamGlow: string;
  level: number;
  symbol?: string;
  label?: string;
  relationType?: string;
  relationship?: Relationship;
}

export interface SeatRelationLink {
  id: string;
  rel: Relationship;
  seatA: number;
  seatB: number;
  speaking: boolean;
  level: number;
}

interface SeatRelationLayerProps {
  containerRef: React.RefObject<HTMLElement | null>;
  links: SeatRelationLink[];
  onSelectRelation?: (rel: Relationship) => void;
}

const TAP_SPARKS = [
  { tx: '-20px', ty: '-14px', size: 4.5 },
  { tx: '20px', ty: '-14px', size: 4.5 },
  { tx: '0px', ty: '-22px', size: 5.5 },
  { tx: '-22px', ty: '10px', size: 3.5 },
  { tx: '22px', ty: '10px', size: 3.5 },
  { tx: '0px', ty: '18px', size: 4 },
] as const;

export const SeatRelationLayer: React.FC<SeatRelationLayerProps> = ({
  containerRef,
  links,
  onSelectRelation,
}) => {
  const [coords, setCoords] = useState<
    Array<{
      id: string;
      rel: Relationship;
      relationType: RelationType;
      midX: number;
      midY: number;
      beamWidth: number;
      touchWidth: number;
      level: number;
      speaking: boolean;
    }>
  >([]);
  const [burstMap, setBurstMap] = useState<Record<string, number>>({});

  const dependencyKey = links
    .map((l) => `${l.id}:${l.seatA}:${l.seatB}:${l.speaking}:${l.level}`)
    .join('|');

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) {
      setCoords((prev) => (prev.length === 0 ? prev : []));
      return;
    }

    const updateCoords = () => {
      const containerRect = container.getBoundingClientRect();
      const newCoords = links
        .map((link) => {
          const elA = container.querySelector(`[data-seat-avatar="${link.seatA}"]`);
          const elB = container.querySelector(`[data-seat-avatar="${link.seatB}"]`);
          if (!elA || !elB) return null;

          const rectA = elA.getBoundingClientRect();
          const rectB = elB.getBoundingClientRect();

          const leftRect = rectA.left <= rectB.left ? rectA : rectB;
          const rightRect = rectA.left <= rectB.left ? rectB : rectA;

          const y1 = rectA.top + rectA.height / 2 - containerRect.top;
          const y2 = rectB.top + rectB.height / 2 - containerRect.top;
          const dy = Math.abs(y2 - y1);
          const minHeight = Math.min(rectA.height, rectB.height);
          const edgeGap = rightRect.left - leftRect.right;

          // Only render horizontally aligned same-row adjacent pairs with positive clear space
          if (edgeGap < 10 || dy > minHeight * 0.35) return null;

          const midX = (leftRect.right + rightRect.left) / 2 - containerRect.left;
          const midY = (y1 + y2) / 2;
          // Exact symmetrical rim-to-rim span kissing both avatar borders cleanly
          const beamWidth = Math.max(26, Math.round(edgeGap + 2));
          const touchWidth = Math.min(Math.max(32, Math.round(edgeGap + 4)), 54);

          return {
            id: link.id,
            rel: link.rel,
            relationType: link.rel.relationType,
            midX,
            midY,
            beamWidth,
            touchWidth,
            level: link.level,
            speaking: link.speaking,
          };
        })
        .filter((item): item is NonNullable<typeof item> => item !== null);

      setCoords((prev) => {
        if (
          prev.length === newCoords.length &&
          prev.every((p, idx) => {
            const n = newCoords[idx];
            return (
              p.id === n.id &&
              p.relationType === n.relationType &&
              p.midX === n.midX &&
              p.midY === n.midY &&
              p.beamWidth === n.beamWidth &&
              p.touchWidth === n.touchWidth &&
              p.level === n.level &&
              p.speaking === n.speaking
            );
          })
        ) {
          return prev;
        }
        return newCoords;
      });
    };

    let scheduledRaf = 0;
    const scheduleUpdate = () => {
      if (scheduledRaf) return;
      scheduledRaf = window.requestAnimationFrame(() => {
        scheduledRaf = 0;
        updateCoords();
      });
    };

    updateCoords();
    const rafId = window.requestAnimationFrame(updateCoords);

    const resizeObserver = new ResizeObserver(() => {
      scheduleUpdate();
    });
    resizeObserver.observe(container);

    window.addEventListener('resize', scheduleUpdate);

    return () => {
      window.cancelAnimationFrame(rafId);
      if (scheduledRaf) window.cancelAnimationFrame(scheduledRaf);
      resizeObserver.disconnect();
      window.removeEventListener('resize', scheduleUpdate);
    };
  }, [containerRef, dependencyKey]);

  const handleLinkTap = (id: string, rel: Relationship) => {
    try {
      navigator.vibrate?.(12);
    } catch {
      // ignore haptic unsupported devices
    }
    setBurstMap((prev) => ({ ...prev, [id]: (prev[id] || 0) + 1 }));
    onSelectRelation?.(rel);
  };

  if (coords.length === 0) return null;

  return (
    <div className="absolute inset-0 w-full h-full pointer-events-none z-[22] overflow-visible">
      {coords.map((item) => {
        const spec = relationTypeSpec(item.relationType);
        const burstKey = burstMap[item.id] || 0;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => handleLinkTap(item.id, item.rel)}
            title={`${spec.label} · مستوى ${item.level}`}
            aria-label={`عرض تفاصيل علاقة ${spec.label} مستوى ${item.level}`}
            className="pointer-events-auto absolute flex items-center justify-center rounded-full cursor-pointer transition-transform duration-150 ease-out hover:scale-[1.12] active:scale-[0.9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 bg-transparent"
            style={{
              left: `${item.midX}px`,
              top: `${item.midY}px`,
              transform: 'translate(-50%, -50%)',
              minWidth: `${item.touchWidth}px`,
              height: '40px',
            }}
          >
            {/* Interactive tap ripple & sparkle burst */}
            {burstKey > 0 && (
              <span
                key={`burst-${burstKey}`}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-visible"
              >
                <span
                  className="absolute left-1/2 top-1/2 h-8 w-8 rounded-full border-2"
                  style={{
                    borderColor: spec.beamHighlight,
                    boxShadow: `0 0 12px ${spec.beamGlow}`,
                    animation: 'ksRippleExpand 480ms cubic-bezier(0.16,1,0.3,1) forwards',
                  }}
                />
                {TAP_SPARKS.map((sp, idx) => (
                  <span
                    key={idx}
                    className="absolute left-1/2 top-1/2 rounded-full"
                    style={
                      {
                        width: `${sp.size}px`,
                        height: `${sp.size}px`,
                        background: idx % 2 === 0 ? '#FFFFFF' : spec.beamHighlight,
                        boxShadow: `0 0 6px ${spec.accentHex}`,
                        '--ks-tx': sp.tx,
                        '--ks-ty': sp.ty,
                        animation: `ksBurstOut 520ms cubic-bezier(0.16,1,0.3,1) ${idx * 25}ms forwards`,
                      } as React.CSSProperties
                    }
                  />
                ))}
              </span>
            )}

            <SeatRelationBeam
              relationType={item.relationType}
              compact
              roomFit
              widthPx={item.beamWidth}
              level={item.level}
              speaking={item.speaking}
            />
          </button>
        );
      })}
    </div>
  );
};
