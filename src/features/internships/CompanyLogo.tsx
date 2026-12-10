import { safeImageUrl } from '../../services/axiosClient';

interface CompanyLogoProps {
  company: string;
  src?: string;
  className: string;
}

const BRAND_CLASSES: Record<string, string> = {
  'Orange Cameroun': 'bg-[#ff7900] text-white',
  'MTN Cameroun': 'bg-[#ffcb05] text-neutral-900',
  BICEC: 'bg-slate-100 text-[#1d4f91]',
  SGBC: 'bg-slate-100 text-[#c8102e]',
};

/** Logo fourni par la base, ou pastille avec le nom de l'entreprise à défaut. */
export function CompanyLogo({ company, src, className }: CompanyLogoProps) {
  const safeSrc = safeImageUrl(src);
  if (safeSrc) {
    return <img src={safeSrc} alt="" loading="lazy" decoding="async" className={`shrink-0 object-contain ${className}`} />;
  }

  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center overflow-hidden font-extrabold ${
        BRAND_CLASSES[company] ?? 'bg-slate-100 text-slate-700 dark:bg-neutral-900 dark:text-neutral-200'
      } ${className}`}
    >
      {company.split(' ')[0]}
    </span>
  );
}
