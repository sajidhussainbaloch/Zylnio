import { Flame } from 'lucide-react';
import { cn } from './utils';

interface StreakBadgeProps {
  count: number;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

function StreakBadge({ count, size = 'md', className }: StreakBadgeProps) {
  const sizeClasses = {
    sm: 'gap-1 px-2 py-0.5 text-xs',
    md: 'gap-1.5 px-3 py-1 text-sm',
    lg: 'gap-2 px-4 py-2 text-lg',
  };

  const iconSizes = {
    sm: 14,
    md: 18,
    lg: 24,
  };

  return (
    <div
      className={cn(
        'inline-flex items-center rounded-full bg-orange-100 font-semibold text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
        sizeClasses[size],
        className,
      )}
    >
      <Flame
        size={iconSizes[size]}
        className="animate-pulse"
        style={{ animationDuration: '2s' }}
      />
      <span>{count}</span>
      <span className="opacity-70">day{count !== 1 ? 's' : ''}</span>
    </div>
  );
}

export { StreakBadge };
