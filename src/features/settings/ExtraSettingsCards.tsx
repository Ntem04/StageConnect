import { useState } from 'react';
import { FiDownload, FiInfo, FiMoon, FiSun } from 'react-icons/fi';
import { LuPalette } from 'react-icons/lu';
import { Spinner } from '../../components/ui/Spinner';
import { useTheme } from '../../hooks/useTheme';
import { triggerSafeBlobDownload } from '../../services/axiosClient';
import { portfolioApi } from '../../services/portfolioApi';
import type { StudentDocument } from '../../types/student';

const CARD_CLASSES =
  'rounded-xl border border-neutral-200/80 bg-white p-5 shadow-xs dark:border-neutral-800 dark:bg-neutral-950';
const TITLE_CLASSES = 'flex items-center gap-3 text-lg font-bold text-neutral-900 dark:text-white';
const TEXT_CLASSES = 'mt-1 text-sm text-neutral-500 dark:text-neutral-400';

export function AppearanceCard() {
  const { theme, setTheme } = useTheme();
  const options = [
    { value: 'light', label: 'Mode clair', icon: FiSun },
    { value: 'dark', label: 'Mode sombre', icon: FiMoon },
  ] as const;

  return (
    <section className={CARD_CLASSES}>
      <h2 className={TITLE_CLASSES}>
        <LuPalette className="h-5 w-5" />
        Apparence
      </h2>
      <p className={TEXT_CLASSES}>Choisissez le thème de votre espace.</p>
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => setTheme(option.value)}
            aria-pressed={theme === option.value}
            className={`flex cursor-pointer items-center justify-center gap-3 rounded-lg border-2 py-6 text-sm font-bold text-neutral-900 dark:text-white ${
              theme === option.value
                ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40'
                : 'border-neutral-200 hover:bg-neutral-50 dark:border-neutral-800 dark:hover:bg-neutral-900'
            }`}
          >
            <option.icon className="h-5 w-5" />
            {option.label}
          </button>
        ))}
      </div>
    </section>
  );
}

export function DownloadsCard({ documents }: { documents: StudentDocument[] }) {
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleDownload = async (doc: StudentDocument) => {
    setError(null);
    setDownloadingId(doc.id);
    try {
      const blob = await portfolioApi.downloadDocument(doc.id);
      triggerSafeBlobDownload(blob, doc.fileName);
    } catch {
      setError(`« ${doc.fileName} » n’a pas pu être téléchargé.`);
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <section className={CARD_CLASSES}>
      <h2 className={TITLE_CLASSES}>
        <FiDownload className="h-5 w-5" />
        Téléchargements
      </h2>
      <p className={TEXT_CLASSES}>Retrouvez les documents de votre compte.</p>
      {error && (
        <p role="alert" className="mt-3 text-xs text-rose-600 dark:text-rose-400">
          {error}
        </p>
      )}
      {documents.length === 0 ? (
        <p className={`${TEXT_CLASSES} py-6 text-center`}>Aucun document à télécharger.</p>
      ) : (
        <ul className="mt-3 divide-y divide-neutral-100 dark:divide-neutral-800">
          {documents.map((doc) => (
            <li key={doc.id} className="flex items-center gap-4 py-3 text-sm">
              <span className="min-w-0 flex-1 truncate font-semibold text-neutral-900 dark:text-white">
                {doc.fileName}
              </span>
              <span className="text-neutral-500">{doc.sizeLabel}</span>
              <button
                type="button"
                onClick={() => handleDownload(doc)}
                disabled={downloadingId === doc.id}
                aria-label={`Télécharger ${doc.fileName}`}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-neutral-900 hover:bg-neutral-100 dark:text-white dark:hover:bg-neutral-900"
              >
                {downloadingId === doc.id ? <Spinner size="sm" /> : <FiDownload className="h-4 w-4" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function AboutCard() {
  return (
    <section className={CARD_CLASSES}>
      <h2 className={TITLE_CLASSES}>
        <FiInfo className="h-5 w-5" />
        À propos
      </h2>
      <p className={TEXT_CLASSES}>
        StageConnect aide les étudiants à trouver un stage, suivre leurs candidatures et présenter
        leurs travaux.
      </p>
      <p className={TEXT_CLASSES}>
        © {new Date().getFullYear()} StageConnect. Tous droits réservés.
      </p>
    </section>
  );
}
