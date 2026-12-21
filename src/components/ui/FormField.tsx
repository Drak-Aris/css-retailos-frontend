import { useId, useState, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { FigmaIcon } from './FigmaIcon'
import './ui.css'

interface FieldShellProps {
  label: string
  error?: string
  id: string
  className?: string
  children: ReactNode
}

function FieldShell({ label, error, id, className, children }: FieldShellProps) {
  return (
    <div className={`field ${error ? 'field--error' : ''} ${className ?? ''}`}>
      <label htmlFor={id} className="field__label">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="field__error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

type TextFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> & {
  label: string
  error?: string
  wrapperClassName?: string
}

export function TextField({ label, error, wrapperClassName, type = 'text', ...rest }: TextFieldProps) {
  const id = useId()
  const [revealed, setRevealed] = useState(false)
  const isPassword = type === 'password'

  return (
    <FieldShell label={label} error={error} id={id} className={wrapperClassName}>
      <div className="field__control">
        <input
          id={id}
          type={isPassword && revealed ? 'text' : type}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          className="field__input"
          {...rest}
        />
        {isPassword && (
          <button
            type="button"
            className="field__adornment"
            onClick={() => setRevealed((v) => !v)}
            aria-label={revealed ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
            aria-pressed={revealed}
          >
            {/* Œil barré tant que le mot de passe est masqué. */}
            <span className={`eye-icon ${revealed ? '' : 'eye-icon--off'}`}>
              <FigmaIcon name="eyes" mode="image" size={24} />
            </span>
          </button>
        )}
      </div>
    </FieldShell>
  )
}

type SelectFieldProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id'> & {
  label: string
  error?: string
  wrapperClassName?: string
  placeholder?: string
  options: { value: string; label: string }[]
}

export function SelectField({ label, error, wrapperClassName, placeholder, options, ...rest }: SelectFieldProps) {
  const id = useId()
  return (
    <FieldShell label={label} error={error} id={id} className={wrapperClassName}>
      <div className="field__control field__control--select">
        <select
          id={id}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          className="field__input"
          {...rest}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
    </FieldShell>
  )
}

type TextAreaFieldProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id'> & {
  label: string
  error?: string
  wrapperClassName?: string
}

export function TextAreaField({ label, error, wrapperClassName, rows = 4, ...rest }: TextAreaFieldProps) {
  const id = useId()
  return (
    <FieldShell label={label} error={error} id={id} className={wrapperClassName}>
      <textarea
        id={id}
        rows={rows}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        className="field__input field__input--textarea"
        {...rest}
      />
    </FieldShell>
  )
}
