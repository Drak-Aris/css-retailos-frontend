import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/contexts'
import { TextField } from '../components/ui/FormField'
import { errorMessage, EMAIL_RE } from './formUtils'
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
    if (!email.trim()) e.email = "L'email est requis."
    else if (!EMAIL_RE.test(email.trim())) e.email = 'Email invalide.'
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
      await login({ email: email.trim(), password })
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
            placeholder="Entrer votre email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={errors.email}
          />
          <TextField
            label="Mot de passe"
            type="password"
            name="password"
            autoComplete="current-password"
            placeholder="Entrer votre mot de passe"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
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
