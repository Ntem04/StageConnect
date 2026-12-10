import { axiosClient } from './axiosClient';
import type { NotificationPreferences, StudentNotification } from '../types/notification';

export const notificationsApi = {
  async list(): Promise<StudentNotification[]> {
    const { data } = await axiosClient.get<StudentNotification[]>('/notifications');
    return data;
  },

  async markAsRead(notificationId: string): Promise<void> {
    await axiosClient.patch(`/notifications/${encodeURIComponent(notificationId)}/read`);
  },

  async markAllAsRead(): Promise<void> {
    await axiosClient.post('/notifications/read-all');
  },

  async getPreferences(): Promise<NotificationPreferences> {
    const { data } = await axiosClient.get<NotificationPreferences>('/notifications/preferences');
    return data;
  },

  async updatePreferences(
    preferences: NotificationPreferences,
  ): Promise<NotificationPreferences> {
    const { data } = await axiosClient.put<NotificationPreferences>(
      '/notifications/preferences',
      preferences,
    );
    return data;
  },
};
