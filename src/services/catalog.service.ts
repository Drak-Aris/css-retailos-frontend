import { apiClient } from './apiClient'
import type {
  AssistantMessageDto,
  PageDto,
  ProductDto,
  ProductInputDto,
  ProductQueryDto,
  StockAdjustmentDto,
  StockSummaryDto,
} from '../types/catalog'

function qs(params: Record<string, string | number | undefined>): string {
  const entries = Object.entries(params).filter(([, v]) => v !== undefined && v !== '')
  return entries.length ? `?${new URLSearchParams(entries.map(([k, v]) => [k, String(v)]))}` : ''
}

export const catalogService = {
  // Produits
  listProducts: (q: ProductQueryDto = {}) => apiClient.get<ProductDto[]>(`/products${qs({ ...q })}`),
  listCategories: () => apiClient.get<string[]>('/products/categories'),
  createProduct: (data: ProductInputDto) => apiClient.post<ProductDto>('/products', data),
  updateProduct: (id: string, data: ProductInputDto) => apiClient.put<ProductDto>(`/products/${id}`, data),
  deleteProduct: (id: string) => apiClient.delete<void>(`/products/${id}`),

  // Stocks
  stockSummary: () => apiClient.get<StockSummaryDto>('/stocks/summary'),
  listInventory: (page: number, pageSize: number) =>
    apiClient.get<PageDto<ProductDto>>(`/stocks${qs({ page, pageSize })}`),
  adjustStock: (productId: string, data: StockAdjustmentDto) =>
    apiClient.post<ProductDto>(`/stocks/${productId}/adjustments`, data),

  // Assistant IA (stocks)
  askAssistant: (content: string) => apiClient.post<AssistantMessageDto>('/assistant/messages', { content }),
}
