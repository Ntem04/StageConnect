import { useEffect, useState } from 'react';
import { FiSettings } from 'react-icons/fi';
import { PageTitle } from '../components/ui/PageTitle';
import { CardSkeleton } from '../components/ui/Skeleton';
import { AccountInfoForm } from '../features/settings/AccountInfoForm';
import {
  AccountSummaryCard,
  AccountSummarySkeleton,
} from '../features/settings/AccountSummaryCard';
import { ChangePasswordForm } from '../features/settings/ChangePasswordForm';
import { AboutCard, AppearanceCard, DownloadsCard } from '../features/settings/ExtraSettingsCards';
import { NotificationPrefsForm } from '../features/settings/NotificationPrefsForm';
import {
  SettingsSidebar,
  type SettingsSection,
} from '../features/settings/SettingsSidebar';
import { useAuth } from '../hooks/useAuth';
import { authApi } from '../services/authApi';
import { notificationsApi } from '../services/notificationsApi';
import type { NotificationPreferences } from '../types/notification';
import type { StudentProfile } from '../types/student';

const DEFAULT_PREFERENCES: NotificationPreferences = {
  emailEnabled: true,
  platformEnabled: true,
  smsEnabled: false,
  frequency: 'immediate',
  applicationUpdates: true,
  newOffersAlert: true,
  securityAlerts: true,
};

export function SettingsPage() {
  const { student, updateLocalProfile, isProfileLoading } = useAuth();
  const [activeSection, setActiveSection] = useState<SettingsSection>('account');
  const [editingProfile, setEditingProfile] = useState(false);
  const [preferences, setPreferences] =
    useState<NotificationPreferences>(DEFAULT_PREFERENCES);
  const [preferencesLoading, setPreferencesLoading] = useState(true);

  useEffect(() => {
    let active = true;
    notificationsApi
      .getPreferences()
      .then((data) => {
        if (active && data) setPreferences({ ...DEFAULT_PREFERENCES, ...data });
      })
      .catch(() => {
        // Backend indisponible : préférences par défaut
      })
      .finally(() => {
        if (active) setPreferencesLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (!student) return null;

  const handleSaveAccount = async (patch: Partial<StudentProfile>) => {
    try {
      const updated = await authApi.updateProfile(patch);
      updateLocalProfile(updated);
    } catch {
      updateLocalProfile(patch);
    }
  };

  const handleUploadAvatar = async (file: File) => {
    const { avatarUrl } = await authApi.uploadAvatar(file);
    updateLocalProfile({ avatarUrl });
  };

  const handleChangePassword = async (currentPassword: string, newPassword: string) => {
    await authApi.changePassword({ currentPassword, newPassword });
  };

  const handleSavePreferences = async (next: NotificationPreferences) => {
    const saved = await notificationsApi.updatePreferences(next);
    setPreferences({ ...next, ...saved });
  };

  const show = (section: SettingsSection) =>
    activeSection === 'account' || activeSection === section;

  return (
    <div className="space-y-5">
      <PageTitle
        icon={<FiSettings />}
        title="Paramètres"
        description="Gérez vos informations et personnalisez votre expérience sur StageConnect."
      />

      <div className="grid grid-cols-1 items-start gap-4 @4xl:grid-cols-[15.5rem_minmax(0,1fr)] @4xl:gap-5">
        <SettingsSidebar activeSection={activeSection} onChange={setActiveSection} />

        <div className="min-w-0 space-y-4">
          {activeSection === 'account' &&
            (isProfileLoading ? (
              <AccountSummarySkeleton />
            ) : (
              <>
                <AccountSummaryCard
                  student={student}
                  editing={editingProfile}
                  onToggleEdit={() => setEditingProfile((prev) => !prev)}
                  onUploadAvatar={handleUploadAvatar}
                />
                {editingProfile && (
                  <AccountInfoForm student={student} onSave={handleSaveAccount} />
                )}
              </>
            ))}

          {show('security') && <ChangePasswordForm onChangePassword={handleChangePassword} />}

          {show('notifications') &&
            (preferencesLoading ? (
              <CardSkeleton lines={4} />
            ) : (
              <NotificationPrefsForm preferences={preferences} onSave={handleSavePreferences} />
            ))}

          {activeSection === 'appearance' && <AppearanceCard />}
          {activeSection === 'downloads' &&
            (isProfileLoading ? (
              <CardSkeleton lines={4} />
            ) : (
              <DownloadsCard documents={student.documents} />
            ))}
          {activeSection === 'about' && <AboutCard />}
        </div>
      </div>
    </div>
  );
}
