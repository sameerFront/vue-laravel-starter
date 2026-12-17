<script setup lang="ts">
import 'vue-sonner/style.css'
import { ConfigProvider } from 'reka-ui'
import { RouterView } from 'vue-router'

import { Toaster } from '@/components/ui/sonner'
import { useLocaleStore } from '@/stores/locale'

const locale = useLocaleStore()
</script>

<template>
  <!-- Reka UI components (selects, menus) don't read <html dir>; they default to LTR. -->
  <ConfigProvider :dir="locale.dir">
    <RouterView />
  </ConfigProvider>
  <Toaster />
</template>
