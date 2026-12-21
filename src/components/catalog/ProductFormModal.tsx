import { useState, type ChangeEvent, type FormEvent } from 'react'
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

function validate(d: Draft): Errors {
  const e: Errors = {}
  if (!d.name.trim()) e.name = 'Nom requis.'
  if (!d.sku.trim()) e.sku = 'SKU requis.'
  else if (!/^[A-Za-z0-9-]{3,20}$/.test(d.sku.trim())) e.sku = '3 à 20 caractères : lettres, chiffres, tirets.'
  if (!d.category.trim()) e.category = 'Catégorie requise.'
  if (!isNonNegativeInt(d.price) || Number(d.price) === 0) e.price = 'Prix entier positif (FCFA).'
  if (!isNonNegativeInt(d.quantity)) e.quantity = 'Entier ≥ 0.'
  if (!isNonNegativeInt(d.alertThreshold)) e.alertThreshold = 'Entier ≥ 0.'
  return e
}

export function ProductFormModal({ product, categories, onClose, onSaved }: ProductFormModalProps) {
  const { notify } = useToast()
  const [draft, setDraft] = useState<Draft>(() => toDraft(product))
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const isEdit = product !== null

  const bind = (name: keyof Draft) => ({
    name,
    value: draft[name],
    error: errors[name],
    wrapperClassName: 'field--compact',
    onChange: (e: ChangeEvent<HTMLInputElement>) => {
      setDraft((d) => ({ ...d, [name]: e.target.value }))
      if (errors[name]) setErrors((er) => ({ ...er, [name]: undefined }))
    },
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
      if (isEdit) await catalogService.updateProduct(product.id, input)
      else await catalogService.createProduct(input)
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
        <TextField label="Nom du produit" placeholder="Casque Audio Pro" {...bind('name')} wrapperClassName="field--compact span-2" />
        <TextField label="SKU" placeholder="CAS-PRO-BLK" {...bind('sku')} />
        <TextField label="Catégorie" placeholder="Électronique" list="category-options" {...bind('category')} />
        <datalist id="category-options">
          {categories.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
        <TextField label="Prix (FCFA)" inputMode="numeric" placeholder="85500" {...bind('price')} />
        <TextField label="Quantité en stock" inputMode="numeric" {...bind('quantity')} />
        <TextField label="Seuil d’alerte" inputMode="numeric" {...bind('alertThreshold')} />
      </form>
    </Modal>
  )
}
