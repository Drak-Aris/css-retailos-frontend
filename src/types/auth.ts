/** Contrats DTO Auth — alignés sur l'API backend attendue. */

export interface UserDto {
  id: string
  firstName: string
  lastName: string
  email: string
  address?: string
  city?: string
  district?: string
  country?: string
  /** Champs de profil (Lot 3). */
  phone?: string
  bio?: string
  storeName?: string
  postalCode?: string
  taxId?: string
  /** URL (ou data-URI en mock) de la photo de profil. */
  avatarUrl?: string
  createdAt: string
}

export interface LoginRequestDto {
  email: string
  password: string
}

export interface SignupRequestDto {
  firstName: string
  lastName: string
  email: string
  password: string
  address: string
  city: string
  district: string
  country: string
}

export interface AuthResponseDto {
  accessToken: string
  user: UserDto
}
