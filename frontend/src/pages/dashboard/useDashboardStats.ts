import { onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'

import { dashboardApi } from '@/api'
import type { DashboardStats } from '@/types/dashboard'

/** Loads `/dashboard/stats` on mount; aborts the request when the page unmounts. */
export function useDashboardStats() {
  const stats = shallowRef<DashboardStats | null>(null)
  const loading = ref(true)
  const error = ref(false)
  let controller: AbortController | null = null

  async function load(): Promise<void> {
    controller?.abort()
    const current = new AbortController()
    controller = current

    loading.value = true
    error.value = false

    try {
      stats.value = await dashboardApi.stats(current.signal)
    } catch {
      if (current.signal.aborted) return
      error.value = true
    } finally {
      if (controller === current) loading.value = false
    }
  }

  onMounted(load)
  onBeforeUnmount(() => controller?.abort())

  return { stats, loading, error, reload: load }
}
