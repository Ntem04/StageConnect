import { useState, type FormEvent } from 'react';
import { FaBell } from 'react-icons/fa6';
import { FiBell, FiCheck, FiMail, FiPhone } from 'react-icons/fi';
import { ActionButton } from '../../components/ui/ActionButton';
import type { NotificationPreferences } from '../../types/notification';

interface NotificationPrefsFormProps {
  preferences: NotificationPreferences;
  onSave: (next: NotificationPreferences) => Promise<void>;
}

const CHANNELS = [
  { key: 'emailEnabled', label: 'Par email', icon: FiMail },
  { key: 'platformEnabled', label: 'Sur la plateforme', icon: FiBell },
  { key: 'smsEnabled', label: 'Par SMS', icon: FiPhone },
] as const;

export function NotificationPrefsForm({ preferences, onSave }: NotificationPrefsFormProps) {
  const [prefs, setPrefs] = useState<NotificationPreferences>(preferences);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<'saved' | 'failed' | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    setResult(null);
    try {
      await onSave(prefs);
      setResult('saved');
    } catch {
      setResult('failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="@container rounded-xl border border-neutral-200/80 bg-white p-4 sm:p-5 shadow-xs dark:border-neutral-800 dark:bg-neutral-950"
    >
      <h2 className="flex items-center gap-3 text-lg font-bold text-neutral-900 dark:text-white">
        <FaBell className="h-4.5 w-4.5" />
        Préférences de notification
      </h2>
      <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
        Choisissez comment vous souhaitez être informé.
      </p>

      <div className="mt-4 grid grid-cols-1 gap-6 @xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] @xl:gap-8">
        <div className="space-y-4 border-neutral-100 @xl:border-r @xl:pr-8 dark:border-neutral-800">
          {CHANNELS.map((channel) => (
            <label
              key={channel.key}
              className="flex cursor-pointer items-center gap-4 text-sm text-neutral-900 dark:text-white"
            >
              <channel.icon className="h-4 w-4" />
              <span className="flex-1">{channel.label}</span>
              <input
                type="checkbox"
                role="switch"
                checked={prefs[channel.key]}
                onChange={() => setPrefs((prev) => ({ ...prev, [channel.key]: !prev[channel.key] }))}
                className="peer sr-only"
              />
              <span
                aria-hidden="true"
                className="relative h-7 w-13 shrink-0 rounded-full bg-neutral-300 transition-colors after:absolute after:top-0.5 after:left-0.5 after:h-6 after:w-6 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:bg-orange-600 peer-checked:after:translate-x-6 peer-focus-visible:ring-2 peer-focus-visible:ring-orange-400 peer-focus-visible:ring-offset-2 dark:bg-neutral-700"
              />
            </label>
          ))}
        </div>

        <div>
          <label
            htmlFor="notification-frequency"
            className="mb-2 block text-base font-bold text-neutral-900 dark:text-white"
          >
            Fréquence des notifications
          </label>
          <select
            id="notification-frequency"
            value={prefs.frequency}
            onChange={(e) =>
              setPrefs((prev) => ({
                ...prev,
                frequency: e.target.value as NotificationPreferences['frequency'],
              }))
            }
            className="w-full rounded-lg border border-neutral-200 bg-white px-4 py-3 text-sm text-neutral-900 focus:outline-none dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
          >
            <option value="immediate">Immédiate</option>
            <option value="daily">Résumé quotidien</option>
            <option value="weekly">Résumé hebdomadaire</option>
          </select>
          <ActionButton
            type="submit"
            loading={saving}
            icon={<FiCheck className="h-4 w-4" />}
            className="mt-3 w-full py-3! font-bold!"
          >
            Enregistrer les préférences
          </ActionButton>
          {result === 'saved' && (
            <p role="status" className="mt-2 text-xs text-emerald-600 dark:text-emerald-400">
              Préférences enregistrées.
            </p>
          )}
          {result === 'failed' && (
            <p role="alert" className="mt-2 text-xs font-medium text-red-600 dark:text-red-400">
              Les préférences n’ont pas pu être enregistrées. Réessayez.
            </p>
          )}
        </div>
      </div>
    </form>
  );
}
