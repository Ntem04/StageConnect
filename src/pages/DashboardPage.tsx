import { CardSkeleton } from '../components/ui/Skeleton';
import { ScrollReveal } from '../components/ui/ScrollReveal';
import { AppliedInternshipsCard } from '../features/dashboard/AppliedInternshipsCard';
import { DashboardApplicationsBox } from '../features/dashboard/DashboardApplicationsBox';
import { DashboardProjectsPreview } from '../features/dashboard/DashboardProjectsPreview';
import { RecentNotificationsCard } from '../features/dashboard/RecentNotificationsCard';
import { StageRequestPromo } from '../features/dashboard/StageRequestPromo';
import { StudentSummaryCard } from '../features/dashboard/StudentSummaryCard';
import { getApplicationStats } from '../features/applications/getApplicationStats';
import { useAuth } from '../hooks/useAuth';
import { useNotifications } from '../hooks/useNotifications';
import { useRemoteList } from '../hooks/useRemoteList';
import { applicationsApi } from '../services/applicationsApi';
import { portfolioApi } from '../services/portfolioApi';

// Photo de la bannière convertie en WebP dans public/banniere.webp
const HERO_IMAGE_URL = '/banniere.webp';

export function DashboardPage() {
  const { student, isProfileLoading } = useAuth();
  const [projects, , projectsLoading] = useRemoteList(portfolioApi.listProjects);
  const [applications, , applicationsLoading] = useRemoteList(applicationsApi.list);
  const { notifications, loading: notificationsLoading } = useNotifications();

  if (!student) return null;

  return (
    <div className="space-y-4">
      {/* Bannière de bienvenue : pleine largeur, collée à la barre du haut */}
      <section className="relative -mx-4 -mt-4 mb-0 flex min-h-28 items-center px-4 sm:min-h-40 sm:-mx-6 sm:-mt-6 sm:px-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 hidden w-2/3 sm:block"
        >
          <img
            src={HERO_IMAGE_URL}
            alt=""
            width={900}
            height={160}
            decoding="async"
            fetchPriority="high"
            onError={(e) => {
              e.currentTarget.hidden = true;
            }}
            className="h-full w-full object-cover object-[center_30%]"
          />
          <div className="absolute inset-0 bg-linear-to-r from-(--bg-page) via-(--bg-page)/40 to-transparent" />
        </div>

        <div className="relative z-10">
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            Bonjour{student.firstName && `, ${student.firstName}`}
          </h1>
          <p className="mt-2 text-sm text-slate-700 sm:text-base dark:text-neutral-300">
            Suivez votre recherche de stage depuis votre espace étudiant
          </p>
        </div>
      </section>

      <ScrollReveal delayMs={40}>
        <div className="grid grid-cols-1 gap-3 @2xl:grid-cols-2 @5xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,1.55fr)]">
          {isProfileLoading ? (
            <>
              <CardSkeleton lines={6} />
              <CardSkeleton lines={6} />
            </>
          ) : (
            <StudentSummaryCard student={student} />
          )}
          <div className="grid min-w-0 @2xl:col-span-2 @5xl:col-span-1">
            {projectsLoading ? (
              <CardSkeleton lines={9} />
            ) : (
              <DashboardProjectsPreview projects={projects} />
            )}
          </div>
        </div>
      </ScrollReveal>

      <ScrollReveal delayMs={100}>
        <div className="grid grid-cols-1 items-start gap-4 @4xl:grid-cols-2">
          <div className="min-w-0 space-y-4">
            {applicationsLoading ? (
              <CardSkeleton lines={4} />
            ) : (
              <AppliedInternshipsCard applications={applications} />
            )}
            <StageRequestPromo />
          </div>
          <div className="min-w-0 space-y-4">
            {applicationsLoading ? (
              <CardSkeleton lines={3} />
            ) : (
              <DashboardApplicationsBox stats={getApplicationStats(applications)} />
            )}
            {notificationsLoading ? (
              <CardSkeleton lines={3} />
            ) : (
              <RecentNotificationsCard notifications={notifications} />
            )}
          </div>
        </div>
      </ScrollReveal>
    </div>
  );
}
