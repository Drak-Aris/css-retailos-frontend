import { apiClient } from './apiClient'
import type { DashboardDto, InsightsDto, NotificationDto } from '../types/dashboard'

export const dashboardService = {
  get: () => apiClient.get<DashboardDto>('/dashboard'),
  getInsights: () => apiClient.get<InsightsDto>('/dashboard/insights'),
  refreshInsights: () => apiClient.post<InsightsDto>('/dashboard/insights/refresh'),
  listNotifications: () => apiClient.get<NotificationDto[]>('/notifications'),
  markAllNotificationsRead: () => apiClient.post<void>('/notifications/read-all'),
}
