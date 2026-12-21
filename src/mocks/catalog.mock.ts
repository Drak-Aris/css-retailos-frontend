import { ApiError, registerMock } from '../services/apiClient'
import type { PageDto, ProductDto, ProductInputDto, StockAdjustmentDto, StockSummaryDto } from '../types/catalog'
import type { AssistantMessageDto } from '../types/catalog'
import { db, logActivity, newId, persist, stockStatus } from './db'

const normalize = (s: string) =>
  s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim()

function findProduct(id: string): ProductDto {
  const p = db().products.find((x) => x.id === id)
  if (!p) throw new ApiError(404, 'Produit introuvable.')
  return p
}

function validateInput(input: ProductInputDto, ignoreId?: string): void {
  if (!input.name?.trim()) throw new ApiError(422, 'Le nom est requis.')
  if (!input.sku?.trim()) throw new ApiError(422, 'Le SKU est requis.')
  const dup = db().products.some((p) => p.id !== ignoreId && p.sku.toLowerCase() === input.sku.trim().toLowerCase())
  if (dup) throw new ApiError(409, `Le SKU « ${input.sku} » existe déjà.`)
}

// ---------- Produits ----------
registerMock('GET', '/products', ({ query }) => {
  const search = normalize(query.get('search') ?? '')
  const category = query.get('category')
  return db()
    .products.filter((p) => !category || p.category === category)
    .filter((p) => !search || normalize(`${p.name} ${p.sku}`).includes(search))
})

registerMock('GET', '/products/categories', () =>
  [...new Set(db().products.map((p) => p.category))].sort((a, b) => a.localeCompare(b, 'fr')),
)

registerMock('POST', '/products', ({ body }) => {
  const input = body as ProductInputDto
  validateInput(input)
  const product: ProductDto = {
    ...input,
    name: input.name.trim(),
    sku: input.sku.trim().toUpperCase(),
    id: newId('p'),
    status: stockStatus(input.quantity, input.alertThreshold),
    updatedAt: new Date().toISOString(),
  }
  db().products.unshift(product)
  logActivity({ kind: 'product', title: 'Produit ajouté', description: `${product.name} (${product.sku}) a été ajouté au catalogue.` })
  persist()
  return product
})

registerMock('PUT', '/products/:id', ({ params, body }) => {
  const input = body as ProductInputDto
  const product = findProduct(params.id)
  validateInput(input, product.id)
  Object.assign(product, {
    ...input,
    name: input.name.trim(),
    sku: input.sku.trim().toUpperCase(),
    status: stockStatus(input.quantity, input.alertThreshold),
    updatedAt: new Date().toISOString(),
  })
  persist()
  return product
})

registerMock('DELETE', '/products/:id', ({ params }) => {
  const product = findProduct(params.id)
  db().products = db().products.filter((p) => p.id !== product.id)
  logActivity({ kind: 'product', title: 'Produit supprimé', description: `${product.name} (${product.sku}) a été retiré du catalogue.` })
  persist()
})

// ---------- Stocks ----------
const severity = { out: 0, critical: 1, low: 2, normal: 3 } as const

registerMock('GET', '/stocks/summary', (): StockSummaryDto => {
  const since = Date.now() - 30 * 24 * 3600_000
  return {
    totalReferences: db().products.length,
    criticalAlerts: db().products.filter((p) => p.status === 'critical' || p.status === 'out').length,
    monthlyMovement: db()
      .movements.filter((m) => Date.parse(m.createdAt) >= since)
      .reduce((sum, m) => sum + m.delta, 0),
  }
})

registerMock('GET', '/stocks', ({ query }): PageDto<ProductDto> => {
  const page = Math.max(1, Number(query.get('page') ?? 1))
  const pageSize = Math.min(50, Math.max(1, Number(query.get('pageSize') ?? 5)))
  // Les produits les plus urgents en premier.
  const sorted = [...db().products].sort(
    (a, b) => severity[a.status] - severity[b.status] || a.name.localeCompare(b.name, 'fr'),
  )
  return { items: sorted.slice((page - 1) * pageSize, page * pageSize), page, pageSize, total: sorted.length }
})

const reasonLabel = { restock: 'Réapprovisionnement', sale: 'Vente', correction: 'Correction', loss: 'Perte' } as const

registerMock('POST', '/stocks/:id/adjustments', ({ params, body }) => {
  const { delta, reason, note } = body as StockAdjustmentDto
  if (!Number.isInteger(delta) || delta === 0) throw new ApiError(422, 'La variation doit être un entier non nul.')
  const product = findProduct(params.id)
  if (product.quantity + delta < 0) throw new ApiError(422, `Stock insuffisant (${product.quantity} en stock).`)

  product.quantity += delta
  product.status = stockStatus(product.quantity, product.alertThreshold)
  product.updatedAt = new Date().toISOString()
  db().movements.unshift({ id: newId('m'), productId: product.id, delta, reason, note, createdAt: product.updatedAt })
  logActivity({
    kind: 'inventory',
    title: 'Mise à jour inventaire',
    description: `${product.sku} : ${delta > 0 ? '+' : ''}${delta} unités (${reasonLabel[reason]}). Stock actuel : ${product.quantity}.`,
  })
  if (product.status === 'critical' || product.status === 'out') {
    db().notifications.unshift({
      id: newId('n'),
      title: product.status === 'out' ? 'Rupture' : 'Stock critique',
      body: `${product.name} : ${product.quantity} unité(s) restante(s).`,
      read: false,
      createdAt: product.updatedAt,
    })
  }
  persist()
  return product
})

// ---------- Assistant IA (réponses simulées à partir des données) ----------
registerMock('POST', '/assistant/messages', ({ body }): AssistantMessageDto => {
  const text = normalize((body as { content: string }).content ?? '')
  const products = db().products
  const urgent = products.filter((p) => p.status === 'critical' || p.status === 'out')
  const low = products.filter((p) => p.status === 'low')
  let content: string

  if (/(rupture|critique|urgent|alerte)/.test(text)) {
    content = urgent.length
      ? `${urgent.length} produit(s) en situation critique : ${urgent.map((p) => `${p.name} (${p.quantity})`).join(', ')}.`
      : 'Aucun produit en situation critique actuellement.'
  } else if (/(reappro|commande|commander|stock)/.test(text)) {
    const list = [...urgent, ...low]
    content = list.length
      ? `Je recommande de réapprovisionner : ${list
          .map((p) => `${p.name} → ${Math.max(p.alertThreshold * 2 - p.quantity, 1)} unités`)
          .join(' ; ')}.`
      : 'Tous les niveaux de stock sont au-dessus des seuils.'
  } else {
    content = `J'analyse ${products.length} références. Demandez-moi par exemple « quels produits sont en rupture ? » ou « que dois-je réapprovisionner ? ».`
  }
  return { id: newId('msg'), role: 'assistant', content, createdAt: new Date().toISOString() }
})
