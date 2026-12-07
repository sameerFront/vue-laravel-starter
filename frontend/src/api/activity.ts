import type { Activity, ActivityListParams } from '@/types/activity'
import type { Paginated } from '@/types/api'

import { http } from './http'

/** Audit log (requires the `activity.view` permission). Newest first. */
export const activityApi = {
  async list(params: ActivityListParams = {}, signal?: AbortSignal): Promise<Paginated<Activity>> {
    const response = await http.get<Paginated<Activity>>('/activity', { params, signal })
    return response.data
  },
}
