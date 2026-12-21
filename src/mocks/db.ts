/** Mini base de données mock persistée dans localStorage (reset : vider la clé). */
import type { ProductDto, StockMovementDto, StockStatus } from '../types/catalog'
import type { ActivityDto, NotificationDto } from '../types/dashboard'

const DB_KEY = 'retailos.mock.db.v1'

export interface MockDb {
  products: ProductDto[]
  movements: StockMovementDto[]
  activities: ActivityDto[]
  notifications: NotificationDto[]
}

export function stockStatus(quantity: number, threshold: number): StockStatus {
  if (quantity <= 0) return 'out'
  if (quantity <= threshold / 2) return 'critical'
  if (quantity <= threshold) return 'low'
  return 'normal'
}

const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString()

type Seed = [sku: string, name: string, category: string, price: number, quantity: number, threshold: number]

const productSeed: Seed[] = [
  ['CAS-PRO-BLK', 'Casque Audio Sans Fil Premium Pro', 'Électronique', 249_600, 42, 10],
  ['MON-S8-WHT', 'Montre Connectée Série 8 Minimal', 'Accessoires', 185_000, 26, 8],
  ['APH-XT04', 'Appareil Photo Hybride XT-04', 'Électronique', 950_000, 0, 3],
  ['BSK-RUN-42', 'Baskets de Course', 'Accessoires', 85_500, 64, 15],
  ['PRF-ELX-100', 'Eau de Parfum Élixir de Nuit 100ml', 'Parfum', 62_000, 37, 10],
  ['TRK-P4-BLK', 'Tracker Pro Series 4', 'Accessoires', 74_900, 145, 30],
  ['CAS-SPX-PR', 'Casque SportX Pre', 'Électronique', 129_000, 2, 15],
  ['KEY-M2-FR', 'Clavier Mécanique V2', 'Électronique', 69_500, 18, 20],
  ['ECR-24-FHD', 'Écran 24" Full HD', 'Électronique', 139_000, 25, 10],
  ['RNB-EAR-01', 'Écouteurs RunBeat', 'Électronique', 45_000, 9, 12],
  ['PRF-FLR-50', 'Eau de Toilette Fleur Blanche 50ml', 'Parfum', 38_500, 4, 10],
  ['MSN-LMP-NRD', 'Lampe Design Nordique', 'Maison', 54_000, 40, 10],
  ['MSN-DIF-ARM', 'Diffuseur d’Arômes Céramique', 'Maison', 27_500, 6, 8],
  ['MSN-COU-LIN', 'Coussin Lin Lavé 45×45', 'Maison', 18_000, 58, 12],
]

function createSeed(): MockDb {
  const products: ProductDto[] = productSeed.map(([sku, name, category, price, quantity, alertThreshold], i) => ({
    id: `p-${i + 1}`,
    sku,
    name,
    category,
    price,
    quantity,
    alertThreshold,
    status: stockStatus(quantity, alertThreshold),
    updatedAt: ago(60 * 24 * (i + 1)),
  }))

  const movements: StockMovementDto[] = [
    { id: 'm-1', productId: 'p-6', delta: 120, reason: 'restock', createdAt: ago(60 * 24 * 3) },
    { id: 'm-2', productId: 'p-1', delta: 80, reason: 'restock', createdAt: ago(60 * 24 * 8) },
    { id: 'm-3', productId: 'p-4', delta: 210, reason: 'restock', createdAt: ago(60 * 24 * 12) },
    { id: 'm-4', productId: 'p-7', delta: -48, reason: 'sale', createdAt: ago(60 * 24 * 5) },
    { id: 'm-5', productId: 'p-8', delta: -20, reason: 'sale', createdAt: ago(60 * 24 * 2) },
  ]

  const activities: ActivityDto[] = [
    {
      id: 'a-1',
      kind: 'inventory',
      title: 'Mise à jour inventaire',
      description: 'TRK-P4-BLK a reçu 50 nouvelles unités. Niveau de stock normalisé.',
      createdAt: ago(10),
    },
    {
      id: 'a-2',
      kind: 'ai_alert',
      title: 'Alerte IA générée',
      description: 'Taux de retour anormal détecté sur la catégorie « Accessoires ». Action requise.',
      createdAt: ago(60),
    },
  ]

  const notifications: NotificationDto[] = [
    { id: 'n-1', title: 'Stock critique', body: 'Casque SportX Pre : 2 unités restantes.', read: false, createdAt: ago(25) },
    { id: 'n-2', title: 'Rupture', body: 'Appareil Photo Hybride XT-04 est épuisé.', read: false, createdAt: ago(90) },
    { id: 'n-3', title: 'Prévision IA', body: 'Rupture probable des Écouteurs RunBeat sous 7 jours.', read: true, createdAt: ago(60 * 26) },
  ]

  return { products, movements, activities, notifications }
}

let cache: MockDb | null = null

export function db(): MockDb {
  if (cache) return cache
  try {
    const raw = localStorage.getItem(DB_KEY)
    cache = raw ? (JSON.parse(raw) as MockDb) : createSeed()
  } catch {
    cache = createSeed()
  }
  return cache
}

export function persist(): void {
  if (cache) localStorage.setItem(DB_KEY, JSON.stringify(cache))
}

export const newId = (prefix: string) => `${prefix}-${crypto.randomUUID().slice(0, 8)}`

export function logActivity(activity: Omit<ActivityDto, 'id' | 'createdAt'>): void {
  db().activities.unshift({ ...activity, id: newId('a'), createdAt: new Date().toISOString() })
  db().activities.splice(20)
}
