import { apiClient } from './apiClient'
import type { AuthResponseDto, LoginRequestDto, SignupRequestDto, UserDto } from '../types/auth'

export const authService = {
  login: (data: LoginRequestDto) => apiClient.post<AuthResponseDto>('/auth/login', data),
  signup: (data: SignupRequestDto) => apiClient.post<AuthResponseDto>('/auth/signup', data),
  me: () => apiClient.get<UserDto>('/auth/me'),
  logout: () => apiClient.post<void>('/auth/logout'),
}
