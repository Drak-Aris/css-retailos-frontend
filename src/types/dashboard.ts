/** Contrats DTO Dashboard & notifications. */

export interface DashboardKpisDto {
  /** Chiffre d'affaires estimé du mois, FCFA. */
  estimatedRevenue: number
  revenueTrend: number[]
  /** Temps de réponse moyen du service client, en heures. */
  avgResponseHours: number
  responseTimeChangePct: number
  responseTrend: number[]
  /** Date ISO de la prochaine rupture prévue par l'IA. */
  nextStockoutDate: string
  stockoutRisk: 'low' | 'medium' | 'high'
}

export interface AiUsagePointDto {
  label: string
  value: number
  predicted: boolean
}

export interface TopProductDto {
  productId: string
  name: string
  unitsSold: number
}

export type ActivityKind = 'inventory' | 'ai_alert' | 'product'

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
