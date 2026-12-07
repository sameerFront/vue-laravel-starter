<script setup lang="ts">
import LocaleSwitcher from '@/components/LocaleSwitcher.vue'
import AppBrand from '@/components/layout/AppBrand.vue'
import ThemeToggle from '@/components/layout/ThemeToggle.vue'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

defineSlots<{
  default?: () => unknown
  title?: () => unknown
  description?: () => unknown
}>()
</script>

<template>
  <div
    class="relative flex min-h-svh flex-col items-center justify-center bg-muted/40 px-4 py-16 text-foreground"
  >
    <div class="absolute top-4 end-4 flex items-center gap-2">
      <LocaleSwitcher />
      <ThemeToggle />
    </div>

    <main class="flex w-full max-w-md flex-col gap-6">
      <div class="flex justify-center text-lg">
        <AppBrand />
      </div>
      <Card data-test="auth-card">
        <CardHeader v-if="$slots.title || $slots.description">
          <CardTitle v-if="$slots.title"><slot name="title" /></CardTitle>
          <CardDescription v-if="$slots.description"><slot name="description" /></CardDescription>
        </CardHeader>
        <CardContent>
          <slot />
        </CardContent>
      </Card>
    </main>
  </div>
</template>
