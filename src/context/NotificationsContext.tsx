import {
  createContext,
  useEffect,
  useMemo,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react';
import { useLocation } from 'react-router-dom';
import { notificationsApi } from '../services/notificationsApi';
import type { StudentNotification } from '../types/notification';

export interface NotificationsContextValue {
  notifications: StudentNotification[];
  setNotifications: Dispatch<SetStateAction<StudentNotification[]>>;
  unreadCount: number;
  loading: boolean;
}

export const NotificationsContext = createContext<NotificationsContextValue | undefined>(undefined);

/** Liste partagée entre la page, le tableau de bord et les badges de navigation. */
export function NotificationsProvider({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const [notifications, setNotifications] = useState<StudentNotification[]>([]);
  const [loading, setLoading] = useState(true);

  // Actualisée en arrière-plan à chaque changement de page
  useEffect(() => {
    let active = true;
    notificationsApi
      .list()
      .then((data) => {
        if (active && Array.isArray(data)) setNotifications(data);
      })
      .catch(() => {
        // Backend indisponible : on garde la liste actuelle
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [pathname]);

  const value = useMemo(
    () => ({
      notifications,
      setNotifications,
      unreadCount: notifications.filter((n) => !n.read).length,
      loading,
    }),
    [notifications, loading],
  );

  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>;
}
