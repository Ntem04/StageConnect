import { FaUser } from 'react-icons/fa6';
import { safeImageUrl } from '../../services/axiosClient';

interface StudentAvatarProps {
  src?: string;
  name: string;
  className: string;
}

/** Photo de l'étudiant, ou emplacement vide tant que la base n'en fournit pas. */
export function StudentAvatar({ src, name, className }: StudentAvatarProps) {
  const safeSrc = safeImageUrl(src);
  if (safeSrc) {
    return (
      <img src={safeSrc} alt={name} decoding="async" className={`rounded-full object-cover ${className}`} />
    );
  }

  return (
    <div
      role="img"
      aria-label={name}
      className={`flex items-center justify-center rounded-full bg-slate-100 text-slate-300 dark:bg-slate-800 dark:text-slate-600 ${className}`}
    >
      <FaUser className="h-2/5 w-2/5" />
    </div>
  );
}
