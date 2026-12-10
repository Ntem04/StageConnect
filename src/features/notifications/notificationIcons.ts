import { FaBell, FaBriefcase, FaCircleInfo, FaEye, FaFileLines, FaShieldHalved } from 'react-icons/fa6';
import type { NotificationCategory, StudentNotification } from '../../types/notification';

const ICONS = {
  application: FaBriefcase,
  review: FaEye,
  offer: FaBell,
  generated: FaShieldHalved,
  document: FaFileLines,
  info: FaCircleInfo,
};

const FALLBACK: Record<NotificationCategory, keyof typeof ICONS> = {
  application: 'application',
  offer: 'offer',
  profile: 'info',
  system: 'generated',
};

export function getNotificationIcon(notification: StudentNotification) {
  return ICONS[notification.icon ?? FALLBACK[notification.category]] ?? FaBell;
}

export const CATEGORY_LABELS: Record<NotificationCategory, string> = {
  application: 'Candidature',
  offer: 'Offre',
  profile: 'Profil',
  system: 'Système',
};
