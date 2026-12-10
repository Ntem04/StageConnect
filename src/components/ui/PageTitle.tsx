import type { ReactNode } from 'react';

interface PageTitleProps {
  icon: ReactNode;
  title: string;
  description: string;
}

export function PageTitle({ icon, title, description }: PageTitleProps) {
  return (
    <header>
      <h1 className="flex items-center gap-3 text-2xl font-extrabold sm:gap-4 sm:text-3xl tracking-tight text-neutral-900 dark:text-white">
        <span aria-hidden="true" className="shrink-0 text-2xl sm:text-3xl">
          {icon}
        </span>
        {title}
      </h1>
      <p className="mt-2 text-sm text-neutral-600 sm:text-base dark:text-neutral-400">{description}</p>
    </header>
  );
}
