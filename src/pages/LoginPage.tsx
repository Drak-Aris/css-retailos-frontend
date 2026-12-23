import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/contexts'
import { TextField } from '../components/ui/FormField'
import { normalizeEmail, validateEmail } from '../utils/validation'
import { errorMessage } from './formUtils'
import './auth.css'

type Errors = Partial<Record<'email' | 'password', string>>

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/dashboard'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const validate = (): Errors => {
    const e: Errors = {}
    const emailError = validateEmail(email)
    if (emailError) e.email = emailError
    if (!password) e.password = 'Le mot de passe est requis.'
    return e
  }

  const onSubmit = async (ev: FormEvent) => {
    ev.preventDefault()
    const e = validate()
    setErrors(e)
    setFormError(null)
    if (Object.keys(e).length) return
    setSubmitting(true)
    try {
      await login({ email: normalizeEmail(email), password })
      navigate(from, { replace: true })
    } catch (err) {
      setFormError(errorMessage(err))
      setSubmitting(false)
    }
  }

  return (
    <main className="login" data-theme="light">
      <section className="login__hero" aria-label="Bienvenue">
        <div className="animate-rise">
          <h1>Bienvenue !</h1>
          <p>Connectez-vous pour gérer votre boutique</p>
        </div>
      </section>

      <section className="login__panel">
        <form className="login__form animate-rise" onSubmit={onSubmit} noValidate>
          <h2>Connexion</h2>

          {formError && (
            <p className="form-alert" role="alert">
              {formError}
            </p>
          )}

          <TextField
            label="Email"
            type="email"
            name="email"
            autoComplete="email"
            placeholder="votre.nom@gmail.com"
            value={email}
            maxLength={60}
            onChange={(e) => {
              setEmail(e.target.value)
              // Vérification en direct une fois qu'une erreur a été signalée.
              if (errors.email) setErrors((er) => ({ ...er, email: validateEmail(e.target.value) }))
            }}
            onBlur={() => email && setErrors((er) => ({ ...er, email: validateEmail(email) }))}
            error={errors.email}
          />
          <TextField
            label="Mot de passe"
            type="password"
            name="password"
            autoComplete="current-password"
            placeholder="Entrer votre mot de passe"
            value={password}
            maxLength={64}
            onChange={(e) => {
              setPassword(e.target.value)
              if (errors.password) setErrors((er) => ({ ...er, password: undefined }))
            }}
            error={errors.password}
          />

          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting && <span className="spinner" aria-hidden />}
            {submitting ? 'Connexion…' : 'Se connecter'}
          </button>

          <p className="login__switch">
            <Link to="/signup">Vous n’avez pas de compte? Inscrivez-vous</Link>
          </p>
        </form>
      </section>
    </main>
  )
}
