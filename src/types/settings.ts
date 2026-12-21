/** Contrats DTO Paramètres — alignés sur l'API backend attendue. */
import type { UserDto } from './auth'

export type ProfileDto = UserDto

export type PersonalInfoUpdateDto = Pick<UserDto, 'firstName' | 'lastName' | 'email' | 'phone' | 'bio' | 'storeName'>
export type AddressUpdateDto = Pick<UserDto, 'country' | 'city' | 'district' | 'address' | 'postalCode' | 'taxId'>

export interface TokenBalanceDto {
  remaining: number
  total: number
}

export interface TokenPackDto {
  id: string
  tokens: number
  /** Prix en FCFA. */
  price: number
}

export type AiTone = 'professional' | 'friendly' | 'concise' | 'enthusiastic'

export interface AiConfigDto {
  tone: AiTone
  /** Seuil de confiance (0–100) au-delà duquel l'IA agit sans approbation. */
  automationThreshold: number
  lastSyncAt: string
}

export type AiConfigUpdateDto = Pick<AiConfigDto, 'tone' | 'automationThreshold'>

export type ThemePreferenceDto = 'light' | 'dark' | 'system'

export interface SystemPreferencesDto {
  theme: ThemePreferenceDto
  language: 'fr' | 'en'
  timezone: string
}

export interface SupportMessageDto {
  subject: string
  message: string
}

export interface SupportTicketDto extends SupportMessageDto {
  id: string
  status: 'open'
  createdAt: string
}
