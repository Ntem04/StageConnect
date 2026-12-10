import { useState } from 'react';
import { FaCircleInfo, FaFileLines } from 'react-icons/fa6';
import { PageTitle } from '../components/ui/PageTitle';
import { StageLetterPreview } from '../features/stage-request/StageLetterPreview';
import {
  StageRequestForm,
  type StageRequestDraft,
} from '../features/stage-request/StageRequestForm';
import { useAuth } from '../hooks/useAuth';
import { useRemoteList } from '../hooks/useRemoteList';
import { triggerSafeBlobDownload } from '../services/axiosClient';
import { internshipsApi } from '../services/internshipsApi';
import { pdfRequestApi, type StageRequestPdfPayload } from '../services/pdfRequestApi';
import type { StudentProfile } from '../types/student';

const FORM_ID = 'stage-request-form';
const EMPTY_DRAFT: StageRequestDraft = { company: '', offerId: '', subject: '', message: '' };

function buildLetter(student: StudentProfile, personalMessage: string) {
  const study = [student.level, student.fieldOfStudy].filter(Boolean).join(' ');
  const situation = `Actuellement étudiant(e)${study ? ` en ${study}` : ''}${
    student.school ? ` à l'${student.school}` : ''
  }`;

  return [
    'Madame, Monsieur,',
    `${situation}, je souhaite vivement effectuer un stage au sein de votre entreprise afin de mettre en pratique les compétences acquises durant ma formation et de contribuer à vos projets.`,
    personalMessage.trim(),
    "Je reste à votre entière disposition pour toute information complémentaire et vous prie d'agréer, Madame, Monsieur, l'expression de mes salutations distinguées.",
  ]
    .filter(Boolean)
    .join('\n\n');
}

export function StageRequestPage() {
  const { student, isProfileLoading } = useAuth();
  const [offers, , offersLoading] = useRemoteList(internshipsApi.list);
  const [draft, setDraft] = useState<StageRequestDraft>(EMPTY_DRAFT);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!student) return null;

  const offer = offers.find((o) => o.id === draft.offerId);
  const logoUrl = offers.find((o) => o.company === draft.company)?.logoUrl;

  const letter: StageRequestPdfPayload = {
    studentName: student.fullName,
    matricule: student.matricule,
    school: student.school,
    fieldOfStudy: student.fieldOfStudy,
    level: student.level,
    email: student.email,
    phone: student.phone,
    companyName: draft.company,
    recipientTitle: 'Directeur des Ressources Humaines',
    companyCity: offer?.city ?? '',
    subject: draft.subject,
    internshipTitle: offer?.title ?? '',
    duration: offer?.duration ?? '',
    startDate: '',
    bodyMessage: buildLetter(student, draft.message),
  };

  const handleGeneratePdf = async () => {
    setError(null);
    setGenerating(true);
    try {
      const blob = await pdfRequestApi.generateStageLetterPdf(letter);
      triggerSafeBlobDownload(blob, `demande_stage_${letter.companyName}.pdf`);
    } catch {
      setError('Le PDF n’a pas pu être généré. Vérifiez votre connexion puis réessayez.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageTitle
        icon={<FaFileLines />}
        title="Demande de stage"
        description="Générez automatiquement votre lettre de demande de stage."
      />

      <p className="flex items-center gap-3 rounded-lg border border-orange-200 bg-orange-50 px-4 sm:gap-4 sm:px-5 py-3.5 text-sm text-neutral-900 dark:border-orange-900 dark:bg-orange-950/40 dark:text-neutral-100">
        <FaCircleInfo className="h-6 w-6 shrink-0 text-orange-500" />
        Votre lettre sera générée en PDF avec vos informations personnelles et celles de
        l&apos;entreprise.
      </p>

      {error && (
        <p
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300"
        >
          {error}
        </p>
      )}

      <div className="grid grid-cols-1 items-start gap-4 @4xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <StageRequestForm
          formId={FORM_ID}
          student={student}
          profileLoading={isProfileLoading}
          offers={offers}
          offersLoading={offersLoading}
          draft={draft}
          onChange={setDraft}
          onSubmit={handleGeneratePdf}
          onReset={() => {
            setDraft(EMPTY_DRAFT);
            setError(null);
          }}
          generating={generating}
        />
        <StageLetterPreview
          formId={FORM_ID}
          values={letter}
          logoUrl={logoUrl}
          loading={isProfileLoading}
          generating={generating}
        />
      </div>
    </div>
  );
}
