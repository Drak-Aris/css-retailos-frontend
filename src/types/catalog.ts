/** Contrats DTO Catalogue & Stocks — alignés sur l'API backend attendue. */

export type StockStatus = 'normal' | 'low' | 'critical' | 'out'

export interface ProductDto {
  id: string
  sku: string
  name: string
  category: string
  /** Prix en FCFA (XOF), entier. */
  price: number
  quantity: number
  alertThreshold: number
  status: StockStatus
  updatedAt: string
  /** Photo du produit, absente s'il n'en a pas. */
  imageUrl?: string
}

export type ProductInputDto = Pick<ProductDto, 'sku' | 'name' | 'category' | 'price' | 'quantity' | 'alertThreshold'>

export interface ProductQueryDto {
  search?: string
  category?: string
}

export interface PageDto<T> {
  items: T[]
  page: number
  pageSize: number
  total: number
}

export interface StockSummaryDto {
  totalReferences: number
  criticalAlerts: number
  /** Somme nette des mouvements sur 30 jours. */
  monthlyMovement: number
}

export type StockMovementReason = 'restock' | 'sale' | 'correction' | 'loss'

export interface StockAdjustmentDto {
  /** Variation (positive ou négative) appliquée à la quantité. */
  delta: number
  reason: StockMovementReason
  note?: string
}

export interface StockMovementDto extends StockAdjustmentDto {
  id: string
  productId: string
  createdAt: string
}

export interface AssistantActionDto {
  id: string
  summary: string
  /** Confiance de l'IA, de 0 à 100. */
  confidence: number
  status: 'pending' | 'executed' | 'rejected' | 'failed'
  error?: string
}

export interface AssistantMessageDto {
  id: string
  role: 'user' | 'assistant'
  content: string
  createdAt: string
  /** Modifications faites ou proposées par l'IA. */
  actions?: AssistantActionDto[]
  file?: { id: string; name: string }
}

export interface UserFileDto {
  id: string
  name: string
  mimeType: string
  size: number
  createdAt: string
}
