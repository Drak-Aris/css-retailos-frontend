import { registerMock } from '../services/apiClient'
import type { DashboardDto, NotificationDto } from '../types/dashboard'
import { db, persist } from './db'

const days = (n: number) => new Date(Date.now() + n * 24 * 3600_000).toISOString()

registerMock('GET', '/dashboard', (): DashboardDto => {
  const { products, activities } = db()
  const atRisk = products.filter((p) => p.status !== 'normal').length

  // Valeurs « ventes » simulées et stables par produit, pondérées par le prix.
  const topProducts = [...products]
    .map((p) => ({ productId: p.id, name: p.name, unitsSold: (p.sku.charCodeAt(0) * 7 + p.alertThreshold * 3) % 50 + 5 }))
    .sort((a, b) => b.unitsSold - a.unitsSold)
    .slice(0, 4)

  return {
    kpis: {
      estimatedRevenue: products.reduce((sum, p) => sum + p.price * Math.min(p.quantity, 10), 0),
      revenueTrend: [4, 8, 6, 22, 30, 52],
      avgResponseHours: 2.4,
      responseTimeChangePct: -15,
      responseTrend: [52, 38, 46, 30, 22, 18],
      nextStockoutDate: days(atRisk > 3 ? 6 : 21),
      stockoutRisk: atRisk > 3 ? 'high' : atRisk > 1 ? 'medium' : 'low',
    },
    aiUsage: [
      ...['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7'].map((label, i) => ({
        label,
        value: [42, 52, 37, 63, 58, 72, 67][i],
        predicted: false,
      })),
      ...['S8', 'S9', 'S10'].map((label, i) => ({ label, value: [78, 88, 100][i], predicted: true })),
    ],
    topProducts,
    activities: activities.slice(0, 6),
  }
})

registerMock('GET', '/notifications', (): NotificationDto[] => db().notifications.slice(0, 15))

registerMock('POST', '/notifications/read-all', () => {
  db().notifications.forEach((n) => (n.read = true))
  persist()
})
