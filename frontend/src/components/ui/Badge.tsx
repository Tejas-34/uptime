import React, { HTMLAttributes } from 'react';

export type BadgeVariant =
  | 'up'
  | 'down'
  | 'paused'
  | 'live'
  | 'critical'
  | 'degraded'
  | 'resolved'
  | 'ongoing'
  | 'delivered'
  | 'failed'
  | 'custom'
  | 'neutral';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  withDot?: boolean;
}

export const Badge: React.FC<BadgeProps> = ({
  variant = 'neutral',
  withDot = false,
  className = '',
  children,
  ...props
}) => {
  const variantStyles: Record<BadgeVariant, { container: string; dot: string }> = {
    up: {
      container: 'bg-[#0f2e1b] text-[#22c55e] border border-green-800/30',
      dot: 'bg-emerald-400',
    },
    live: {
      container: 'bg-[#0f2e1b] text-[#22c55e] border border-green-800/30',
      dot: 'bg-emerald-400',
    },
    resolved: {
      container: 'bg-emerald-950/80 text-emerald-400 border border-emerald-800/40',
      dot: 'bg-emerald-400',
    },
    delivered: {
      container: 'bg-emerald-950/60 text-emerald-400 border border-emerald-800/30',
      dot: 'bg-emerald-400',
    },
    down: {
      container: 'bg-rose-950/80 text-rose-400 border border-rose-800/40',
      dot: 'bg-rose-400',
    },
    critical: {
      container: 'bg-rose-950/80 text-rose-400 border border-rose-800/40',
      dot: 'bg-rose-400',
    },
    ongoing: {
      container: 'bg-rose-950/80 text-rose-300 border border-rose-800/40',
      dot: 'bg-rose-400',
    },
    failed: {
      container: 'bg-rose-950/70 text-rose-400 border border-rose-800/30',
      dot: 'bg-rose-400',
    },
    paused: {
      container: 'bg-amber-950/70 text-amber-400 border border-amber-800/40',
      dot: 'bg-amber-400',
    },
    degraded: {
      container: 'bg-amber-950/70 text-amber-300 border border-amber-800/40',
      dot: 'bg-amber-400',
    },
    custom: {
      container: 'bg-[#1e233d] text-blue-400 border border-blue-500/30',
      dot: 'bg-blue-400',
    },
    neutral: {
      container: 'bg-[#161b22] text-slate-400 border border-[#21262d]',
      dot: 'bg-slate-400',
    },
  };

  const style = variantStyles[variant] || variantStyles.neutral;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[11px] font-medium tracking-wide ${style.container} ${className}`}
      {...props}
    >
      {withDot && <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />}
      {children}
    </span>
  );
};

export default Badge;
