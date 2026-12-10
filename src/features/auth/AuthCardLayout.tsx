import type { ReactNode } from 'react';
import { MdSchool } from 'react-icons/md';
import { AuthShell } from './AuthShell';

interface AuthCardLayoutProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
}

/** Carte centrée dans le décor de la connexion : pages « mot de passe oublié », « nouveau mot de passe »… */
export function AuthCardLayout({ title, subtitle, children }: Readonly<AuthCardLayoutProps>) {
  return (
    <AuthShell variant="login">
      <section className="w-full max-w-md rounded-2xl bg-[#f9f9fb] p-5 shadow-2xl sm:p-9 lg:absolute lg:top-1/2 lg:right-[calc(52*var(--u))] lg:w-[calc(533*var(--u))] lg:max-w-none lg:-translate-y-1/2 lg:rounded-[calc(16*var(--u))] lg:px-[calc(37*var(--u))] lg:py-[calc(36*var(--u))] dark:border dark:border-neutral-800 dark:bg-neutral-950">
        <div className="mb-6 text-center">
          <MdSchool className="mx-auto h-12 w-12 text-neutral-900 dark:text-white" />
          <h1 className="mt-2 text-2xl font-extrabold text-neutral-900 sm:text-3xl dark:text-white">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-neutral-500 sm:text-base dark:text-neutral-400">{subtitle}</p>}
        </div>
        {children}
      </section>
    </AuthShell>
  );
}

export const FIELD_CLASSES =
  'w-full rounded-lg border border-neutral-300 bg-white px-4 py-3.5 text-sm text-neutral-900 placeholder:text-neutral-500 focus:border-neutral-900 focus:outline-none dark:border-neutral-700 dark:bg-neutral-900 dark:text-white dark:placeholder:text-neutral-400 dark:focus:border-neutral-400';

export const TEXT_LINK_CLASSES =
  'font-medium text-orange-600 underline underline-offset-2 hover:text-orange-700 dark:text-orange-400';
