import { useState, type ChangeEvent, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/contexts'
import { SelectField, TextField } from '../components/ui/FormField'
import { PasswordChecklist } from '../components/ui/PasswordChecklist'
import { figmaAssetUrl } from '../components/ui/figmaAssets'
import type { SignupRequestDto } from '../types/auth'
import {
  normalizeEmail,
  validateEmail,
  validateNewPassword,
  validatePersonName,
  validateRequiredText,
} from '../utils/validation'
import { COUNTRIES, errorMessage } from './formUtils'
import './auth.css'

/** Valeurs du formulaire : la confirmation du mot de passe reste côté navigateur (jamais envoyée à l'API). */
type FormValues = SignupRequestDto & { confirmPassword: string }
type Field = keyof FormValues
type Errors = Partial<Record<Field, string>>

const empty: FormValues = {
  firstName: '',
  lastName: '',
  email: '',
  password: '',
  confirmPassword: '',
  address: '',
  city: '',
  district: '',
  country: 'CM', // seul pays disponible
}

const FIELDS = Object.keys(empty) as Field[]

/** Message d'erreur d'un champ (undefined si valide). Appelé à chaque frappe pour la vérification en direct. */
function validateField(name: Field, v: FormValues): string | undefined {
  switch (name) {
    case 'firstName':
      return validatePersonName(v.firstName, 'Prénom')
    case 'lastName':
      return validatePersonName(v.lastName, 'Nom')
    case 'email':
      return validateEmail(v.email)
    case 'password':
      return validateNewPassword(v.password)
    case 'confirmPassword':
      if (!v.confirmPassword) return 'Confirmez votre mot de passe.'
      return v.confirmPassword === v.password ? undefined : 'Les mots de passe ne correspondent pas.'
    case 'address':
      return validateRequiredText(v.address, 'Adresse requise.', 200)
    case 'city':
      return validateRequiredText(v.city, 'Ville requise.', 80)
    case 'district':
      return v.district.trim().length > 80 ? '80 caractères maximum.' : undefined
    case 'country':
      return v.country ? undefined : 'Sélectionnez un pays.'
  }
}

function validate(v: FormValues): Errors {
  const e: Errors = {}
  for (const name of FIELDS) {
    const msg = validateField(name, v)
    if (msg) e[name] = msg
  }
  return e
}

export default function SignupPage() {
  const { signup } = useAuth()
  const navigate = useNavigate()
  const [values, setValues] = useState<FormValues>(empty)
  const [errors, setErrors] = useState<Errors>({})
  // Un champ est vérifié en direct dès qu'il a été quitté une fois (ou après une tentative d'envoi).
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const bind = (name: Field) => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      const next = { ...values, [name]: e.target.value }
      setValues(next)
      if (touched[name]) setErrors((er) => ({ ...er, [name]: validateField(name, next) }))
      // Modifier le mot de passe revérifie la confirmation déjà saisie.
      if (name === 'password' && touched.confirmPassword)
        setErrors((er) => ({ ...er, confirmPassword: validateField('confirmPassword', next) }))
    },
    onBlur: () => {
      setTouched((t) => ({ ...t, [name]: true }))
      setErrors((er) => ({ ...er, [name]: validateField(name, values) }))
    },
  })

  const onSubmit = async (ev: FormEvent) => {
    ev.preventDefault()
    const e = validate(values)
    setErrors(e)
    setTouched(Object.fromEntries(FIELDS.map((k) => [k, true])))
    setFormError(null)
    if (Object.keys(e).length) return
    setSubmitting(true)
    try {
      await signup({
        password: values.password,
        country: values.country,
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        email: normalizeEmail(values.email),
        address: values.address.trim(),
        city: values.city.trim(),
        district: values.district.trim(),
      })
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setFormError(errorMessage(err))
      setSubmitting(false)
    }
  }

  return (
    <main className="signup" data-theme="light">
      <div className="signup__card animate-rise">
        <section className="signup__hero" aria-label="Présentation">
          <img src={figmaAssetUrl('Logo')} alt="C.S.S RetailOS" className="signup__logo" />
          <h1>Votre commerce, optimisé par l'IA.</h1>
          <p>Gérez vos produits et stocks avec la clarté d'un assistant intelligent toujours à vos côtés.</p>
          <img src={figmaAssetUrl('welcomeimagesignin')} alt="" className="signup__illustration" />
        </section>

        <form className="signup__form" onSubmit={onSubmit} noValidate>
          <div>
            <h2>Créer mon compte</h2>
            <p className="signup__subtitle">
              Déjà un compte ?<Link to="/login">Se connecter</Link>
            </p>
          </div>

          {formError && (
            <p className="form-alert" role="alert">
              {formError}
            </p>
          )}

          <div className="signup__row">
            <TextField label="Prénom" placeholder="Jean" autoComplete="given-name" maxLength={50} {...bind('firstName')} />
            <TextField label="Nom" placeholder="Dupont" autoComplete="family-name" maxLength={50} {...bind('lastName')} />
          </div>
          <TextField
            label="E-mail (Gmail)"
            type="email"
            placeholder="jean.dupont@gmail.com"
            autoComplete="email"
            maxLength={60}
            {...bind('email')}
          />
          <TextField
            label="Mot de passe"
            type="password"
            placeholder="Ex. : Boutique#2026"
            autoComplete="new-password"
            maxLength={64}
            {...bind('password')}
          />
          <PasswordChecklist value={values.password} />
          <TextField
            label="Confirmer le mot de passe"
            type="password"
            placeholder="Saisissez à nouveau le mot de passe"
            autoComplete="new-password"
            maxLength={64}
            {...bind('confirmPassword')}
          />

          <h3 className="signup__section">Localisation</h3>

          <TextField
            label="Adresse"
            placeholder="123 rue du Commerce"
            autoComplete="street-address"
            maxLength={200}
            {...bind('address')}
          />
          <div className="signup__row">
            <TextField label="Ville" placeholder="Douala" autoComplete="address-level2" maxLength={80} {...bind('city')} />
            <TextField
              label="Commune"
              placeholder="Akwa"
              autoComplete="address-level3"
              maxLength={80}
              {...bind('district')}
            />
          </div>
          <SelectField
            label="Pays"
            placeholder="Sélectionner"
            options={COUNTRIES}
            wrapperClassName="signup__country"
            autoComplete="country"
            {...bind('country')}
          />

          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting && <span className="spinner" aria-hidden />}
            {submitting ? 'Création…' : 'Créer mon compte'}
          </button>
        </form>
      </div>
    </main>
  )
}
