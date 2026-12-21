import { apiClient } from './apiClient'
import type {
  AddressUpdateDto,
  AiConfigDto,
  AiConfigUpdateDto,
  PersonalInfoUpdateDto,
  ProfileDto,
  SupportMessageDto,
  SupportTicketDto,
  SystemPreferencesDto,
  TokenBalanceDto,
  TokenPackDto,
} from '../types/settings'

export const settingsService = {
  // Profil
  getProfile: () => apiClient.get<ProfileDto>('/me/profile'),
  updatePersonalInfo: (data: PersonalInfoUpdateDto) => apiClient.patch<ProfileDto>('/me/profile', data),
  updateAddress: (data: AddressUpdateDto) => apiClient.patch<ProfileDto>('/me/address', data),
  /** En production : multipart/form-data. Le mock accepte un data-URI. */
  uploadAvatar: (dataUrl: string) => apiClient.put<ProfileDto>('/me/avatar', { dataUrl }),

  // Tokens IA
  getTokenBalance: () => apiClient.get<TokenBalanceDto>('/me/tokens'),
  listTokenPacks: () => apiClient.get<TokenPackDto[]>('/tokens/packs'),
  purchaseTokens: (packId: string) => apiClient.post<TokenBalanceDto>('/me/tokens/purchases', { packId }),

  // Support
  sendSupportMessage: (data: SupportMessageDto) => apiClient.post<SupportTicketDto>('/support/tickets', data),

  // Configuration IA
  getAiConfig: () => apiClient.get<AiConfigDto>('/settings/ai'),
  updateAiConfig: (data: AiConfigUpdateDto) => apiClient.put<AiConfigDto>('/settings/ai', data),
  syncKnowledgeBase: () => apiClient.post<AiConfigDto>('/settings/ai/sync'),

  // Préférences système
  getPreferences: () => apiClient.get<SystemPreferencesDto>('/me/preferences'),
  updatePreferences: (data: SystemPreferencesDto) => apiClient.put<SystemPreferencesDto>('/me/preferences', data),
}
