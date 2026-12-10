import {
  FaCircleCheck,
  FaEnvelope,
  FaGithub,
  FaGraduationCap,
  FaLinkedin,
  FaLocationDot,
  FaPhone,
  FaRegIdCard,
} from 'react-icons/fa6';
import { FiArrowRight, FiEdit2, FiExternalLink } from 'react-icons/fi';
import { Skeleton } from '../../components/ui/Skeleton';
import { StudentAvatar } from '../../components/ui/StudentAvatar';
import { isSafeHttpUrl } from '../../services/axiosClient';
import type { StudentLink, StudentProfile } from '../../types/student';

interface PortfolioProfileHeaderProps {
  student: StudentProfile;
  onEditProfile: () => void;
  onShowSkills: () => void;
}

const VISIBLE_SKILLS = 5;
const SECTION_CLASSES =
  'grid grid-cols-1 divide-y divide-neutral-200 rounded-xl border border-neutral-200/80 bg-white shadow-xs @2xl:grid-cols-2 @5xl:grid-cols-[minmax(0,1.9fr)_minmax(0,1.3fr)_minmax(0,1fr)] @5xl:divide-x @5xl:divide-y-0 dark:divide-neutral-800 dark:border-neutral-800 dark:bg-neutral-950';
const TITLE_CLASSES = 'text-base font-bold text-neutral-900 dark:text-white';
const EMPTY_CLASSES = 'text-xs text-neutral-500 dark:text-neutral-400';

function LinkIcon({ platform }: { platform: StudentLink['platform'] }) {
  if (platform === 'github') return <FaGithub className="h-4.5 w-4.5 shrink-0" />;
  if (platform === 'linkedin') return <FaLinkedin className="h-4.5 w-4.5 shrink-0 text-[#0a66c2]" />;
  return <FiExternalLink className="h-4.5 w-4.5 shrink-0" />;
}

/** Mêmes colonnes et mêmes hauteurs que la carte : rien ne saute à l'arrivée du profil. */
export function PortfolioProfileSkeleton() {
  return (
    <section role="status" aria-label="Chargement du profil" className={SECTION_CLASSES}>
      <div className="@container min-w-0 @2xl:col-span-2 @5xl:col-span-1">
        <div className="flex flex-col items-center gap-4 p-5 @sm:flex-row @sm:items-start @sm:gap-6">
          <Skeleton className="h-28 w-28 shrink-0 rounded-full @md:h-36 @md:w-36" />
          <div className="flex w-full min-w-0 flex-1 flex-col items-center @sm:items-start">
            <Skeleton className="h-7 w-52 max-w-full @md:h-8" />
            <div className="mt-3 w-full space-y-2">
              {[0, 1, 2, 3, 4].map((row) => (
                <Skeleton key={row} className="h-4 w-4/5" />
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="min-w-0 p-5 @5xl:px-6 @5xl:pt-8">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="mt-3 h-18 w-full" />
        <Skeleton className="mt-4 h-4 w-48" />
      </div>

      <div className="flex min-w-0 flex-col justify-between gap-5 p-5 @5xl:pt-8">
        <div>
          <Skeleton className="h-6 w-24" />
          <Skeleton className="mt-3 h-5 w-3/4" />
        </div>
        <Skeleton className="h-10 w-full" />
      </div>
    </section>
  );
}

export function PortfolioProfileHeader({
  student,
  onEditProfile,
  onShowSkills,
}: PortfolioProfileHeaderProps) {
  const links = student.links.filter((link) => isSafeHttpUrl(link.url));
  const details = [
    { icon: FaRegIdCard, value: student.matricule && `Matricule : ${student.matricule}` },
    {
      icon: FaGraduationCap,
      value: [student.level, student.fieldOfStudy].filter(Boolean).join(' - '),
    },
    { icon: FaEnvelope, value: student.email },
    { icon: FaPhone, value: student.phone },
    { icon: FaLocationDot, value: student.city && `${student.city}, Cameroun` },
  ];

  return (
    <section className={SECTION_CLASSES}>
      <div className="@container min-w-0 @2xl:col-span-2 @5xl:col-span-1">
      <div className="flex flex-col items-center gap-4 p-5 @sm:flex-row @sm:items-start @sm:gap-6">
        <div className="relative shrink-0">
          <StudentAvatar src={student.avatarUrl} name={student.fullName} className="h-28 w-28 @md:h-36 @md:w-36" />
          <button
            type="button"
            onClick={onEditProfile}
            aria-label="Modifier la photo"
            className="absolute right-0 bottom-1 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-neutral-800 text-white hover:bg-neutral-700 dark:border-neutral-950"
          >
            <FiEdit2 className="h-4 w-4" />
          </button>
        </div>

        <div className="w-full min-w-0 flex-1">
          <h2 className="flex items-center justify-center gap-3 text-xl font-bold @sm:justify-start @md:text-2xl text-neutral-900 dark:text-white">
            <span>{student.fullName || 'Nom non renseigné'}</span>
            {student.id && <FaCircleCheck aria-label="Profil vérifié" className="h-5 w-5" />}
          </h2>
          <ul className="mt-3 space-y-2 text-xs text-neutral-700 dark:text-neutral-300">
            {details.map(({ icon: Icon, value }, index) => (
              <li key={index} className="flex items-center gap-2.5">
                <Icon className="h-3.5 w-3.5 shrink-0 text-neutral-900 dark:text-white" />
                <span className="min-w-0 wrap-anywhere">{value || '—'}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      </div>

      <div className="min-w-0 p-5 @5xl:px-6 @5xl:pt-8">
        <h3 className={TITLE_CLASSES}>Mes compétences</h3>
        {student.skills.length === 0 ? (
          <p className={`mt-3 ${EMPTY_CLASSES}`}>Aucune compétence ajoutée.</p>
        ) : (
          <ul className="mt-3 flex flex-wrap gap-2.5">
            {student.skills.slice(0, VISIBLE_SKILLS).map((skill) => (
              <li
                key={skill}
                className="rounded-full bg-neutral-100 px-3.5 py-1.5 text-xs font-medium text-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
              >
                {skill}
              </li>
            ))}
          </ul>
        )}
        <button
          type="button"
          onClick={onShowSkills}
          className="mt-4 inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-orange-700 hover:underline dark:text-orange-400"
        >
          <span>Voir toutes les compétences</span>
          <FiArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="flex min-w-0 flex-col justify-between gap-5 p-5 @2xl:border-l @2xl:border-neutral-200 @2xl:dark:border-neutral-800 @5xl:border-l-0 @5xl:pt-8">
        <div>
          <h3 className={TITLE_CLASSES}>Mes liens</h3>
          {links.length === 0 ? (
            <p className={`mt-3 ${EMPTY_CLASSES}`}>Aucun lien ajouté.</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {links.map((link) => (
                <li key={link.id}>
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-w-0 items-center gap-3 text-xs font-semibold text-neutral-900 dark:text-white"
                  >
                    <LinkIcon platform={link.platform} />
                    <span className="truncate text-blue-800 underline dark:text-blue-400">
                      {link.url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        <button
          type="button"
          onClick={onEditProfile}
          className="inline-flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-lg border border-neutral-200 py-2.5 text-xs font-semibold text-neutral-900 transition hover:bg-neutral-50 dark:border-neutral-700 dark:text-white dark:hover:bg-neutral-900"
        >
          <FiEdit2 className="h-3.5 w-3.5" />
          <span>Modifier mon profil</span>
        </button>
      </div>
    </section>
  );
}
