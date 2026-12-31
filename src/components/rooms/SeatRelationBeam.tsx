import React from 'react';
import { RelationType, relationTypeSpec } from '../../types/app';
import { RelationEmblemShapes } from '../relations/RelationEmblem';
import { RelationWaveBeam } from './RelationWaveBeam';

export { RelationEmblemShapes };

export const SeatRelationBeam: React.FC<{
  relationType: RelationType;
  compact?: boolean;
  roomFit?: boolean;
  widthPx?: number;
  level?: number;
  speaking?: boolean;
}> = ({
  relationType,
  compact = false,
  roomFit = false,
  widthPx,
  level,
  speaking = false,
}) => {
  const spec = relationTypeSpec(relationType);
  const resolvedWidth = roomFit
    ? Math.max(26, Math.round(widthPx || 44))
    : compact
      ? 96
      : 132;

  return (
    <div
      className={`relative flex items-center justify-center select-none overflow-visible ${
        roomFit ? 'h-9' : compact ? 'w-[80px] sm:w-[92px] h-8' : 'w-32 sm:w-36 h-11'
      }`}
      style={roomFit ? { width: `${resolvedWidth}px` } : undefined}
      role="img"
      aria-label={`رابطة ${spec.label}`}
    >
      <RelationWaveBeam
        relationType={relationType}
        width={resolvedWidth}
        compact={compact || roomFit}
        variant={roomFit ? 'room' : 'default'}
        level={level}
        speaking={speaking}
        className="w-full h-full"
      />
    </div>
  );
};
