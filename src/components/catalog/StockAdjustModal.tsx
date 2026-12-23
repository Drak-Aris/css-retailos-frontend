import { useState, type FormEvent } from 'react'
import { Modal } from '../ui/Modal'
import { SelectField, TextField } from '../ui/FormField'
import { StockStatusBadge } from './StockStatusBadge'
import { useToast } from '../../context/contexts'
import { catalogService } from '../../services/catalog.service'
import type { ProductDto, StockMovementReason, StockStatus } from '../../types/catalog'
import { errorMessage } from '../../utils/format'
import { radioGroupKeyDown } from '../../utils/a11y'

const REASONS: { value: StockMovementReason; label: string }[] = [
  { value: 'restock', label: 'Réapprovisionnement' },
  { value: 'sale', label: 'Vente' },
  { value: 'correction', label: 'Correction d’inventaire' },
  { value: 'loss', label: 'Perte / casse' },
]

// Miroir côté client de la règle serveur, pour l'aperçu uniquement.
function previewStatus(q: number, threshold: number): StockStatus {
  if (q <= 0) return 'out'
  if (q <= threshold / 2) return 'critical'
  if (q <= threshold) return 'low'
  return 'normal'
}

interface StockAdjustModalProps {
  product: ProductDto
  onClose: () => void
  onSaved: () => void
}

export function StockAdjustModal({ product, onClose, onSaved }: StockAdjustModalProps) {
  const { notify } = useToast()
  const needsRestock = product.status !== 'normal'
  const [direction, setDirection] = useState<'in' | 'out'>('in')
  const [amount, setAmount] = useState(
    needsRestock ? String(Math.max(product.alertThreshold * 2 - product.quantity, 1)) : '',
  )
  const [reason, setReason] = useState<StockMovementReason>('restock')
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const qty = /^\d+$/.test(amount) ? Number(amount) : 0
  const delta = direction === 'in' ? qty : -qty
  const next = product.quantity + delta
  const invalid = qty === 0 || next < 0

  const switchDirection = (d: 'in' | 'out') => {
    setDirection(d)
    setReason(d === 'in' ? 'restock' : 'sale')
  }

  const onSubmit = async (ev: FormEvent) => {
    ev.preventDefault()
    if (invalid) {
      setError(next < 0 ? `Impossible de retirer plus que le stock actuel (${product.quantity}).` : 'Saisissez une quantité supérieure à 0.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      await catalogService.adjustStock(product.id, { delta, reason, note: note.trim() || undefined })
      notify(`Stock de ${product.name} : ${product.quantity} → ${next}.`)
      onSaved()
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <Modal
      open
      size="sm"
      title="Ajuster le stock"
      description={`${product.name} · ${product.sku}`}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn--outline" onClick={onClose} disabled={busy}>
            Annuler
          </button>
          <button type="submit" form="stock-form" className="btn btn--primary" disabled={busy}>
            {busy ? 'Enregistrement…' : 'Valider'}
          </button>
        </>
      }
    >
      <form id="stock-form" className="stock-form" onSubmit={onSubmit} noValidate>
        {error && (
          <p className="form-alert" role="alert">
            {error}
          </p>
        )}
        <div className="segmented" role="radiogroup" aria-label="Type de mouvement" onKeyDown={radioGroupKeyDown}>
          <button type="button" role="radio" aria-checked={direction === 'in'} onClick={() => switchDirection('in')}>
            + Entrée
          </button>
          <button type="button" role="radio" aria-checked={direction === 'out'} onClick={() => switchDirection('out')}>
            − Sortie
          </button>
        </div>
        <div className="form-grid">
          <TextField
            label="Quantité"
            inputMode="numeric"
            maxLength={7}
            value={amount}
            onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))}
            wrapperClassName="field--compact"
            autoFocus
          />
          <SelectField
            label="Motif"
            options={REASONS}
            value={reason}
            onChange={(e) => setReason(e.target.value as StockMovementReason)}
            wrapperClassName="field--compact"
          />
          <TextField
            label="Note (optionnel)"
            placeholder="Bon de livraison, fournisseur…"
            maxLength={200}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            wrapperClassName="field--compact span-2"
          />
        </div>
        <div className="stock-preview" aria-live="polite">
          <div>
            <span>Actuel</span>
            <strong>{product.quantity}</strong>
          </div>
          <span aria-hidden>→</span>
          <div>
            <span>Après</span>
            <strong className={next < 0 ? 'is-invalid' : ''}>{next}</strong>
          </div>
          {next >= 0 && <StockStatusBadge status={previewStatus(next, product.alertThreshold)} />}
        </div>
      </form>
    </Modal>
  )
}
