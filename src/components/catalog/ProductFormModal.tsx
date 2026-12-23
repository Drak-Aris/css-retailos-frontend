import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import { Modal } from '../ui/Modal'
import { TextField } from '../ui/FormField'
import { useToast } from '../../context/contexts'
import { catalogService } from '../../services/catalog.service'
import type { ProductDto, ProductInputDto } from '../../types/catalog'
import { errorMessage } from '../../utils/format'

interface ProductFormModalProps {
  /** `null` = création. */
  product: ProductDto | null
  categories: string[]
  onClose: () => void
  onSaved: () => void
}

type Draft = Record<keyof ProductInputDto, string>
type Errors = Partial<Record<keyof ProductInputDto, string>>

const toDraft = (p: ProductDto | null): Draft => ({
  name: p?.name ?? '',
  sku: p?.sku ?? '',
  category: p?.category ?? '',
  price: p ? String(p.price) : '',
  quantity: p ? String(p.quantity) : '0',
  alertThreshold: p ? String(p.alertThreshold) : '10',
})

const isNonNegativeInt = (v: string) => /^\d+$/.test(v.trim())
// Bornes alignées sur le backend (colonnes INT) : évitent un dépassement côté base.
const MAX_PRICE = 1_000_000_000
const MAX_QUANTITY = 1_000_000
const MAX_IMAGE_BYTES = 10 * 1024 * 1024

function validate(d: Draft): Errors {
  const e: Errors = {}
  if (!d.name.trim()) e.name = 'Nom requis.'
  else if (d.name.trim().length > 100) e.name = '100 caractères maximum.'
  if (!d.sku.trim()) e.sku = 'SKU requis.'
  else if (!/^[A-Za-z0-9-]{3,20}$/.test(d.sku.trim())) e.sku = '3 à 20 caractères : lettres, chiffres, tirets.'
  if (!d.category.trim()) e.category = 'Catégorie requise.'
  else if (d.category.trim().length > 40) e.category = '40 caractères maximum.'
  if (!isNonNegativeInt(d.price) || Number(d.price) === 0) e.price = 'Prix entier positif (FCFA).'
  else if (Number(d.price) > MAX_PRICE) e.price = 'Prix maximum : 1 000 000 000 FCFA.'
  if (!isNonNegativeInt(d.quantity)) e.quantity = 'Entier ≥ 0.'
  else if (Number(d.quantity) > MAX_QUANTITY) e.quantity = 'Maximum : 1 000 000.'
  if (!isNonNegativeInt(d.alertThreshold)) e.alertThreshold = 'Entier ≥ 0.'
  else if (Number(d.alertThreshold) > MAX_QUANTITY) e.alertThreshold = 'Maximum : 1 000 000.'
  return e
}

