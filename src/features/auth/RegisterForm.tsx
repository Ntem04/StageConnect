import { useState, type FormEvent, type ReactNode } from 'react';
import { FaIdCard } from 'react-icons/fa6';
import { FcGoogle } from 'react-icons/fc';
import { FiChevronDown } from 'react-icons/fi';
import {
  MdAccountBalance,
  MdEmail,
  MdLock,
  MdPerson,
  MdPersonAddAlt1,
  MdPhone,
  MdSchool,
  MdVisibility,
  MdVisibilityOff,
} from 'react-icons/md';
import { ActionButton } from '../../components/ui/ActionButton';
import { registerSchema } from '../../middleware/authMiddleware';
import { googleStartUrl } from '../../services/axiosClient';
import type { RegisterPayload } from '../../types/student';

interface RegisterFormProps {
  onSubmit: (payload: RegisterPayload) => Promise<void>;
  loading?: boolean;
  error?: string | null;
}

// En attendant les listes fournies par la base
export const LEVELS = ['BTS 1', 'BTS 2', 'Licence 1', 'Licence 2', 'Licence 3', 'Master 1', 'Master 2', 'Doctorat'];
export const SCHOOLS = [
  'ENSPD',
  'ENSPY',
  'IUT de Douala',
  'Université de Douala',
  'Université de Yaoundé I',
  'Université de Yaoundé II',
  'Université de Dschang',
  'Université de Buea',
  'Autre',
];

// Les cotes "lg:" reprennent la maquette (voir --u dans AuthShell)
const CONTROL_CLASSES =
  'h-11 w-full min-w-0 rounded-lg border border-neutral-200 bg-transparent pr-3 pl-14 text-sm text-neutral-900 placeholder:text-neutral-500 focus:border-orange-500 focus:outline-none lg:h-[calc(43*var(--u))] lg:pl-[calc(59*var(--u))] lg:text-[max(12px,calc(15.5*var(--u)))] dark:border-neutral-700 dark:text-white dark:placeholder:text-neutral-400';
const SMALL_TEXT = 'text-xs lg:text-[max(10px,calc(14.5*var(--u)))]';
const LINK_CLASSES = 'cursor-pointer text-orange-600 underline underline-offset-2 dark:text-orange-400';

function Field({ icon: Icon, children }: { icon: typeof MdPerson; children: ReactNode }) {
  return (
    <div className="relative min-w-0">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-1 left-0 flex w-11 items-center justify-center border-r border-neutral-200 text-neutral-800 lg:w-[calc(48*var(--u))] dark:border-neutral-700 dark:text-neutral-200"
      >
        <Icon className="h-4.5 w-4.5 lg:h-[calc(22*var(--u))] lg:w-[calc(22*var(--u))]" />
      </span>
      {children}
    </div>
  );
}

function PasswordField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <Field icon={MdLock}>
      <input
        type={visible ? 'text' : 'password'}
        autoComplete="new-password"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${CONTROL_CLASSES} pr-12`}
      />
      <button
        type="button"
        onClick={() => setVisible((prev) => !prev)}
        aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
        className="absolute top-1/2 right-2.5 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center text-neutral-800 dark:text-neutral-300"
      >
        {visible ? (
          <MdVisibility className="h-5 w-5 lg:h-[calc(23*var(--u))] lg:w-[calc(23*var(--u))]" />
        ) : (
          <MdVisibilityOff className="h-5 w-5 lg:h-[calc(23*var(--u))] lg:w-[calc(23*var(--u))]" />
        )}
      </button>
    </Field>
  );
}

function SelectField({
  icon,
  label,
  value,
  options,
  onChange,
}: {
  icon: typeof MdPerson;
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  return (
    <Field icon={icon}>
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${CONTROL_CLASSES} cursor-pointer appearance-none truncate pr-9 dark:[&>option]:bg-neutral-900 ${
          value ? '' : 'text-neutral-500! dark:text-neutral-400!'
        }`}
      >
        <option value="" disabled>
          {label}
        </option>
        {options.map((option) => (
          <option key={option} value={option} className="text-neutral-900 dark:text-white">
            {option}
          </option>
        ))}
      </select>
      <FiChevronDown className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-neutral-800 dark:text-neutral-300" />
    </Field>
  );
}

