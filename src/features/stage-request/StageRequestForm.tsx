import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { FaFileLines, FaUser } from 'react-icons/fa6';
import { FiArrowRight, FiChevronDown, FiEdit, FiRefreshCw } from 'react-icons/fi';
import { LuBuilding2 } from 'react-icons/lu';
import { ActionButton } from '../../components/ui/ActionButton';
import { Skeleton } from '../../components/ui/Skeleton';
import { StudentAvatar } from '../../components/ui/StudentAvatar';
import type { InternshipOffer } from '../../types/internship';
import type { StudentProfile } from '../../types/student';
import { CompanyLogo } from '../internships/CompanyLogo';

export interface StageRequestDraft {
  company: string;
  offerId: string;
  subject: string;
  message: string;
}

interface StageRequestFormProps {
  formId: string;
  student: StudentProfile;
  profileLoading: boolean;
  offers: InternshipOffer[];
  offersLoading: boolean;
  draft: StageRequestDraft;
  onChange: (next: StageRequestDraft) => void;
  onSubmit: () => void;
  onReset: () => void;
  generating: boolean;
}

const LABEL_CLASSES = 'mb-1.5 block text-sm font-bold text-neutral-900 dark:text-white';
const FIELD_CLASSES =
  'w-full rounded-lg border border-neutral-200 bg-white px-4 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-400 focus:outline-none disabled:opacity-60 dark:border-neutral-800 dark:bg-neutral-950 dark:text-white';
const SECTION_TITLE_CLASSES =
  'mb-3 flex items-center gap-3 text-base font-bold text-neutral-900 dark:text-white';
const CHEVRON_CLASSES =
  'pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-neutral-600';

const Required = () => <span className="text-rose-600"> *</span>;

