import { useState, type ChangeEvent, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/contexts'
import { SelectField, TextField } from '../components/ui/FormField'
import { figmaAssetUrl } from '../components/ui/figmaAssets'
import type { SignupRequestDto } from '../types/auth'
import { COUNTRIES, EMAIL_RE, errorMessage } from './formUtils'
import './auth.css'

type Field = keyof SignupRequestDto
type Errors = Partial<Record<Field, string>>

const empty: SignupRequestDto = {
  firstName: '',
  lastName: '',
  email: '',
  password: '',
  address: '',
  city: '',
  district: '',
  country: '',
}

function validate(v: SignupRequestDto): Errors {
  const e: Errors = {}
  if (!v.firstName.trim()) e.firstName = 'Prénom requis.'
  if (!v.lastName.trim()) e.lastName = 'Nom requis.'
  if (!v.email.trim()) e.email = 'E-mail requis.'
  else if (!EMAIL_RE.test(v.email.trim())) e.email = 'E-mail invalide.'
  if (v.password.length < 8) e.password = '8 caractères minimum.'
  if (!v.address.trim()) e.address = 'Adresse requise.'
  if (!v.city.trim()) e.city = 'Ville requise.'
  if (!v.country) e.country = 'Sélectionnez un pays.'
  return e
}

export default function SignupPage() {
  const { signup } = useAuth()
  const navigate = useNavigate()
  const [values, setValues] = useState<SignupRequestDto>(empty)
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const bind = (name: Field) => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      setValues((v) => ({ ...v, [name]: e.target.value }))
      if (errors[name]) setErrors((er) => ({ ...er, [name]: undefined }))
    },
  })

  const onSubmit = async (ev: FormEvent) => {
    ev.preventDefault()
    const e = validate(values)
    setErrors(e)
    setFormError(null)
    if (Object.keys(e).length) return
    setSubmitting(true)
    try {
      await signup(values)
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
            <TextField label="Prénom" placeholder="Jean" autoComplete="given-name" {...bind('firstName')} />
            <TextField label="Nom" placeholder="Dupont" autoComplete="family-name" {...bind('lastName')} />
          </div>
          <TextField label="E-mail" type="email" placeholder="jean.dupont@email.com" autoComplete="email" {...bind('email')} />
          <TextField
            label="Mot de passe"
            type="password"
            placeholder="8 caractères min."
            autoComplete="new-password"
            {...bind('password')}
          />

          <h3 className="signup__section">Localisation</h3>

          <TextField label="Adresse" placeholder="123 rue du Commerce" autoComplete="street-address" {...bind('address')} />
          <div className="signup__row">
            <TextField label="Ville" placeholder="Paris" autoComplete="address-level2" {...bind('city')} />
            <TextField label="Commune" placeholder="Arrondissement / Quartier" autoComplete="address-level3" {...bind('district')} />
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
