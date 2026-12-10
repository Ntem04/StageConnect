import { useRef, useState, type ChangeEvent } from 'react';
import { FaPen, FaUser } from 'react-icons/fa6';
import { FiCamera, FiMail, FiPhone } from 'react-icons/fi';
import { LuGraduationCap, LuLandmark } from 'react-icons/lu';
import { Skeleton } from '../../components/ui/Skeleton';
import { Spinner } from '../../components/ui/Spinner';
import { StudentAvatar } from '../../components/ui/StudentAvatar';
import type { StudentProfile } from '../../types/student';

interface AccountSummaryCardProps {
  student: StudentProfile;
  editing: boolean;
  onToggleEdit: () => void;
  onUploadAvatar: (file: File) => Promise<void>;
}

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/** Mêmes hauteurs que la carte : le reste de la page ne saute pas à l'arrivée du profil. */
export function AccountSummarySkeleton() {
  return (
    <section
      role="status"
      aria-label="Chargement du profil"
      className="@container rounded-xl border border-neutral-200/80 bg-white p-4 shadow-xs sm:p-5 dark:border-neutral-800 dark:bg-neutral-950"
    >
      <Skeleton className="mb-3 h-7 w-60 max-w-full" />
      <div className="flex flex-col gap-5 @2xl:flex-row @2xl:items-center">
        <Skeleton className="h-36 w-36 shrink-0 self-center rounded-full" />
        <div className="min-w-0 flex-1">
          <Skeleton className="h-7 w-52 max-w-full" />
          <Skeleton className="mt-1 h-4 w-36" />
          <div className="mt-2 space-y-1.5">
            {[0, 1, 2, 3].map((row) => (
              <Skeleton key={row} className="h-5 w-4/5" />
            ))}
          </div>
        </div>
        <div className="shrink-0 @2xl:w-60 @4xl:w-80">
          <Skeleton className="h-6 w-44" />
          <Skeleton className="mt-2 h-5 w-full" />
          <Skeleton className="mt-4 h-11.5 w-full" />
        </div>
      </div>
    </section>
  );
}

export function AccountSummaryCard({
  student,
  editing,
  onToggleEdit,
  onUploadAvatar,
}: AccountSummaryCardProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    input.value = '';

    if (!AVATAR_TYPES.includes(file.type) || file.size > MAX_AVATAR_BYTES) {
      setError('Choisissez une image JPG, PNG ou WebP de 2 Mo maximum.');
      return;
    }
    setError(null);
    setUploading(true);
    try {
      await onUploadAvatar(file);
    } catch {
      setError('La photo n’a pas pu être envoyée. Réessayez.');
    } finally {
      setUploading(false);
    }
  };

  const rows = [
    { icon: FiMail, value: student.email },
    { icon: FiPhone, value: student.phone },
    {
      icon: LuGraduationCap,
      value: [student.level, student.fieldOfStudy].filter(Boolean).join(' – '),
    },
    { icon: LuLandmark, value: student.school },
  ];

  return (
    <section className="@container rounded-xl border border-neutral-200/80 bg-white p-4 sm:p-5 shadow-xs dark:border-neutral-800 dark:bg-neutral-950">
      <h2 className="mb-3 flex items-center gap-3 text-lg font-bold text-neutral-900 dark:text-white">
        <FaUser className="h-4.5 w-4.5" />
        Informations du compte
      </h2>

      <div className="flex flex-col gap-5 @2xl:flex-row @2xl:items-center">
        <div className="relative h-36 w-36 shrink-0 self-center">
          <StudentAvatar src={student.avatarUrl} name={student.fullName} className="h-36 w-36" />
          <input
            ref={inputRef}
            type="file"
            accept={AVATAR_TYPES.join(',')}
            onChange={handleFile}
            className="hidden"
          />
          <button
            type="button"
            aria-label="Modifier la photo"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="absolute right-0 bottom-0 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-neutral-900 text-white hover:bg-neutral-700 disabled:cursor-wait dark:border-neutral-950"
          >
            {uploading ? <Spinner size="sm" /> : <FiCamera className="h-4 w-4" />}
          </button>
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-xl font-bold text-neutral-900 dark:text-white">
            {student.fullName || 'Nom non renseigné'}
          </p>
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            Matricule : {student.matricule || '—'}
          </p>
          <ul className="mt-2 space-y-1.5 text-sm text-neutral-800 dark:text-neutral-200">
            {rows.map((row, index) => (
              <li key={index} className="flex items-center gap-3">
                <row.icon className="h-4 w-4 shrink-0" />
                <span className="min-w-0 wrap-anywhere">{row.value || '—'}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="shrink-0 border-neutral-100 @2xl:w-60 @2xl:border-l @2xl:pl-6 @4xl:w-80 @4xl:pl-8 dark:border-neutral-800">
          <h3 className="text-base font-bold text-neutral-900 dark:text-white">
            Modifier votre profil
          </h3>
          <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">
            Mettez à jour vos informations personnelles.
          </p>
          <button
            type="button"
            onClick={onToggleEdit}
            aria-expanded={editing}
            className="mt-4 flex w-full cursor-pointer items-center justify-center gap-3 rounded-lg border border-neutral-200 py-3 text-sm font-bold text-neutral-900 hover:bg-neutral-50 dark:border-neutral-800 dark:text-white dark:hover:bg-neutral-900"
          >
            <FaPen className="h-3.5 w-3.5" />
            {editing ? 'Fermer le formulaire' : 'Modifier le profil'}
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-3 text-xs text-rose-600 dark:text-rose-400">
          {error}
        </p>
      )}
    </section>
  );
}
