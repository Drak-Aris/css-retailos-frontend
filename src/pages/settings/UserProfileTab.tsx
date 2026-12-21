import { useRef, useState, type ChangeEvent } from 'react'
import { useLoaderData } from 'react-router-dom'
import { FigmaIcon } from '../../components/ui/FigmaIcon'
import { AddressModal, BuyTokensModal, PersonalInfoModal, SupportModal } from '../../components/settings/ProfileModals'
import { useAuth, useToast } from '../../context/contexts'
import type { profileLoader } from '../../routes/loaders'
import { settingsService } from '../../services/settings.service'
import type { ProfileDto, TokenBalanceDto } from '../../types/settings'
import { COUNTRIES } from '../formUtils'
import { errorMessage, formatNumber } from '../../utils/format'

const MAX_AVATAR_BYTES = 2 * 1024 * 1024
const countryLabel = (code?: string) => COUNTRIES.find((c) => c.value === code)?.label ?? code ?? ''

function Info({ label, value, wide }: { label: string; value?: string; wide?: boolean }) {
  return (
    <div className={`info ${wide ? 'info--wide' : ''}`}>
      <dt>{label}</dt>
      <dd>{value?.trim() ? value : <span className="info__empty">Non renseigné</span>}</dd>
    </div>
  )
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('Lecture du fichier impossible.'))
    reader.readAsDataURL(file)
  })
}

type ModalKind = 'personal' | 'address' | 'tokens' | 'support' | null

export default function UserProfileTab() {
  // Profil, solde de tokens et packs : tout est chargé par le loader avant l'affichage.
  const data = useLoaderData<typeof profileLoader>()
  const { updateUser } = useAuth()
  const { notify } = useToast()
  const [p, setProfile] = useState<ProfileDto>(data.profile)
  const [balance, setBalance] = useState<TokenBalanceDto>(data.tokens)
  const [modal, setModal] = useState<ModalKind>(null)
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const applyProfile = (next: ProfileDto) => {
    setProfile(next)
    updateUser(next)
  }

  const onProfileSaved = (next: ProfileDto) => {
    applyProfile(next)
    setModal(null)
  }

  const onAvatar = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) return notify('Choisissez une image (JPG, PNG, WebP).', 'error')
    if (file.size > MAX_AVATAR_BYTES) return notify('Image trop lourde (2 Mo maximum).', 'error')
    setUploading(true)
    try {
      applyProfile(await settingsService.uploadAvatar(await readAsDataUrl(file)))
      notify('Photo de profil mise à jour.')
    } catch (err) {
      notify(errorMessage(err), 'error')
    } finally {
      setUploading(false)
    }
  }

  const pct = Math.min(100, (balance.remaining / Math.max(balance.total, 1)) * 100)
  const location = [countryLabel(p.country), [p.city, p.district].filter(Boolean).join(', ')].filter(Boolean).join(' - ')

  return (
    <>
      <header className="page-header">
        <div>
          <h1>Profil utilisateur</h1>
          <p>Supervisez votre magasin et gérez votre profil.</p>
        </div>
      </header>

      <div className="settings-grid">
        <section className="card profile-hero span-all" aria-label="Identité">
          {/* Cliquer sur la photo permet de la changer (survol : libellé « Changer la photo »). */}
          <button
            type="button"
            className={`avatar ${uploading ? 'is-uploading' : ''}`}
            onClick={() => fileRef.current?.click()}
            aria-label="Changer la photo de profil"
            disabled={uploading}
          >
            {p.avatarUrl ? (
              <img src={p.avatarUrl} alt="" />
            ) : (
              <span className="avatar__initials" aria-hidden>
                {p.firstName[0]}
                {p.lastName[0]}
              </span>
            )}
            <span className="avatar__overlay" aria-hidden>
              {uploading ? <span className="spinner" /> : 'Changer la photo'}
            </span>
          </button>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => void onAvatar(e)} />
          <div className="profile-hero__text">
            <h2>
              {p.firstName} {p.lastName}
            </h2>
            <p>
              <FigmaIcon name="store_icon" size={15} /> {p.storeName || 'Boutique non renseignée'}
            </p>
            <p>
              <FigmaIcon name="location_icon" size={15} /> {location || 'Localisation non renseignée'}
            </p>
          </div>
        </section>

        <section className="card settings-card" aria-labelledby="personal-title">
          <header className="settings-card__header">
            <h2 id="personal-title">Informations personnelles</h2>
            <button type="button" className="edit-link" onClick={() => setModal('personal')}>
              <FigmaIcon name="edit_icon" size={13} /> Modifier
            </button>
          </header>
          <dl className="info-grid">
            <Info label="Prénom" value={p.firstName} />
            <Info label="Nom" value={p.lastName} />
            <Info label="Adresse e-mail" value={p.email} />
            <Info label="Téléphone" value={p.phone} />
            <Info label="Bio" value={p.bio} wide />
          </dl>
        </section>

        <section className="card settings-card" aria-labelledby="address-title">
          <header className="settings-card__header">
            <h2 id="address-title">Adresse</h2>
            <button type="button" className="edit-link" onClick={() => setModal('address')}>
              <FigmaIcon name="edit_icon" size={13} /> Modifier
            </button>
          </header>
          <dl className="info-grid">
            <Info label="Pays" value={countryLabel(p.country)} />
            <Info label="Ville / Quartier" value={[p.city, p.district].filter(Boolean).join(', ')} />
            <Info label="Code postal" value={p.postalCode} />
            <Info label="Identifiant fiscal" value={p.taxId} />
            <Info label="Adresse" value={p.address} wide />
          </dl>
        </section>

        <section className="card settings-card" aria-labelledby="tokens-title">
          <header className="settings-card__header">
            <h2 id="tokens-title">Gestion des tokens</h2>
          </header>
          <div className="tokens__row">
            <strong>{formatNumber(balance.remaining)} tokens restants</strong>
            <span>{formatNumber(balance.total)} au total</span>
          </div>
          <div
            className="progress tokens__bar"
            role="progressbar"
            aria-label="Tokens restants"
            aria-valuemin={0}
            aria-valuemax={balance.total}
            aria-valuenow={balance.remaining}
          >
            <span style={{ width: `${pct}%` }} />
          </div>
          <button type="button" className="btn btn--primary btn--block" onClick={() => setModal('tokens')}>
            <span aria-hidden>⊕</span> Acheter des tokens
          </button>
        </section>

        <section className="card settings-card" aria-labelledby="support-title">
          <header className="settings-card__header">
            <h2 id="support-title">Support Chat</h2>
            <FigmaIcon name="support_icon" size={22} className="support-icon" />
          </header>
          <p className="settings-card__text">
            Vous avez des questions ou besoin d’aide ? Discutez directement avec notre équipe d’assistance CSS RetailOS.
          </p>
          <button type="button" className="btn btn--outline btn--block" onClick={() => setModal('support')}>
            <FigmaIcon name="envoyer_image_icon" size={15} /> Envoyer un message
          </button>
        </section>
      </div>

      {modal === 'personal' && <PersonalInfoModal profile={p} onClose={() => setModal(null)} onSaved={onProfileSaved} />}
      {modal === 'address' && <AddressModal profile={p} onClose={() => setModal(null)} onSaved={onProfileSaved} />}
      {modal === 'tokens' && (
        <BuyTokensModal
          packs={data.packs}
          onClose={() => setModal(null)}
          onBought={(b) => {
            setBalance(b)
            setModal(null)
          }}
        />
      )}
      {modal === 'support' && <SupportModal onClose={() => setModal(null)} />}
    </>
  )
}
