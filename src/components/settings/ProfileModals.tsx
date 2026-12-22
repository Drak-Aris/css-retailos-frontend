import { useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react'
import { Modal } from '../ui/Modal'
import { SelectField, TextAreaField, TextField } from '../ui/FormField'
import { useToast } from '../../context/contexts'
import { settingsService } from '../../services/settings.service'
import type { ProfileDto, TokenBalanceDto, TokenPackDto } from '../../types/settings'
import { COUNTRIES } from '../../pages/formUtils'
import { errorMessage, formatAmount, formatNumber } from '../../utils/format'
import { radioGroupKeyDown } from '../../utils/a11y'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Squelette commun : formulaire dans une modale avec Annuler / Enregistrer. */
function FormModal({
  title,
  description,
  formId,
  busy,
  error,
  onClose,
  onSubmit,
  submitLabel = 'Enregistrer',
  disabled = false,
  children,
}: {
  title: string
  description?: string
  formId: string
  busy: boolean
  error: string | null
  onClose: () => void
  onSubmit: (e: FormEvent) => void
  submitLabel?: string
  disabled?: boolean
  children: ReactNode
}) {
  return (
    <Modal
      open
      title={title}
      description={description}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn--outline" onClick={onClose} disabled={busy}>
            Annuler
          </button>
          <button type="submit" form={formId} className="btn btn--primary" disabled={busy || disabled}>
            {busy ? 'Envoi…' : submitLabel}
          </button>
        </>
      }
    >
      <form id={formId} className="form-grid" onSubmit={onSubmit} noValidate>
        {error && (
          <p className="form-alert span-2" role="alert">
            {error}
          </p>
        )}
        {children}
      </form>
    </Modal>
  )
}

/** Petit hook de formulaire : brouillon + erreurs par champ + état d'envoi. */
function useDraft<T extends Record<string, string>>(initial: T) {
  const [draft, setDraft] = useState(initial)
  const [errors, setErrors] = useState<Partial<Record<keyof T, string>>>({})
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const bind = (name: keyof T & string) => ({
    name,
    value: draft[name],
    error: errors[name],
    wrapperClassName: 'field--compact',
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      setDraft((d) => ({ ...d, [name]: e.target.value }))
      if (errors[name]) setErrors((er) => ({ ...er, [name]: undefined }))
    },
  })
  return { draft, errors, setErrors, error, setError, busy, setBusy, bind }
}

interface ProfileModalProps {
  profile: ProfileDto
  onClose: () => void
  onSaved: (profile: ProfileDto) => void
}

export function PersonalInfoModal({ profile, onClose, onSaved }: ProfileModalProps) {
  const { notify } = useToast()
  const f = useDraft({
    firstName: profile.firstName,
    lastName: profile.lastName,
    email: profile.email,
    phone: profile.phone ?? '',
    storeName: profile.storeName ?? '',
    bio: profile.bio ?? '',
  })

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const errs: typeof f.errors = {}
    if (!f.draft.firstName.trim()) errs.firstName = 'Prénom requis.'
    if (!f.draft.lastName.trim()) errs.lastName = 'Nom requis.'
    if (!EMAIL_RE.test(f.draft.email.trim())) errs.email = 'E-mail invalide.'
    if (f.draft.phone && !/^\+?[\d\s.-]{6,20}$/.test(f.draft.phone.trim())) errs.phone = 'Numéro invalide.'
    f.setErrors(errs)
    if (Object.keys(errs).length) return
    f.setBusy(true)
    f.setError(null)
    try {
      const saved = await settingsService.updatePersonalInfo({
        firstName: f.draft.firstName.trim(),
        lastName: f.draft.lastName.trim(),
        email: f.draft.email.trim(),
        phone: f.draft.phone.trim(),
        storeName: f.draft.storeName.trim(),
        bio: f.draft.bio.trim(),
      })
      notify('Informations personnelles mises à jour.')
      onSaved(saved)
    } catch (err) {
      f.setError(errorMessage(err))
      f.setBusy(false)
    }
  }

  return (
    <FormModal title="Informations personnelles" formId="personal-form" busy={f.busy} error={f.error} onClose={onClose} onSubmit={submit}>
      <TextField label="Prénom" autoComplete="given-name" {...f.bind('firstName')} />
      <TextField label="Nom" autoComplete="family-name" {...f.bind('lastName')} />
      <TextField label="Adresse e-mail" type="email" autoComplete="email" {...f.bind('email')} />
      <TextField label="Téléphone" type="tel" autoComplete="tel" placeholder="+237 6 99 00 00 00" {...f.bind('phone')} />
      <TextField label="Nom de la boutique" placeholder="Ma boutique" {...f.bind('storeName')} wrapperClassName="field--compact span-2" />
      <TextAreaField label="Bio" rows={3} {...f.bind('bio')} wrapperClassName="field--compact span-2" />
    </FormModal>
  )
}

