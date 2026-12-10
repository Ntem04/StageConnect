import type { ReactNode } from 'react';
import { FiInbox } from 'react-icons/fi';

interface EmptyBoxProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
}

export function EmptyBox({ title, description, icon, action }: EmptyBoxProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-neutral-200 bg-white/60 px-6 py-12 text-center dark:border-neutral-800 dark:bg-neutral-950">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-lg bg-neutral-100 text-neutral-500 dark:bg-neutral-900 dark:text-neutral-400">
        {icon ?? <FiInbox className="h-5 w-5" />}
      </div>
      <h3 className="text-base font-semibold text-neutral-900 dark:text-white">{title}</h3>
      {description && (
        <p className="mt-1 max-w-md text-sm text-neutral-500 dark:text-neutral-400">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
