import { useState, type FormEvent } from 'react';
import { ActionButton } from '../../components/ui/ActionButton';
import type { StudentProfile } from '../../types/student';

interface AccountInfoFormProps {
  student: StudentProfile;
  onSave: (patch: Partial<StudentProfile>) => Promise<void>;
}

const MATRICULE_REGEX = /^[A-Za-z0-9-]{5,20}$/;

export function AccountInfoForm({ student, onSave }: AccountInfoFormProps) {
  const [firstName, setFirstName] = useState(student.firstName);
  const [lastName, setLastName] = useState(student.lastName);
  const [matricule, setMatricule] = useState(student.matricule);
  const [phone, setPhone] = useState(student.phone);
  const [city, setCity] = useState(student.city);
  const [level, setLevel] = useState(student.level);
  const [fieldOfStudy, setFieldOfStudy] = useState(student.fieldOfStudy);
  const [school, setSchool] = useState(student.school);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const normalizedMatricule = matricule.trim().toUpperCase();
    if (!MATRICULE_REGEX.test(normalizedMatricule)) {
      setSavedMessage(null);
      setErrorMessage('Veuillez saisir un matricule valide (5 à 20 caractères alphanumériques).');
      return;
    }

    setErrorMessage(null);
    setSaving(true);
    setSavedMessage(null);
    try {
      await onSave({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        fullName: lastName.trim() || firstName.trim(),
        matricule: normalizedMatricule,
        phone: phone.trim(),
        city: city.trim(),
        level: level.trim(),
        fieldOfStudy: fieldOfStudy.trim(),
        school: school.trim(),
      });
      setMatricule(normalizedMatricule);
      setSavedMessage('Informations personnelles mises à jour.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-xs dark:border-neutral-800 dark:bg-neutral-950"
    >
      <div>
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          Informations personnelles
        </h2>
        <p className="text-xs text-slate-500 dark:text-neutral-400">
          Mettez à jour vos coordonnées académiques et de contact.
        </p>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-lg border border-red-400 bg-white px-3.5 py-2 text-xs font-medium text-red-600 dark:border-red-700 dark:bg-neutral-950 dark:text-red-400"
        >
          {errorMessage}
        </div>
      )}

      {savedMessage && (
        <div
          role="status"
          className="rounded-lg border border-emerald-400 bg-white px-3.5 py-2 text-xs font-medium text-emerald-600 dark:border-emerald-700 dark:bg-neutral-950 dark:text-emerald-400"
        >
          {savedMessage}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-neutral-300">
            Matricule
          </label>
          <input
            type="text"
            required
            value={matricule}
            onChange={(e) => setMatricule(e.target.value)}
            placeholder="Ex. : 19G00123"
            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm uppercase text-slate-900 focus:outline-none dark:border-neutral-700 dark:bg-neutral-900 dark:text-white"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-neutral-300">
            Établissement
          </label>
          <input
            type="text"
            value={school}
            onChange={(e) => setSchool(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:outline-none dark:border-neutral-700 dark:bg-neutral-900 dark:text-white"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-neutral-300">
            Prénom
          </label>
          <input
            type="text"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:outline-none dark:border-neutral-700 dark:bg-neutral-900 dark:text-white"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-neutral-300">
            Nom affiché
          </label>
          <input
            type="text"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:outline-none dark:border-neutral-700 dark:bg-neutral-900 dark:text-white"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-neutral-300">
            Téléphone
          </label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:outline-none dark:border-neutral-700 dark:bg-neutral-900 dark:text-white"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-neutral-300">
            Ville
          </label>
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:outline-none dark:border-neutral-700 dark:bg-neutral-900 dark:text-white"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-neutral-300">
            Niveau
          </label>
          <input
            type="text"
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:outline-none dark:border-neutral-700 dark:bg-neutral-900 dark:text-white"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-neutral-300">
            Filière
          </label>
          <input
            type="text"
            value={fieldOfStudy}
            onChange={(e) => setFieldOfStudy(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:outline-none dark:border-neutral-700 dark:bg-neutral-900 dark:text-white"
          />
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <ActionButton type="submit" loading={saving}>
          Enregistrer les modifications
        </ActionButton>
      </div>
    </form>
  );
}
