import { useMemo, useState } from 'react';
import { FaBriefcase } from 'react-icons/fa6';
import { FiCalendar, FiChevronDown } from 'react-icons/fi';
import { ConfirmModal } from '../components/ui/ConfirmModal';
import { ErrorBanner } from '../components/ui/ErrorBanner';
import { EmptyBox } from '../components/ui/EmptyBox';
import { Modal } from '../components/ui/Modal';
import { ListSkeleton, StatsSkeleton } from '../components/ui/Skeleton';
import {
  ApplicationFilterTabs,
  type ApplicationFilterValue,
} from '../features/applications/ApplicationFilterTabs';
import { ApplicationListItem } from '../features/applications/ApplicationListItem';
import { ApplicationStatsRow } from '../features/applications/ApplicationStatsRow';
import { ApplicationTrackingPanel } from '../features/applications/ApplicationTrackingPanel';
import { getApplicationStats } from '../features/applications/getApplicationStats';
import { DEMO_AUTH_ENABLED } from '../config/security';
import { SPLIT_VIEW_QUERY, useMediaQuery } from '../hooks/useMediaQuery';
import { useRemoteList } from '../hooks/useRemoteList';
import { applicationsApi } from '../services/applicationsApi';
import { triggerSafeBlobDownload } from '../services/axiosClient';
import type { Application } from '../types/application';

