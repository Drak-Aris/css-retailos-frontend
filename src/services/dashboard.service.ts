import { apiClient } from './apiClient'
import type { DashboardDto, NotificationDto } from '../types/dashboard'

export const dashboardService = {
  get: () => apiClient.get<DashboardDto>('/dashboard'),
  listNotifications: () => apiClient.get<NotificationDto[]>('/notifications'),
  markAllNotificationsRead: () => apiClient.post<void>('/notifications/read-all'),
}
