import { cn } from './utils';

const pulseVariants = {
  card: 'h-48 w-full rounded-xl',
  text: 'h-4 w-full rounded',
  textShort: 'h-4 w-2/3 rounded',
  avatar: 'h-10 w-10 rounded-full',
  icon: 'h-12 w-12 rounded-lg',
  button: 'h-10 w-24 rounded-md',
};

interface LoadingSkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: keyof typeof pulseVariants;
  count?: number;
}

function LoadingSkeleton({ variant = 'text', count = 1, className, ...props }: LoadingSkeletonProps) {
  const baseClass = pulseVariants[variant] ?? pulseVariants.text;

  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className={cn('animate-pulse bg-muted', baseClass, className)}
          {...props}
        />
      ))}
    </>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6 p-6">
      <div className="grid gap-4 md:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <LoadingSkeleton key={i} variant="card" />
        ))}
      </div>
      <LoadingSkeleton variant="card" className="h-64" />
    </div>
  );
}

function LessonSkeleton() {
  return (
    <div className="space-y-4 p-6">
      <LoadingSkeleton variant="textShort" className="h-8" />
      <LoadingSkeleton variant="card" className="h-64" />
      <LoadingSkeleton variant="text" count={5} />
    </div>
  );
}

export { LoadingSkeleton, DashboardSkeleton, LessonSkeleton };
