import { FiDownload, FiEye, FiMail, FiPhone } from 'react-icons/fi';
import { ActionButton } from '../../components/ui/ActionButton';
import { Skeleton } from '../../components/ui/Skeleton';
import type { StageRequestPdfPayload } from '../../services/pdfRequestApi';
import { CompanyLogo } from '../internships/CompanyLogo';

interface StageLetterPreviewProps {
  formId: string;
  values: StageRequestPdfPayload;
  logoUrl?: string;
  loading: boolean;
  generating: boolean;
}

export function StageLetterPreview({
  formId,
  values,
  logoUrl,
  loading,
  generating,
}: StageLetterPreviewProps) {
  const today = new Date().toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
  const studyLine = [values.level, values.fieldOfStudy].filter(Boolean).join(' – ');

  return (
    <section className="@container min-w-0 rounded-xl border border-neutral-200/80 bg-white p-3.5 shadow-xs dark:border-neutral-800 dark:bg-neutral-950">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 px-1">
        <h2 className="flex items-center gap-3 text-lg font-bold text-neutral-900 dark:text-white">
          <FiEye className="h-5 w-5" />
          Aperçu de votre lettre
        </h2>
        <ActionButton
          type="submit"
          form={formId}
          variant="secondary"
          loading={generating}
          icon={<FiDownload className="h-4 w-4" />}
        >
          Télécharger PDF
        </ActionButton>
      </div>

      {/* La feuille reste blanche, comme le PDF, quel que soit le thème */}
      <div className="rounded-md border border-neutral-100 bg-white px-4 py-6 text-[13px] @md:py-8 leading-relaxed text-neutral-800 shadow-md wrap-anywhere @md:px-9">
        {loading ? (
          <div role="status" aria-label="Chargement" className="space-y-3">
            {Array.from({ length: 12 }, (_, i) => (
              <Skeleton key={i} className={`h-4 dark:bg-neutral-200! ${i % 3 === 2 ? 'w-2/3' : 'w-full'}`} />
            ))}
          </div>
        ) : (
          <>
            <div className="flex items-start gap-3 @md:gap-7">
              {values.companyName ? (
                <CompanyLogo
                  company={values.companyName}
                  src={logoUrl}
                  className="h-14 w-14 rounded-sm text-xs @md:h-20 @md:w-20 @md:text-base"
                />
              ) : (
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-sm @md:h-20 @md:w-20 border border-dashed border-neutral-300 text-center text-[11px] text-neutral-400">
                  Logo entreprise
                </span>
              )}
              <div className="min-w-0 text-xs">
                <p className="text-sm font-bold">{values.studentName}</p>
                {values.matricule && <p>Matricule : {values.matricule}</p>}
                {studyLine && <p>{studyLine}</p>}
                {values.email && (
                  <p className="flex items-center gap-2">
                    <FiMail className="h-3 w-3 shrink-0" />
                    {values.email}
                  </p>
                )}
                {values.phone && (
                  <p className="flex items-center gap-2">
                    <FiPhone className="h-3 w-3 shrink-0" />
                    {values.phone}
                  </p>
                )}
              </div>
            </div>

            <p className="mt-5 border-b-2 border-orange-400 pb-3 text-right text-xs">
              {values.companyCity ? `${values.companyCity}, le ${today}` : `Le ${today}`}
            </p>

            <p className="mt-5 font-bold">Objet : {values.subject || '…'}</p>
            <p className="mt-4 whitespace-pre-line">{values.bodyMessage}</p>
            <p className="mt-8 text-right">{values.studentName}</p>
          </>
        )}
      </div>
    </section>
  );
}
