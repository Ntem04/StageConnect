import { useRef, useState, type ChangeEvent } from 'react';
import { FaFileLines, FaFilePdf } from 'react-icons/fa6';
import { FiDownload, FiExternalLink, FiFileText, FiUpload } from 'react-icons/fi';
import { ActionButton } from '../../components/ui/ActionButton';
import { Spinner } from '../../components/ui/Spinner';
import { isSafeHttpUrl, validateUploadFile } from '../../services/axiosClient';
import type { StudentDocument, StudentLink } from '../../types/student';

interface PortfolioDocumentsCardProps {
  documents: StudentDocument[];
  links: StudentLink[];
  downloadingId: string | null;
  onUpload: (file: File, type: StudentDocument['type']) => Promise<void>;
  onDownload: (doc: StudentDocument) => void;
}

const ROW_CLASSES = 'flex items-center gap-3 py-3 text-xs';
const ACTION_CLASSES =
  'flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-neutral-900 hover:bg-neutral-100 dark:text-white dark:hover:bg-neutral-900';

export function PortfolioDocumentsCard({
  documents,
  links,
  downloadingId,
  onUpload,
  onDownload,
}: PortfolioDocumentsCardProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [docType, setDocType] = useState<StudentDocument['type']>('cv');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const safeLinks = links.filter((link) => isSafeHttpUrl(link.url));

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validationError = validateUploadFile(file);
    if (validationError) {
      setUploadError(validationError);
      e.target.value = '';
      return;
    }

    setUploadError(null);
    setUploading(true);
    try {
      await onUpload(file, docType);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <section
      id="documents"
      className="rounded-xl border border-neutral-200/80 bg-white p-4 shadow-xs dark:border-neutral-800 dark:bg-neutral-950"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-3 text-base font-bold text-neutral-900 dark:text-white">
            <FiFileText className="h-5 w-5" />
            Mes documents
          </h3>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            Accédez à vos documents professionnels.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Type de document"
            value={docType}
            onChange={(e) => setDocType(e.target.value as StudentDocument['type'])}
            className="rounded-lg border border-neutral-200 bg-neutral-50 px-2 py-1.5 text-xs font-medium text-neutral-700 focus:outline-none dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
          >
            <option value="cv">CV</option>
            <option value="portfolio">Portfolio PDF</option>
            <option value="attestation">Attestation</option>
            <option value="other">Autre</option>
          </select>
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,.doc,.docx,application/pdf"
            onChange={handleFileChange}
            className="hidden"
          />
          <ActionButton
            variant="outline"
            size="sm"
            loading={uploading}
            icon={<FiUpload className="h-3.5 w-3.5" />}
            onClick={() => inputRef.current?.click()}
          >
            Importer
          </ActionButton>
        </div>
      </div>

      {uploadError && (
        <div
          role="alert"
          className="mt-3 rounded-lg border border-red-400 bg-white px-3 py-2 text-xs font-medium text-red-600 dark:border-red-700 dark:bg-neutral-950 dark:text-red-400"
        >
          {uploadError}
        </div>
      )}

      {documents.length === 0 && safeLinks.length === 0 ? (
        <p className="mt-4 border-t border-neutral-100 py-6 text-center text-xs text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
          Aucun document. Formats acceptés : PDF, DOC, DOCX (5 Mo max).
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-neutral-100 border-t border-neutral-100 dark:divide-neutral-800 dark:border-neutral-800">
          {documents.map((doc) => (
            <li key={doc.id} className={ROW_CLASSES}>
              {doc.type === 'cv' ? (
                <FaFilePdf className="h-5 w-5 shrink-0 text-rose-600" />
              ) : (
                <FaFileLines className="h-5 w-5 shrink-0 text-blue-600" />
              )}
              <span className="min-w-0 flex-1 truncate font-semibold text-neutral-900 dark:text-white">
                {doc.fileName}
              </span>
              <span className="shrink-0 text-neutral-500 dark:text-neutral-400">
                {doc.sizeLabel}
              </span>
              <button
                type="button"
                onClick={() => onDownload(doc)}
                aria-label={`Télécharger ${doc.fileName}`}
                disabled={downloadingId === doc.id}
                className={ACTION_CLASSES}
              >
                {downloadingId === doc.id ? (
                  <Spinner size="sm" />
                ) : (
                  <FiDownload className="h-4 w-4" />
                )}
              </button>
            </li>
          ))}
          {safeLinks.map((link) => (
            <li key={link.id} className={ROW_CLASSES}>
              <FaFileLines className="h-5 w-5 shrink-0 text-blue-600" />
              <span className="min-w-0 flex-1 truncate font-semibold text-neutral-900 dark:text-white">
                Lien {link.label}
              </span>
              <a
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 font-semibold text-blue-700 hover:underline dark:text-blue-400"
              >
                Ouvrir
              </a>
              <span aria-hidden="true" className={ACTION_CLASSES}>
                <FiExternalLink className="h-4 w-4" />
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
