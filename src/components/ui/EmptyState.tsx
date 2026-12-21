import type { ReactNode } from 'react'
import { FigmaIcon, type FigmaIconName } from './FigmaIcon'

interface EmptyStateProps {
  icon: FigmaIconName
  title: string
  description?: ReactNode
  /** Action principale proposée (ex. « Ajouter un produit »). */
  action?: ReactNode
  /** Variante compacte pour les petits conteneurs (menu des notifications). */
  compact?: boolean
  className?: string
}

/** État vide homogène : pastille d'icône, titre, explication et action éventuelle. */
export function EmptyState({ icon, title, description, action, compact = false, className = '' }: EmptyStateProps) {
  return (
    <div className={`empty-state ${compact ? 'empty-state--compact' : ''} ${className}`} role="status">
      <span className="empty-state__icon" aria-hidden>
        <FigmaIcon name={icon} size={compact ? 20 : 26} />
      </span>
      <strong>{title}</strong>
      {description && <span className="empty-state__text">{description}</span>}
      {action && <div className="empty-state__action">{action}</div>}
    </div>
  )
}
