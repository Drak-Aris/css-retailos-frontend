import type { StockStatus } from '../../types/catalog'

const LABEL: Record<StockStatus, string> = {
  normal: 'Normal',
  low: 'Faible',
  critical: 'Critique',
  out: 'Rupture',
}

export function StockStatusBadge({ status }: { status: StockStatus }) {
  return (
    <span className={`status status--${status}`}>
      {(status === 'critical' || status === 'out') && <span aria-hidden>⚠</span>}
      {LABEL[status]}
    </span>
  )
}
