export type NotificationCategory = 'application' | 'offer' | 'profile' | 'system';

export type NotificationPeriod = "Aujourd'hui" | 'Cette semaine' | 'Plus ancien';

export interface StudentNotification {
  id: string;
  title: string;
  message: string;
  category: NotificationCategory;
  period: NotificationPeriod;
  relativeTime: string;
  createdAt: string;
  read: boolean;
  actionLabel?: string;
  actionRoute?: string;
  /** Pictogramme précis ; déduit de la catégorie à défaut. */
  icon?: 'application' | 'review' | 'offer' | 'generated' | 'document' | 'info';
  company?: string;
  /** Encadré vert du détail (ex. candidature acceptée). */
  highlight?: { title: string; text: string };
  details?: { position?: string; company?: string; startDate?: string; duration?: string };
}

export interface NotificationPreferences {
  emailEnabled: boolean;
  platformEnabled: boolean;
  smsEnabled: boolean;
  frequency: 'immediate' | 'daily' | 'weekly';
  applicationUpdates: boolean;
  newOffersAlert: boolean;
  securityAlerts: boolean;
}
