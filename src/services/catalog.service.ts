import { apiClient } from './apiClient'
import type {
  AssistantActionDto,
  AssistantMessageDto,
  PageDto,
  ProductDto,
  ProductInputDto,
  ProductQueryDto,
  StockAdjustmentDto,
  StockSummaryDto,
  UserFileDto,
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
  uploadProductImage: (id: string, file: File) => {
    const form = new FormData()
    form.append('file', file)
    return apiClient.post<ProductDto>(`/products/${id}/image`, form)
  },
  deleteProduct: (id: string) => apiClient.delete<void>(`/products/${id}`),

  // Stocks
  stockSummary: () => apiClient.get<StockSummaryDto>('/stocks/summary'),
  listInventory: (page: number, pageSize: number) =>
    apiClient.get<PageDto<ProductDto>>(`/stocks${qs({ page, pageSize })}`),
  adjustStock: (productId: string, data: StockAdjustmentDto) =>
    apiClient.post<ProductDto>(`/stocks/${productId}/adjustments`, data),

  // Assistant IA (stocks)
  assistantHistory: () => apiClient.get<AssistantMessageDto[]>('/assistant/messages?limit=30'),
  askAssistant: (content: string, fileId?: string) =>
    apiClient.post<AssistantMessageDto>('/assistant/messages', { content, fileId }),
  resolveAction: (id: string, decision: 'confirm' | 'reject') =>
    apiClient.post<AssistantActionDto>(`/assistant/actions/${id}/${decision}`),
  uploadFile: (file: File) => {
    const form = new FormData()
    form.append('file', file)
    return apiClient.post<UserFileDto>('/files', form)
  },
}
