import Link from 'next/link';
import { cn } from './utils';
import { Badge } from './badge';
import { Pin, PinOff } from 'lucide-react';

interface SpaceCardProps {
  id: string;
  title: string;
  goal: string;
  progressPercent: number;
  moduleCount: number;
  lastActivity?: string;
  difficulty?: string;
  isPinned?: boolean;
  onTogglePin?: (id: string) => void;
  className?: string;
}

function SpaceCard({
  id,
  title,
  goal,
  progressPercent,
  moduleCount,
  lastActivity,
  difficulty,
  isPinned,
  onTogglePin,
  className,
}: SpaceCardProps) {
  return (
    <div className={cn('group relative', className)}>
      <Link
        href={`/spaces/${id}`}
        className={cn(
          'block rounded-xl border bg-card p-5 transition-all hover:shadow-lg hover:border-primary/50',
          isPinned && 'border-amber-500/30 bg-amber-500/5',
        )}
      >
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold truncate">{title}</h3>
            <p className="mt-0.5 text-sm text-muted-foreground line-clamp-2">{goal}</p>
          </div>
          {difficulty && (
            <Badge variant="outline" className="ml-2 shrink-0 capitalize">
              {difficulty.toLowerCase()}
            </Badge>
          )}
        </div>

        <div className="mt-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{moduleCount} modules</span>
            <span>{Math.round(progressPercent)}% complete</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all duration-500"
              style={{ width: `${Math.min(progressPercent, 100)}%` }}
            />
          </div>
        </div>

        {lastActivity && (
          <p className="mt-3 text-xs text-muted-foreground">
            Last activity: {new Date(lastActivity).toLocaleDateString()}
          </p>
        )}
      </Link>

      {onTogglePin && (
        <button
          onClick={(e) => { e.preventDefault(); onTogglePin(id); }}
          className={cn(
            'absolute top-2 right-2 p-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-all hover:bg-accent',
            isPinned && 'opacity-100 text-amber-500',
          )}
          title={isPinned ? 'Unpin' : 'Pin to top'}
        >
          {isPinned ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}
        </button>
      )}
    </div>
  );
}

export { SpaceCard };