export function StageRequestForm({
  formId,
  student,
  profileLoading,
  offers,
  offersLoading,
  draft,
  onChange,
  onSubmit,
  onReset,
  generating,
}: StageRequestFormProps) {
  const companies = [...new Set(offers.map((offer) => offer.company))].sort((a, b) =>
    a.localeCompare(b, 'fr'),
  );
  const companyOffers = offers.filter((offer) => offer.company === draft.company);
  const logoUrl = companyOffers[0]?.logoUrl;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit();
  };

  const selectOffer = (offerId: string) => {
    const offer = offers.find((o) => o.id === offerId);
    onChange({
      ...draft,
      offerId,
      subject: offer ? `Demande de stage – ${offer.title.replace(/^stage\s+/i, '')}` : '',
    });
  };

  return (
    <form
      id={formId}
      onSubmit={handleSubmit}
      className="@container min-w-0 rounded-xl border border-neutral-200/80 bg-white p-4 sm:p-5 shadow-xs dark:border-neutral-800 dark:bg-neutral-950"
    >
      <h2 className="flex items-center gap-3 border-b border-neutral-100 pb-4 text-lg font-bold text-neutral-900 dark:border-neutral-800 dark:text-white">
        <FiEdit className="h-5 w-5" />
        Informations nécessaires
      </h2>

      <div className="border-b border-neutral-100 py-4 dark:border-neutral-800">
        <h3 className={SECTION_TITLE_CLASSES}>
          <FaUser className="h-4 w-4" />
          Vos informations
        </h3>
        {profileLoading ? (
          <div className="flex items-center gap-5">
            <Skeleton className="h-24 w-24 shrink-0 rounded-full" />
            <div className="flex-1 space-y-3">
              <Skeleton className="h-5 w-1/2" />
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-4 w-2/5" />
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-4 @md:gap-5">
            <StudentAvatar src={student.avatarUrl} name={student.fullName} className="h-16 w-16 shrink-0 @md:h-24 @md:w-24" />
            <div className="min-w-40 flex-1">
              <p className="text-lg @md:text-xl font-bold text-neutral-900 dark:text-white">
                {student.fullName || 'Nom non renseigné'}
              </p>
              <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
                Matricule : {student.matricule || '—'}
              </p>
              <p className="mt-0.5 text-sm text-neutral-800 dark:text-neutral-200">
                {[student.level, student.fieldOfStudy].filter(Boolean).join(' – ') || '—'}
              </p>
            </div>
            <Link
              to="/portfolio"
              className="flex w-full items-center justify-center gap-3 rounded-lg @lg:w-auto @lg:self-start border border-neutral-200 px-4 py-2.5 text-sm font-medium text-neutral-900 hover:bg-neutral-50 dark:border-neutral-800 dark:text-white dark:hover:bg-neutral-900"
            >
              Voir profil
              <FiArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}
      </div>

      <div className="space-y-4 pt-4">
        <h3 className={SECTION_TITLE_CLASSES}>
          <LuBuilding2 className="h-4.5 w-4.5" />
          Informations de destination
        </h3>

        <div className="grid grid-cols-1 gap-4 @lg:grid-cols-2">
          <div>
            <label htmlFor="stage-company" className={LABEL_CLASSES}>
              Entreprise
              <Required />
            </label>
            {offersLoading ? (
              <Skeleton className="h-11 w-full" />
            ) : (
              <div className="relative">
                {draft.company && (
                  <CompanyLogo
                    company={draft.company}
                    src={logoUrl}
                    className="pointer-events-none absolute top-1 left-1 h-9 w-9 rounded-md text-[8px]"
                  />
                )}
                <select
                  id="stage-company"
                  required
                  value={draft.company}
                  onChange={(e) =>
                    onChange({ ...draft, company: e.target.value, offerId: '', subject: '' })
                  }
                  className={`${FIELD_CLASSES} cursor-pointer appearance-none pr-10 ${draft.company ? 'pl-13' : ''}`}
                >
                  <option value="">
                    {companies.length ? 'Choisir une entreprise' : 'Aucune entreprise disponible'}
                  </option>
                  {companies.map((company) => (
                    <option key={company} value={company}>
                      {company}
                    </option>
                  ))}
                </select>
                <FiChevronDown className={CHEVRON_CLASSES} />
              </div>
            )}
          </div>

          <div>
            <label htmlFor="stage-offer" className={LABEL_CLASSES}>
              Offre de stage
              <Required />
            </label>
            {offersLoading ? (
              <Skeleton className="h-11 w-full" />
            ) : (
              <div className="relative">
                <select
                  id="stage-offer"
                  required
                  disabled={!draft.company}
                  value={draft.offerId}
                  onChange={(e) => selectOffer(e.target.value)}
                  className={`${FIELD_CLASSES} cursor-pointer appearance-none pr-10`}
                >
                  <option value="">Choisir une offre</option>
                  {companyOffers.map((offer) => (
                    <option key={offer.id} value={offer.id}>
                      {offer.title}
                    </option>
                  ))}
                </select>
                <FiChevronDown className={CHEVRON_CLASSES} />
              </div>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="stage-subject" className={LABEL_CLASSES}>
            Objet de la demande
            <Required />
          </label>
          <input
            id="stage-subject"
            type="text"
            required
            maxLength={150}
            value={draft.subject}
            onChange={(e) => onChange({ ...draft, subject: e.target.value })}
            placeholder="Demande de stage – intitulé du poste"
            className={FIELD_CLASSES}
          />
        </div>

        <div>
          <label htmlFor="stage-message" className={LABEL_CLASSES}>
            Message personnalisé (optionnel)
          </label>
          <textarea
            id="stage-message"
            rows={3}
            maxLength={600}
            value={draft.message}
            onChange={(e) => onChange({ ...draft, message: e.target.value })}
            placeholder="Je suis très motivé par cette opportunité et je souhaite mettre mes compétences au service de votre équipe..."
            className={`${FIELD_CLASSES} resize-y leading-relaxed`}
          />
        </div>

        <div className="flex flex-col-reverse gap-3 pt-1 @md:flex-row @md:items-center @md:justify-between">
          <ActionButton
            variant="secondary"
            icon={<FiRefreshCw className="h-4 w-4" />}
            onClick={onReset}
            className="px-6! py-2.5!"
          >
            Réinitialiser
          </ActionButton>
          <ActionButton
            type="submit"
            loading={generating}
            icon={<FaFileLines className="h-4 w-4" />}
            className="px-4! py-2.5! @lg:px-8!"
          >
            <span className="flex items-center gap-3">
              Générer ma demande (PDF)
              <FiArrowRight className="h-4 w-4" />
            </span>
          </ActionButton>
        </div>
      </div>
    </form>
  );
}