export function AddressModal({ profile, onClose, onSaved }: ProfileModalProps) {
  const { notify } = useToast()
  const f = useDraft({
    country: profile.country ?? '',
    city: profile.city ?? '',
    district: profile.district ?? '',
    address: profile.address ?? '',
    postalCode: profile.postalCode ?? '',
    taxId: profile.taxId ?? '',
  })

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const errs: typeof f.errors = {}
    if (!f.draft.country) errs.country = 'Sélectionnez un pays.'
    if (!f.draft.city.trim()) errs.city = 'Ville requise.'
    f.setErrors(errs)
    if (Object.keys(errs).length) return
    f.setBusy(true)
    f.setError(null)
    try {
      const trimmed = Object.fromEntries(Object.entries(f.draft).map(([k, v]) => [k, v.trim()]))
      const saved = await settingsService.updateAddress(trimmed)
      notify('Adresse mise à jour.')
      onSaved(saved)
    } catch (err) {
      f.setError(errorMessage(err))
      f.setBusy(false)
    }
  }

  return (
    <FormModal title="Adresse" formId="address-form" busy={f.busy} error={f.error} onClose={onClose} onSubmit={submit}>
      <SelectField label="Pays" placeholder="Sélectionner" options={COUNTRIES} autoComplete="country" {...f.bind('country')} />
      <TextField label="Ville" autoComplete="address-level2" {...f.bind('city')} />
      <TextField label="Commune / Quartier" autoComplete="address-level3" {...f.bind('district')} />
      <TextField label="Code postal" autoComplete="postal-code" {...f.bind('postalCode')} />
      <TextField label="Adresse" autoComplete="street-address" {...f.bind('address')} wrapperClassName="field--compact span-2" />
      <TextField label="Identifiant fiscal (NIU)" {...f.bind('taxId')} wrapperClassName="field--compact span-2" />
    </FormModal>
  )
}

export function BuyTokensModal({
  packs,
  onClose,
  onBought,
}: {
  packs: TokenPackDto[]
  onClose: () => void
  onBought: (b: TokenBalanceDto) => void
}) {
  const { notify } = useToast()
  const [selected, setSelected] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const packId = selected ?? packs[1]?.id ?? packs[0]?.id ?? null

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!packId) return
    setBusy(true)
    setError(null)
    try {
      const balance = await settingsService.purchaseTokens(packId)
      notify('Achat confirmé, vos tokens sont disponibles.')
      onBought(balance)
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <FormModal
      title="Acheter des tokens"
      description="Les tokens sont consommés par l’assistant IA."
      formId="tokens-form"
      busy={busy}
      disabled={!packId}
      error={error}
      onClose={onClose}
      onSubmit={submit}
      submitLabel="Confirmer l’achat"
    >
      {packs.length === 0 && (
        <p className="span-2 form-hint">Aucune offre de tokens n’est disponible pour le moment.</p>
      )}
      <div className="span-2 packs" role="radiogroup" aria-label="Packs de tokens" onKeyDown={radioGroupKeyDown}>
        {packs.map((p) => (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={packId === p.id}
                className="pack"
                onClick={() => setSelected(p.id)}
              >
                <strong>{formatNumber(p.tokens)}</strong>
                <span>tokens</span>
                <em>
                  {formatAmount(p.price)} <small>FCFA</small>
                </em>
              </button>
            ))}
      </div>
    </FormModal>
  )
}

export function SupportModal({ onClose }: { onClose: () => void }) {
  const { notify } = useToast()
  const f = useDraft({ subject: 'Question générale', message: '' })

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (f.draft.message.trim().length < 10) {
      f.setErrors({ message: 'Décrivez votre demande (10 caractères minimum).' })
      return
    }
    f.setBusy(true)
    f.setError(null)
    try {
      await settingsService.sendSupportMessage({ subject: f.draft.subject, message: f.draft.message.trim() })
      notify('Message envoyé : notre équipe vous répondra rapidement.')
      onClose()
    } catch (err) {
      f.setError(errorMessage(err))
      f.setBusy(false)
    }
  }

  return (
    <FormModal
      title="Contacter le support"
      description="L’équipe CSS RetailOS vous répond sous 24 h ouvrées."
      formId="support-form"
      busy={f.busy}
      error={f.error}
      onClose={onClose}
      onSubmit={submit}
      submitLabel="Envoyer"
    >
      <SelectField
        label="Sujet"
        options={['Question générale', 'Problème technique', 'Facturation & tokens', 'Suggestion'].map((s) => ({ value: s, label: s }))}
        {...f.bind('subject')}
        wrapperClassName="field--compact span-2"
      />
      <TextAreaField label="Message" rows={5} placeholder="Décrivez votre demande…" {...f.bind('message')} wrapperClassName="field--compact span-2" />
    </FormModal>
  )
}
