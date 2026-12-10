import { Link } from 'react-router-dom';
import {
  FaBuildingColumns,
  FaChartSimple,
  FaCircleCheck,
  FaGraduationCap,
  FaUser,
} from 'react-icons/fa6';
import { FiArrowRight, FiCamera, FiCircle, FiMail, FiPhone } from 'react-icons/fi';
import { StudentAvatar } from '../../components/ui/StudentAvatar';
import type { StudentProfile } from '../../types/student';

interface StudentSummaryCardProps {
  student: StudentProfile;
}

export function StudentSummaryCard({ student }: StudentSummaryCardProps) {
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const clampedRate = Math.max(0, Math.min(100, student.completionRate));
  const strokeDashoffset = circumference - (clampedRate / 100) * circumference;

  return (
    <>
      {/* Mon profil étudiant */}
      <section className="@container min-w-0 rounded-xl border border-slate-200/90 bg-white p-3.5 shadow-xs dark:border-neutral-800 dark:bg-neutral-950">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2.5 text-[15px] leading-tight font-bold text-slate-900 dark:text-white">
            <FaUser className="h-4 w-4 shrink-0" />
            <span>Mon profil étudiant</span>
          </h2>
          <Link
            to="/portfolio"
            className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-slate-700 hover:underline dark:text-neutral-300"
          >
            <span>Voir mon profil</span>
            <FiArrowRight className="h-3 w-3" />
          </Link>
        </div>

        <div className="flex flex-col items-center gap-4 @2xs:flex-row @2xs:items-start">
          <div className="relative mt-3 shrink-0">
            <StudentAvatar src={student.avatarUrl} name={student.fullName} className="h-24 w-24 @xs:h-28 @xs:w-28" />
            <Link
              to="/settings"
              aria-label="Modifier la photo"
              className="absolute right-0 bottom-0 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-slate-800 text-white hover:bg-slate-700 dark:border-slate-900"
            >
              <FiCamera className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="w-full min-w-0 flex-1">
            <h3 className="truncate text-base font-bold text-slate-900 dark:text-white">
              {student.fullName || 'Nom non renseigné'}
            </h3>
            <span className="mt-2 inline-block rounded-md bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white dark:bg-neutral-900">
              Matricule : {student.matricule || '—'}
            </span>

            <div className="mt-3 space-y-2.5 text-xs text-slate-700 dark:text-neutral-300">
              <div className="flex items-center gap-2.5">
                <FiMail className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{student.email || '—'}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <FiPhone className="h-3.5 w-3.5 shrink-0" />
                <span>{student.phone || '—'}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <FaGraduationCap className="h-3.5 w-3.5 shrink-0" />
                <span className="min-w-0">
                  {[student.level, student.fieldOfStudy].filter(Boolean).join(' – ') || '—'}
                </span>
              </div>
              <div className="flex items-center gap-2.5 border-t border-slate-200 pt-3 dark:border-neutral-800">
                <FaBuildingColumns className="h-3.5 w-3.5 shrink-0" />
                <span>{student.school || '—'}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Ma progression */}
      <section className="flex min-w-0 flex-col justify-between rounded-xl border border-slate-200/90 bg-white p-3.5 shadow-xs dark:border-neutral-800 dark:bg-neutral-950">
        <div>
          <h2 className="mb-5 flex items-center gap-2.5 text-[15px] font-bold text-slate-900 dark:text-white">
            <FaChartSimple className="h-4 w-4" />
            <span>Ma progression</span>
          </h2>

          <div className="flex items-start gap-4">
            <div className="flex shrink-0 flex-col items-center">
              <div className="relative flex h-26 w-26 items-center justify-center">
                <svg className="h-26 w-26 -rotate-90" viewBox="0 0 88 88">
                  <circle
                    cx="44"
                    cy="44"
                    r={radius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="7"
                    className="text-slate-200 dark:text-slate-800"
                  />
                  <circle
                    cx="44"
                    cy="44"
                    r={radius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="7"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    className="text-slate-900 transition-all duration-500 dark:text-white"
                  />
                </svg>
                <span className="absolute text-2xl font-extrabold text-slate-900 dark:text-white">
                  {clampedRate}%
                </span>
              </div>
              <span className="mt-2 text-[11px] font-medium text-slate-500 dark:text-neutral-400">
                Profil complété
              </span>
            </div>

            <ul className="min-w-0 flex-1 space-y-2.5 text-xs leading-tight text-slate-700 dark:text-neutral-200">
              {student.checklist.map((item) => (
                <li key={item.key} className="flex items-center gap-2">
                  {item.completed ? (
                    <FaCircleCheck className="h-4 w-4 shrink-0 text-emerald-500" />
                  ) : (
                    <FiCircle className="h-4 w-4 shrink-0 text-slate-300 dark:text-slate-600" />
                  )}
                  <span className="min-w-0 wrap-break-word">{item.label}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <Link
            to="/portfolio"
            className="inline-flex items-center gap-3 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
          >
            <span>Compléter mon profil</span>
            <FiArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>
    </>
  );
}
