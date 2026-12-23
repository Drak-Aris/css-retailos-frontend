/**
 * Règles de validation des saisies, partagées par tous les formulaires.
 * Les mêmes règles doivent être appliquées par le backend (backend_specs.md §0 « Règles de saisie ») :
 * la vérification côté navigateur sert le confort de l'utilisateur, pas la sécurité.
 */

export const EMAIL_DOMAIN = 'gmail.com'
export const PASSWORD_MIN = 8
export const PASSWORD_MAX = 64

/** E-mail normalisé tel qu'il est envoyé au backend. */
export const normalizeEmail = (v: string) => v.trim().toLowerCase()

/** Adresse Gmail : partie locale de 6 à 30 caractères (lettres, chiffres, points), sans point au début, à la fin ni doublé. */
const GMAIL_RE = /^[a-z0-9](?:[a-z0-9.]{4,28})[a-z0-9]@gmail\.com$/

export function validateEmail(raw: string): string | undefined {
  const v = normalizeEmail(raw)
  if (!v) return "L'adresse e-mail est requise."
  if (!/^[^\s@]+@[^\s@]+$/.test(v)) return 'Adresse e-mail invalide.'
  if (!v.endsWith(`@${EMAIL_DOMAIN}`)) return `Seules les adresses @${EMAIL_DOMAIN} sont acceptées.`
  if (v.includes('..') || !GMAIL_RE.test(v))
    return 'Adresse Gmail invalide (6 à 30 caractères : lettres, chiffres et points avant @gmail.com).'
  return undefined
}

export interface PasswordCheck {
  label: string
  ok: boolean
  /** Message affiché sous le champ si ce critère est le premier non respecté. */
  error: string
}

export function passwordChecks(v: string): PasswordCheck[] {
  return [
    {
      label: `${PASSWORD_MIN} à ${PASSWORD_MAX} caractères`,
      ok: v.length >= PASSWORD_MIN && v.length <= PASSWORD_MAX,
      error: `Le mot de passe doit contenir ${PASSWORD_MIN} à ${PASSWORD_MAX} caractères.`,
    },
    { label: 'Une lettre majuscule', ok: /[A-Z]/.test(v), error: 'Ajoutez au moins une lettre majuscule.' },
    { label: 'Une lettre minuscule', ok: /[a-z]/.test(v), error: 'Ajoutez au moins une lettre minuscule.' },
    { label: 'Un chiffre', ok: /\d/.test(v), error: 'Ajoutez au moins un chiffre.' },
    { label: 'Un caractère spécial (!@#$…)', ok: /[^A-Za-z0-9\s]/.test(v), error: 'Ajoutez au moins un caractère spécial (!@#$…).' },
    { label: 'Aucun espace', ok: v.length > 0 && !/\s/.test(v), error: 'Le mot de passe ne doit pas contenir d\'espace.' },
  ]
}

/** Politique de mot de passe pour la création (inscription). La connexion vérifie seulement la présence. */
export function validateNewPassword(v: string): string | undefined {
  if (!v) return 'Le mot de passe est requis.'
  const missing = passwordChecks(v).find((c) => !c.ok)
  return missing?.error
}

/** Prénom / nom : lettres (accents compris), espaces, apostrophes et tirets, 2 à 50 caractères. */
export function validatePersonName(v: string, label: 'Prénom' | 'Nom'): string | undefined {
  const t = v.trim()
  if (!t) return `${label} requis.`
  if (t.length < 2 || t.length > 50) return `${label} : 2 à 50 caractères.`
  if (!/^[\p{L}][\p{L}' -]*$/u.test(t)) return `${label} : lettres, espaces, apostrophes et tirets uniquement.`
  return undefined
}

/** Téléphone facultatif : « + » optionnel puis 8 à 15 chiffres (espaces, points et tirets tolérés). */
export function validatePhone(v: string): string | undefined {
  const t = v.trim()
  if (!t) return undefined
  if (!/^\+?[\d\s.-]+$/.test(t)) return 'Numéro invalide : chiffres, espaces et « + » uniquement.'
  const digits = t.replace(/\D/g, '').length
  if (digits < 8 || digits > 15) return 'Numéro invalide : 8 à 15 chiffres.'
  return undefined
}

/** Texte libre requis avec longueur maximale (adresse, ville…). */
export function validateRequiredText(v: string, message: string, max = 120): string | undefined {
  const t = v.trim()
  if (!t) return message
  if (t.length > max) return `${max} caractères maximum.`
  return undefined
}
