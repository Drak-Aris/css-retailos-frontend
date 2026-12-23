/** Contrats DTO Dashboard & notifications (backend_specs.md §2–3). */

export interface DashboardKpisDto {
  /** Chiffre d'affaires du mois en cours (ventes enregistrées), FCFA. */
  estimatedRevenue: number
  /** 6 valeurs chronologiques (CA des 6 dernières semaines). */
  revenueTrend: number[]
  /** Temps de réponse moyen du support, en heures — null tant qu'aucun ticket n'a reçu de réponse. */
  avgResponseHours: number | null
  /** Variation vs période précédente, en % — null si pas de période de comparaison. */
  responseTimeChangePct: number | null
  responseTrend: number[]
  /** Date ISO de la prochaine rupture prévue — null si aucune rupture n'est prévisible. */
  nextStockoutDate: string | null
  stockoutRisk: 'low' | 'medium' | 'high'
}

export interface AiUsagePointDto {
  /** Libellé court de la période (ex. « S12 »). */
  label: string
  /** Tokens IA consommés (ou prévus) sur la période. */
  value: number
  predicted: boolean
}

export interface TopProductDto {
  productId: string
  name: string
  unitsSold: number
}

export type ActivityKind = 'inventory' | 'ai_alert' | 'product' | 'ai_chat'

export interface ActivityDto {
  id: string
  kind: ActivityKind
  title: string
  description: string
  createdAt: string
}

export interface DashboardDto {
  kpis: DashboardKpisDto
  aiUsage: AiUsagePointDto[]
  topProducts: TopProductDto[]
  activities: ActivityDto[]
}

export interface NotificationDto {
  id: string
  title: string
  body: string
  read: boolean
  createdAt: string
}

export interface InsightDto {
  type: 'stockout' | 'overstock' | 'trend' | 'opportunity'
  severity: 'critical' | 'warning' | 'info'
  title: string
  detail: string
  sku: string | null
}

export interface InsightsDto {
  /** `gemini` : rédigé par l'IA ; `rules` : calculs seuls (IA non configurée ou indisponible). */
  source: 'gemini' | 'rules'
  summary: string
  items: InsightDto[]
  generatedAt: string
}
