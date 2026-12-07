import type { HTMLAttributes } from 'react';

export function Skeleton({ className = '', ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`animate-pulse rounded-xl bg-slate-300/40 dark:bg-slate-700/40 ${className}`}
      aria-hidden="true"
      {...props}
    />
  );
}
