import React from 'react';

export interface HealthGaugeProps {
  score: number; // 0 to 100
  label?: string; // Optional custom label, e.g. "Degraded", "Healthy", "Critical"
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

export const HealthGauge: React.FC<HealthGaugeProps> = ({
  score,
  label,
  size = 'md',
  showLabel = true,
}) => {
  const normalizedScore = Math.max(0, Math.min(100, Math.round(score)));

  // Determine status color and default label
  let statusColor = '#22c55e'; // Green
  let defaultLabel = 'Healthy';

  if (normalizedScore < 70) {
    statusColor = '#f43f5e'; // Red
    defaultLabel = 'Critical';
  } else if (normalizedScore < 90) {
    statusColor = '#f59e0b'; // Amber
    defaultLabel = 'Degraded';
  }

  const displayLabel = label || defaultLabel;

  // Arc calculations:
  // Semi-circle: radius = 80, center = (100, 100)
  // Arc length = PI * 80 = ~251.327
  const arcLength = Math.PI * 80;
  const dashOffset = arcLength * (1 - normalizedScore / 100);

  const dimensions = {
    sm: { w: 'w-36', h: 'h-20', text: 'text-2xl', labelText: 'text-[10px]' },
    md: { w: 'w-48', h: 'h-28', text: 'text-3xl', labelText: 'text-xs' },
    lg: { w: 'w-56', h: 'h-32', text: 'text-4xl', labelText: 'text-sm' },
  }[size];

  return (
    <div className={`relative ${dimensions.w} ${dimensions.h} flex items-end justify-center select-none`}>
      <svg className="w-full h-full" viewBox="0 0 200 115">
        {/* Background track arc */}
        <path
          d="M 20 100 A 80 80 0 0 1 180 100"
          fill="none"
          stroke="#21262d"
          strokeWidth="16"
          strokeLinecap="round"
        />
        {/* Filled score arc */}
        <path
          d="M 20 100 A 80 80 0 0 1 180 100"
          fill="none"
          stroke={statusColor}
          strokeWidth="16"
          strokeLinecap="round"
          strokeDasharray={arcLength}
          strokeDashoffset={dashOffset}
          style={{ transition: 'stroke-dashoffset 0.8s ease-in-out, stroke 0.4s ease' }}
        />
      </svg>
      {/* Central Score and Label */}
      <div className="absolute inset-0 flex flex-col items-center justify-end pb-1 pointer-events-none">
        <span className={`${dimensions.text} font-extrabold tracking-tight text-white leading-none`}>
          {normalizedScore}
        </span>
        {showLabel && (
          <span
            className={`${dimensions.labelText} font-medium mt-1`}
            style={{ color: statusColor }}
          >
            {displayLabel}
          </span>
        )}
      </div>
    </div>
  );
};

export default HealthGauge;
