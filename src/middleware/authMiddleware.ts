import { z } from 'zod';
import type { StudentProfile } from '../types/student';

const MATRICULE_REGEX = /^[A-Za-z0-9-]{5,20}$/;
// Mot de passe : 12 caractères minimum (recommandations ANSSI), 128 maximum (déni de service)
const STRONG_PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{12,128}$/;
const NAME_REGEX = /^[\p{L}\p{M}][\p{L}\p{M}' .-]{0,79}$/u;
const PHONE_REGEX = /^\+?\d[\d ().-]{5,19}$/;

const emailSchema = z.email('Veuillez saisir une adresse email valide.').max(254);

export const forgotPasswordSchema = z.object({ email: emailSchema.trim() });

export const resetPasswordSchema = z
  .object({
    newPassword: z
      .string()
      .regex(
        STRONG_PASSWORD_REGEX,
        'Le mot de passe doit contenir au moins 12 caractères, une majuscule, une minuscule et un chiffre.',
      ),
    confirmation: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmation, {
    message: 'Les deux mots de passe ne correspondent pas.',
    path: ['confirmation'],
  });

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Saisissez votre adresse e-mail ou votre matricule.')
    .max(254, 'Identifiant trop long.')
    .refine(
      (value) => emailSchema.safeParse(value).success || MATRICULE_REGEX.test(value),
      'Saisissez une adresse e-mail ou un matricule valide.',
    ),
  password: z
    .string()
    .min(1, 'Saisissez votre mot de passe.')
    .max(128, 'Mot de passe trop long.'),
});

export const registerSchema = z.object({
  firstName: z.string().trim().regex(NAME_REGEX, 'Veuillez renseigner votre prénom.'),
  lastName: z.string().trim().regex(NAME_REGEX, 'Veuillez renseigner votre nom.'),
  matricule: z
    .string()
    .trim()
    .regex(MATRICULE_REGEX, 'Veuillez renseigner un matricule valide (5 à 20 caractères).'),
  email: emailSchema,
  phone: z
    .string()
    .trim()
    .refine((value) => value === '' || PHONE_REGEX.test(value), 'Veuillez saisir un numéro de téléphone valide.'),
  level: z.string().trim().min(1).max(80),
  // Absente du formulaire d'inscription : à compléter ensuite dans les paramètres
  fieldOfStudy: z.string().trim().max(120),
  school: z.string().trim().min(1).max(120),
  acceptedTerms: z.literal(true, { error: "Vous devez accepter les conditions d'utilisation." }),
  password: z
    .string()
    .regex(
      STRONG_PASSWORD_REGEX,
      'Le mot de passe doit contenir au moins 12 caractères, une majuscule, une minuscule et un chiffre.',
    ),
});

export const studentSessionSchema = z
  .object({
    id: z.string().trim().min(1),
    email: z.string().trim().optional(),
    matricule: z.string().trim().optional(),
  })
  .refine((data) => Boolean(data.email) || Boolean(data.matricule), {
    message: 'Session étudiante incomplète.',
  });

export type AuthSessionResult =
  | { authenticated: true; student: StudentProfile }
  | { authenticated: false };

/**
 * Middleware Zod : vérifie qu'un profil étudiant conforme, reçu du serveur, est chargé avant
 * d'autoriser l'accès à l'espace protégé. La session elle-même est un cookie HttpOnly que ce code
 * ne voit pas : un profil n'existe ici que si le serveur l'a renvoyé avec ce cookie.
 * Contrôle d'interface uniquement : l'autorisation réelle reste celle du serveur.
 */
export function validateAuthSession(student: StudentProfile | null): AuthSessionResult {
  const studentCheck = studentSessionSchema.safeParse(student);
  if (!studentCheck.success || !student) {
    return { authenticated: false };
  }

  return { authenticated: true, student };
}

/** Réponse du serveur à vérifier avant de la traiter comme un profil étudiant (CWE-20). */
export function isStudentProfile(value: unknown): value is StudentProfile {
  return studentSessionSchema.safeParse(value).success;
}
