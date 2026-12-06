import { ref } from 'vue'

import type { HealthResponse } from '@/types/health'

export function useHealth() {
  const health = ref<HealthResponse | null>(null)
  const error = ref(false)
  const loading = ref(false)

  async function check(): Promise<void> {
    loading.value = true
    error.value = false

    try {
      const response = await fetch('/api/health', { headers: { Accept: 'application/json' } })
      health.value = (await response.json()) as HealthResponse
      error.value = !response.ok
    } catch {
      health.value = null
      error.value = true
    } finally {
      loading.value = false
    }
  }

  return { health, error, loading, check }
}
