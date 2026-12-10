import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Spinner } from './Spinner';

interface ActionButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: ReactNode;
}

const VARIANT_CLASSES: Record<NonNullable<ActionButtonProps['variant']>, string> = {
  primary:
    'border border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-black',
  secondary:
    'border border-neutral-200 bg-neutral-100 text-neutral-900 dark:border-neutral-800 dark:bg-neutral-900 dark:text-white',
  outline:
    'border border-neutral-300 bg-white text-neutral-800 dark:border-neutral-700 dark:bg-black dark:text-neutral-100',
  danger:
    'border border-red-600 bg-red-600 text-white dark:border-red-500 dark:bg-red-600',
};

const SWEEP_CLASSES: Record<NonNullable<ActionButtonProps['variant']>, string> = {
  primary: 'bg-white/15 dark:bg-black/15',
  secondary: 'bg-neutral-900/10 dark:bg-white/15',
  outline: 'bg-neutral-900/8 dark:bg-white/12',
  danger: 'bg-black/15',
};

const SIZE_CLASSES: Record<NonNullable<ActionButtonProps['size']>, string> = {
  sm: 'px-3 py-1.5 text-xs gap-1.5',
  md: 'px-4 py-2 text-sm gap-2',
  lg: 'px-5 py-2.5 text-sm gap-2',
};

export function ActionButton({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  disabled,
  className = '',
  type = 'button',
  ...rest
}: ActionButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`group relative inline-flex cursor-pointer items-center justify-center overflow-hidden rounded-lg font-medium transition focus:outline-none focus:ring-2 focus:ring-neutral-400/50 disabled:cursor-not-allowed disabled:opacity-60 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...rest}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 -translate-x-full transition-transform duration-300 ease-out group-hover:translate-x-0 group-disabled:hidden ${SWEEP_CLASSES[variant]}`}
      />
      <span className="relative z-10 inline-flex items-center justify-center gap-inherit">
        {loading ? <Spinner size="sm" /> : icon}
        <span>{children}</span>
      </span>
    </button>
  );
}
