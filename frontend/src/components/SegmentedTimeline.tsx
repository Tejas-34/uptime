import React from 'react';
import { CheckResult } from '@/lib/api';

export interface SegmentedTimelineProps {
  checks?: CheckResult[];
  uptimePercentage?: number;
  totalSegments?: number;
}

export const SegmentedTimeline: React.FC<SegmentedTimelineProps> = ({
  checks = [],
  uptimePercentage,
  totalSegments = 30,
}) => {
  // Sort checks oldest to newest (latest is on right)
  const sortedChecks = [...checks]
    .sort((a, b) => new Date(a.checkedAt).getTime() - new Date(b.checkedAt).getTime())
    .slice(-totalSegments);

  // Fill up to totalSegments with neutral/empty if less than 30 checks exist
  const emptyCount = Math.max(0, totalSegments - sortedChecks.length);
  const emptySegments = Array.from({ length: emptyCount }, (_, i) => ({
    id: `empty-${i}`,
    status: 'INACTIVE',
  }));

  const segments = [...emptySegments, ...sortedChecks];

  // Calculate uptime if not explicitly provided
  let displayUptime = uptimePercentage;
  if (displayUptime === undefined && sortedChecks.length > 0) {
    const upCount = sortedChecks.filter((c) => c.status === 'UP').length;
    displayUptime = Math.round((upCount / sortedChecks.length) * 10000) / 100;
  }

  return (
    <div className="w-full">
      <div className="flex items-center justify-between text-xs text-neutral-400 mb-2 font-medium">
        <span>30 checks ago</span>
        <span
          className={
            displayUptime !== undefined && displayUptime < 95
              ? 'text-rose-400 font-semibold'
              : 'text-emerald-400 font-semibold'
          }
        >
          {displayUptime !== undefined ? `${displayUptime.toFixed(2)}% uptime` : '--% uptime'}
        </span>
        <span>Latest</span>
      </div>
      <div className="flex items-center gap-1.5 h-6">
        {segments.map((seg, idx) => {
          let bgClass = 'bg-neutral-800/90';
          let title = 'No data recorded';

          if ('checkedAt' in seg) {
            const check = seg as CheckResult;
            const timeStr = new Date(check.checkedAt).toLocaleTimeString();
            title = `${check.status} (${check.responseTimeMs ?? 0} ms) at ${timeStr}`;
            if (check.status === 'UP') {
              bgClass = 'bg-emerald-500/80 hover:bg-emerald-400';
            } else if (check.status === 'DOWN') {
              bgClass = 'bg-rose-500/80 hover:bg-rose-400';
            }
          }

          return (
            <div
              key={'id' in seg ? seg.id : idx}
              title={title}
              className={`flex-1 h-full rounded-[2px] transition-colors cursor-pointer ${bgClass}`}
            />
          );
        })}
      </div>
    </div>
  );
};

export default SegmentedTimeline;
