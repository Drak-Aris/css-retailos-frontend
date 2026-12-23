import { passwordChecks } from '../../utils/validation'
import './ui.css'

/** Liste des critères du mot de passe, mise à jour à chaque frappe. */
export function PasswordChecklist({ value, id }: { value: string; id?: string }) {
  return (
    <ul className="pw-checklist" id={id} aria-label="Critères du mot de passe">
      {passwordChecks(value).map((c) => (
        <li key={c.label} className={c.ok ? 'is-ok' : undefined}>
          <span aria-hidden>{c.ok ? '✓' : '•'}</span>
          {c.label}
          <span className="sr-only">{c.ok ? ' : respecté' : ' : manquant'}</span>
        </li>
      ))}
    </ul>
  )
}
