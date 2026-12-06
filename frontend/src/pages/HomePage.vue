<script setup lang="ts">
import { onMounted } from 'vue'

import { useHealth } from '@/composables/useHealth'

const { health, error, loading, check } = useHealth()

onMounted(check)
</script>

<template>
  <main class="mx-auto flex min-h-screen max-w-2xl flex-col justify-center gap-6 px-6 text-start">
    <h1 class="text-3xl font-bold">Laravel + Vue RTL Starter</h1>
    <p class="text-gray-600">Foundation is up. Features land wave by wave.</p>

    <section class="rounded-lg border p-4" aria-live="polite">
      <h2 class="mb-2 font-semibold">Backend health</h2>
      <p v-if="loading" data-test="health-loading">Checking…</p>
      <p v-else-if="error || !health" class="text-red-600" data-test="health-error">
        Backend unreachable or unhealthy.
      </p>
      <ul v-else class="space-y-1" data-test="health-ok">
        <li>API: {{ health.status }}</li>
        <li>Database: {{ health.services.database }}</li>
        <li>Redis: {{ health.services.redis }}</li>
      </ul>
    </section>
  </main>
</template>
