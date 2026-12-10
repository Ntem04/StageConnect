import type { ReactNode } from 'react';
import { FaGraduationCap } from 'react-icons/fa6';

interface AuthCardProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthCard({ title, subtitle, children, footer }: AuthCardProps) {
  return (
    <div className="w-full max-w-md rounded-xl border border-neutral-200 bg-white p-7 shadow-xl shadow-neutral-200/50 dark:border-neutral-800 dark:bg-neutral-950 dark:shadow-none sm:p-8">
      <div className="mb-6 flex flex-col items-center text-center">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-lg bg-neutral-900 text-white dark:bg-white dark:text-black">
          <FaGraduationCap className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-white">
          {title}
        </h1>
        <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">{subtitle}</p>
      </div>

      {children}

      {footer && (
        <div className="mt-6 border-t border-neutral-100 pt-5 text-center text-sm text-neutral-600 dark:border-neutral-800 dark:text-neutral-400">
          {footer}
        </div>
      )}
    </div>
  );
}