export function ProductFormModal({ product, categories, onClose, onSaved }: ProductFormModalProps) {
  const { notify } = useToast()
  const [draft, setDraft] = useState<Draft>(() => toDraft(product))
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [image, setImage] = useState<{ file: File; preview: string } | null>(null)
  const isEdit = product !== null

  useEffect(() => () => void (image && URL.revokeObjectURL(image.preview)), [image])

  const onImage = (ev: ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0]
    ev.target.value = ''
    if (!file) return
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) return setFormError('Photo : PNG, JPEG ou WebP uniquement.')
    if (file.size > MAX_IMAGE_BYTES) return setFormError('Photo trop volumineuse (10 Mo maximum).')
    setFormError(null)
    setImage({ file, preview: URL.createObjectURL(file) })
  }

  const bind = (name: keyof Draft) => ({
    name,
    value: draft[name],
    error: errors[name],
    wrapperClassName: 'field--compact',
    onChange: (e: ChangeEvent<HTMLInputElement>) => {
      const next = { ...draft, [name]: e.target.value }
      setDraft(next)
      // Vérification en direct tant que le champ est en erreur.
      if (errors[name]) setErrors((er) => ({ ...er, [name]: validate(next)[name] }))
    },
    onBlur: () => setErrors((er) => ({ ...er, [name]: validate(draft)[name] })),
  })

  const onSubmit = async (ev: FormEvent) => {
    ev.preventDefault()
    const e = validate(draft)
    setErrors(e)
    setFormError(null)
    if (Object.keys(e).length) return
    const input: ProductInputDto = {
      name: draft.name.trim(),
      sku: draft.sku.trim().toUpperCase(),
      category: draft.category.trim(),
      price: Number(draft.price),
      quantity: Number(draft.quantity),
      alertThreshold: Number(draft.alertThreshold),
    }
    setBusy(true)
    try {
      const saved = isEdit ? await catalogService.updateProduct(product.id, input) : await catalogService.createProduct(input)
      if (image) {
        try {
          await catalogService.uploadProductImage(saved.id, image.file)
        } catch (err) {
          // Le produit est enregistré : renvoyer le formulaire créerait un doublon.
          notify(`Produit enregistré, mais pas sa photo : ${errorMessage(err)}`, 'error')
          return onSaved()
        }
      }
      notify(isEdit ? 'Produit mis à jour.' : 'Produit ajouté au catalogue.')
      onSaved()
    } catch (err) {
      setFormError(errorMessage(err))
      setBusy(false)
    }
  }

  const onDelete = async () => {
    if (!product) return
    setBusy(true)
    try {
      await catalogService.deleteProduct(product.id)
      notify('Produit supprimé.')
      onSaved()
    } catch (err) {
      setFormError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <Modal
      open
      title={isEdit ? 'Modifier le produit' : 'Nouveau produit'}
      description={isEdit ? product.sku : 'Ajoutez une référence à votre catalogue.'}
      onClose={onClose}
      footer={
        confirmDelete ? (
          <>
            <span className="spacer" style={{ alignSelf: 'center', color: 'var(--color-error)' }}>
              Supprimer définitivement ce produit ?
            </span>
            <button type="button" className="btn btn--outline" onClick={() => setConfirmDelete(false)} disabled={busy}>
              Annuler
            </button>
            <button type="button" className="btn btn--danger" onClick={() => void onDelete()} disabled={busy}>
              {busy ? 'Suppression…' : 'Supprimer'}
            </button>
          </>
        ) : (
          <>
            {isEdit && (
              <button type="button" className="btn btn--ghost" onClick={() => setConfirmDelete(true)} disabled={busy}>
                Supprimer
              </button>
            )}
            <span className="spacer" />
            <button type="button" className="btn btn--outline" onClick={onClose} disabled={busy}>
              Annuler
            </button>
            <button type="submit" form="product-form" className="btn btn--primary" disabled={busy}>
              {busy ? 'Enregistrement…' : 'Enregistrer'}
            </button>
          </>
        )
      }
    >
      <form id="product-form" className="form-grid" onSubmit={onSubmit} noValidate>
        {formError && (
          <p className="form-alert span-2" role="alert">
            {formError}
          </p>
        )}
        <TextField label="Nom du produit" placeholder="Casque Audio Pro" maxLength={100} {...bind('name')} wrapperClassName="field--compact span-2" />
        <TextField label="SKU" placeholder="CAS-PRO-BLK" maxLength={20} {...bind('sku')} />
        <TextField label="Catégorie" placeholder="Électronique" list="category-options" maxLength={40} {...bind('category')} />
        <datalist id="category-options">
          {categories.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
        <TextField label="Prix (FCFA)" inputMode="numeric" placeholder="85500" maxLength={10} {...bind('price')} />
        <TextField label="Quantité en stock" inputMode="numeric" maxLength={7} {...bind('quantity')} />
        <TextField label="Seuil d’alerte" inputMode="numeric" maxLength={7} {...bind('alertThreshold')} />
        <div className="product-photo span-2">
          {(image || product?.imageUrl) && <img src={image?.preview ?? product?.imageUrl} alt="Aperçu de la photo" />}
          <label className="btn btn--outline btn--sm">
            {image || product?.imageUrl ? 'Changer la photo' : 'Ajouter une photo'}
            <input type="file" name="image" className="sr-only" accept="image/png,image/jpeg,image/webp" onChange={onImage} />
          </label>
        </div>
      </form>
    </Modal>
  )
}
