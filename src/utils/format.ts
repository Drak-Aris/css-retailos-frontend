import { ApiError } from '../services/apiClient'

const fcfa = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 })
const compact = new Intl.NumberFormat('fr-FR', { notation: 'compact', maximumFractionDigits: 1 })
const relative = new Intl.RelativeTimeFormat('fr', { numeric: 'auto' })

/** 249600 → « 249 600 » (le libellé FCFA est rendu séparément). */
export const formatAmount = (n: number) => fcfa.format(n)
export const formatCompact = (n: number) => compact.format(n)
export const formatNumber = (n: number) => fcfa.format(n)

export function formatSigned(n: number): string {
  return `${n > 0 ? '+' : ''}${fcfa.format(n)}`
}

export function formatRelative(iso: string): string {
  const diffMin = Math.round((Date.parse(iso) - Date.now()) / 60_000)
  if (Math.abs(diffMin) < 60) return relative.format(diffMin, 'minute')
  const diffH = Math.round(diffMin / 60)
  if (Math.abs(diffH) < 24) return relative.format(diffH, 'hour')
  return relative.format(Math.round(diffH / 24), 'day')
}

export function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
}

export function errorMessage(err: unknown): string {
  if (err instanceof ApiError) return err.message
  if (err instanceof TypeError) return 'Serveur injoignable. Vérifiez votre connexion.'
  return 'Une erreur inattendue est survenue.'
}