export function ApplicationsPage() {
  const [applications, setApplications, loading] = useRemoteList(applicationsApi.list);
  const [withdrawing, setWithdrawing] = useState(false);
  const [activeTab, setActiveTab] = useState<ApplicationFilterValue>('Toutes');
  const [selectedId, setSelectedId] = useState<string | null>('');
  const [sortBy, setSortBy] = useState<'recent' | 'oldest' | 'company'>('recent');
  const [downloading, setDownloading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [withdrawTarget, setWithdrawTarget] = useState<Application | null>(null);

  const stats = useMemo(() => getApplicationStats(applications), [applications]);

  const filtered = useMemo(() => {
    if (activeTab === 'Toutes') return applications;
    return applications.filter((a) => a.status === activeTab);
  }, [applications, activeTab]);

  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      if (sortBy === 'company') return a.company.localeCompare(b.company);
      const byDate = b.appliedAt.localeCompare(a.appliedAt);
      return sortBy === 'oldest' ? -byDate : byDate;
    });
  }, [filtered, sortBy]);

  // selectedId vaut null quand le panneau de détails a été fermé
  const selectedApp =
    selectedId === null ? null : (sorted.find((a) => a.id === selectedId) ?? sorted[0] ?? null);

  // Écran étroit : le détail s'ouvre en feuille, uniquement sur demande
  const splitView = useMediaQuery(SPLIT_VIEW_QUERY);
  const sidePanelApp = splitView ? selectedApp : null;
  const sheetApp = splitView ? null : sorted.find((a) => a.id === selectedId);

  const handleDownloadPdf = async (app: Application) => {
    setDownloading(true);
    try {
      const blob = await applicationsApi.downloadReceiptPdf(app.id);
      triggerSafeBlobDownload(blob, `candidature_${app.company}.pdf`);
    } catch {
      if (DEMO_AUTH_ENABLED) {
        const fallback = new Blob(
          [
            `StageConnect - Récépissé de candidature\nEntreprise: ${app.company}\nPoste: ${app.position}\nStatut: ${app.status}\nDate: ${app.appliedAt}`,
          ],
          { type: 'application/pdf' },
        );
        triggerSafeBlobDownload(fallback, `candidature_${app.company}.pdf`);
      } else {
        // Aucun faux document : l'étudiant doit savoir que le récépissé n'a pas été obtenu
        setActionError('Le récépissé n’a pas pu être téléchargé. Réessayez dans un instant.');
      }
    } finally {
      setDownloading(false);
    }
  };

  const handleConfirmWithdraw = async () => {
    if (!withdrawTarget) return;
    setWithdrawing(true);
    try {
      await applicationsApi.withdraw(withdrawTarget.id);
      setApplications((prev) => prev.filter((a) => a.id !== withdrawTarget.id));
    } catch {
      if (DEMO_AUTH_ENABLED) {
        setApplications((prev) => prev.filter((a) => a.id !== withdrawTarget.id));
      } else {
        setActionError('Votre candidature n’a pas pu être retirée. Réessayez dans un instant.');
      }
    } finally {
      setWithdrawTarget(null);
      setWithdrawing(false);
    }
  };

  return (
    <div className="space-y-5">
      <ErrorBanner message={actionError} onClose={() => setActionError(null)} />
      <header>
        <h1 className="flex items-center gap-3 text-2xl font-extrabold sm:gap-3.5 sm:text-3xl tracking-tight text-neutral-900 dark:text-white">
          <FaBriefcase className="h-6 w-6 shrink-0 sm:h-7 sm:w-7" />
          <span>Mes candidatures</span>
        </h1>
        <p className="mt-1.5 text-sm text-neutral-600 sm:text-base dark:text-neutral-400">
          Suivez l'évolution de vos demandes de stage.
        </p>
      </header>

      {loading ? <StatsSkeleton /> : <ApplicationStatsRow stats={stats} />}

      <div className="flex flex-col items-start gap-3 @3xl:flex-row @3xl:items-center @3xl:justify-between">
        <ApplicationFilterTabs activeTab={activeTab} onChange={setActiveTab} stats={stats} loading={loading} />
        <div className="relative flex items-center">
          <FiCalendar className="pointer-events-none absolute left-3.5 h-3.5 w-3.5 text-neutral-700 dark:text-neutral-300" />
          <select
            aria-label="Trier les candidatures"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="cursor-pointer appearance-none rounded-lg border border-neutral-200 bg-white py-2 pr-9 pl-10 text-xs font-medium text-neutral-800 focus:border-neutral-400 focus:outline-none dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-200"
          >
            <option value="recent">Plus récentes</option>
            <option value="oldest">Plus anciennes</option>
            <option value="company">Entreprise (A-Z)</option>
          </select>
          <FiChevronDown className="pointer-events-none absolute right-3 h-3.5 w-3.5 text-neutral-500" />
        </div>
      </div>

      {loading ? (
        <ListSkeleton rows={5} />
      ) : filtered.length === 0 ? (
        <EmptyBox
          title="Aucune candidature dans cette catégorie"
          description="Vos candidatures correspondant au filtre sélectionné apparaîtront ici."
        />
      ) : (
        <div
          className={`grid grid-cols-1 items-start gap-3 ${sidePanelApp ? 'grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]!' : ''}`}
        >
          <div className="space-y-2.5">
            {sorted.map((app) => (
              <ApplicationListItem
                key={app.id}
                application={app}
                selected={(sidePanelApp ?? sheetApp)?.id === app.id}
                onSelect={(item) => setSelectedId(item.id)}
              />
            ))}
          </div>
          {sidePanelApp && (
            <ApplicationTrackingPanel
              application={sidePanelApp}
              downloading={downloading}
              onClose={() => setSelectedId(null)}
              onDownloadPdf={handleDownloadPdf}
              onRequestWithdraw={setWithdrawTarget}
            />
          )}
        </div>
      )}

      {sheetApp && (
        <Modal label="Détails de la candidature" onClose={() => setSelectedId('')}>
          <ApplicationTrackingPanel
            application={sheetApp}
            downloading={downloading}
            onClose={() => setSelectedId('')}
            onDownloadPdf={handleDownloadPdf}
            onRequestWithdraw={setWithdrawTarget}
          />
        </Modal>
      )}

      <ConfirmModal
        open={Boolean(withdrawTarget)}
        title="Retirer cette candidature ?"
        message={`Êtes-vous sûr de vouloir retirer votre candidature pour "${withdrawTarget?.position ?? ''}" chez ${withdrawTarget?.company ?? ''} ?`}
        confirmLabel="Retirer"
        danger
        loading={withdrawing}
        onConfirm={handleConfirmWithdraw}
        onCancel={() => setWithdrawTarget(null)}
      />
    </div>
  );
}