export function RegisterForm({ onSubmit, loading = false, error = null }: RegisterFormProps) {
  const [form, setForm] = useState<Omit<RegisterPayload, 'acceptedTerms'>>({
    firstName: '',
    lastName: '',
    matricule: '',
    email: '',
    phone: '',
    level: '',
    fieldOfStudy: '',
    school: '',
    password: '',
  });
  const [confirmation, setConfirmation] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const updateField = (key: keyof RegisterPayload, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setNotice(null);
    if (!form.level || !form.school) {
      setValidationError('Choisissez votre niveau d’études et votre établissement.');
      return;
    }
    const result = registerSchema.safeParse({ ...form, acceptedTerms: accepted });
    if (!result.success) {
      setValidationError(result.error.issues[0]?.message ?? 'Veuillez vérifier les champs saisis.');
      return;
    }
    if (form.password !== confirmation) {
      setValidationError('Les deux mots de passe ne correspondent pas.');
      return;
    }
    if (!accepted) {
      setValidationError('Vous devez accepter les conditions d’utilisation.');
      return;
    }
    setValidationError(null);
    await onSubmit(result.data);
  };

  const displayError = validationError ?? error;
  let message: ReactNode = null;
  if (displayError) {
    message = (
      <p role="alert" className="w-full text-center font-medium text-red-600 dark:text-red-400">
        {displayError}
      </p>
    );
  } else if (notice) {
    message = (
      <p role="status" className="w-full text-center text-neutral-700 dark:text-neutral-300">
        {notice}
      </p>
    );
  }
  const textInput = (
    key: 'lastName' | 'firstName' | 'matricule' | 'email' | 'phone',
    label: string,
    type: string,
    autoComplete: string,
  ) => (
    <input
      type={type}
      autoComplete={autoComplete}
      aria-label={label}
      placeholder={label}
      value={form[key]}
      onChange={(e) => updateField(key, e.target.value)}
      className={CONTROL_CLASSES}
    />
  );

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="space-y-3 lg:space-y-[calc(12*var(--u))]">
        <div className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-2 lg:gap-[calc(15*var(--u))]">
          <Field icon={MdPerson}>{textInput('lastName', 'Nom', 'text', 'family-name')}</Field>
          <Field icon={MdPerson}>{textInput('firstName', 'Prénom', 'text', 'given-name')}</Field>
        </div>
        <Field icon={FaIdCard}>{textInput('matricule', 'Matricule (ex: 19G00123)', 'text', 'off')}</Field>
        <Field icon={MdEmail}>{textInput('email', 'Adresse e-mail', 'email', 'email')}</Field>
        <Field icon={MdPhone}>{textInput('phone', 'Téléphone', 'tel', 'tel')}</Field>
        <div className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-2 lg:gap-[calc(15*var(--u))]">
          <SelectField
            icon={MdSchool}
            label="Niveau d’études"
            value={form.level}
            options={LEVELS}
            onChange={(value) => updateField('level', value)}
          />
          <SelectField
            icon={MdAccountBalance}
            label="Établissement"
            value={form.school}
            options={SCHOOLS}
            onChange={(value) => updateField('school', value)}
          />
        </div>
        <PasswordField
          label="Mot de passe"
          value={form.password}
          onChange={(value) => updateField('password', value)}
        />
        <PasswordField label="Confirmer le mot de passe" value={confirmation} onChange={setConfirmation} />
      </div>

      <div className={`mt-3 flex items-start gap-3 text-neutral-800 lg:mt-[calc(8*var(--u))] dark:text-neutral-200 ${SMALL_TEXT}`}>
        <input
          type="checkbox"
          id="register-terms"
          checked={accepted}
          onChange={(e) => setAccepted(e.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-orange-500"
        />
        <p>
          <label htmlFor="register-terms" className="cursor-pointer">
            J’accepte
          </label>{' '}
          les{' '}
          <button
            type="button"
            onClick={() => setNotice('Les conditions d’utilisation ne sont pas encore publiées.')}
            className={LINK_CLASSES}
          >
            conditions d’utilisation
          </button>{' '}
          et la{' '}
          <button
            type="button"
            onClick={() => setNotice('La politique de confidentialité n’est pas encore publiée.')}
            className={LINK_CLASSES}
          >
            politique de confidentialité
          </button>
          .
        </p>
      </div>

      <ActionButton
        type="submit"
        loading={loading}
        icon={<MdPersonAddAlt1 className="h-5 w-5 lg:h-[calc(25*var(--u))] lg:w-[calc(25*var(--u))]" />}
        className="mt-4 h-11 w-full gap-3! border-orange-500! bg-orange-500! font-bold! text-white! hover:bg-orange-600! lg:mt-[calc(14*var(--u))] lg:h-[calc(43*var(--u))] lg:py-0! lg:text-[max(13px,calc(18*var(--u)))]!"
      >
        S’inscrire
      </ActionButton>

      {/* Les messages prennent la place du séparateur : la carte ne s'allonge pas */}
      <div
        className={`mt-3 flex min-h-5 items-center gap-4 text-neutral-500 lg:mt-[calc(9*var(--u))] lg:min-h-[calc(18*var(--u))] dark:text-neutral-400 ${SMALL_TEXT}`}
      >
        {message ?? (
          <>
            <span className="h-px flex-1 bg-neutral-200 dark:bg-neutral-800" />
            Ou inscrivez-vous avec
            <span className="h-px flex-1 bg-neutral-200 dark:bg-neutral-800" />
          </>
        )}
      </div>

      <button
        type="button"
        onClick={() => window.location.assign(googleStartUrl())}
        className="mt-3 flex h-11 w-full cursor-pointer items-center justify-center gap-3 rounded-lg border border-neutral-200 text-sm font-medium text-neutral-900 hover:bg-white lg:mt-[calc(7*var(--u))] lg:h-[calc(43*var(--u))] lg:text-[max(12px,calc(17*var(--u)))] dark:border-neutral-700 dark:text-white dark:hover:bg-neutral-900"
      >
        <FcGoogle className="h-5 w-5 lg:h-[calc(25*var(--u))] lg:w-[calc(25*var(--u))]" />
        Continuer avec Google
      </button>
    </form>
  );
}
