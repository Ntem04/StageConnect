import type { ReactNode } from 'react';

interface StatCardProps {
  label: string;
  value: number | string;
  accentColor?: 'amber' | 'slate' | 'blue' | 'emerald' | 'rose';
  icon?: ReactNode;
  onClick?: () => void;
}

const DOT_CLASSES: Record<NonNullable<StatCardProps['accentColor']>, string> = {
  amber: 'bg-amber-500',
  slate: 'bg-neutral-300 dark:bg-neutral-600',
  blue: 'bg-neutral-900 dark:bg-white',
  emerald: 'bg-emerald-500',
  rose: 'bg-rose-500',
};

export function StatCard({
  label,
  value,
  accentColor = 'slate',
  icon,
  onClick,
}: StatCardProps) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`flex flex-col rounded-xl border border-neutral-200 bg-white px-4 py-3.5 text-left shadow-xs transition dark:border-neutral-800 dark:bg-neutral-950 ${
        onClick ? 'cursor-pointer hover:border-neutral-300 dark:hover:border-neutral-700' : ''
      }`}
    >
      <span className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-xs font-medium text-neutral-500 dark:text-neutral-400">
          <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${DOT_CLASSES[accentColor]}`} />
          {label}
        </span>
        {icon && <span className="text-neutral-400">{icon}</span>}
      </span>
      <span className="mt-2 text-2xl font-bold tracking-tight text-neutral-900 tabular-nums dark:text-white">
        {value}
      </span>
    </Tag>
  );
}
