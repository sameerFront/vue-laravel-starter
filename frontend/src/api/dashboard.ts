import type { DashboardStats } from '@/types/dashboard'

import { http } from './http'

interface Wrapped<T> {
  data: T
}

export const dashboardApi = {
  async stats(signal?: AbortSignal): Promise<DashboardStats> {
    const response = await http.get<Wrapped<DashboardStats>>('/dashboard/stats', { signal })
    return response.data.data
  },
}
