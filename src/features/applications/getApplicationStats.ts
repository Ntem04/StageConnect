import type { Application, ApplicationStats, ApplicationStatus } from '../../types/application';

export function getApplicationStats(applications: Application[]): ApplicationStats {
  const count = (status: ApplicationStatus) =>
    applications.filter((a) => a.status === status).length;

  return {
    total: applications.length,
    pending: count('En attente'),
    viewed: count('Vue'),
    interview: count('En entretien'),
    accepted: count('Acceptée'),
    rejected: count('Refusée'),
  };
}
