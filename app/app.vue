<script setup lang="ts">
import { watch } from 'vue'
import { useTheme } from 'vuetify'
import { dashboardThemeKey } from '~/domain/theme'

const theme = useDashboardTheme()
const vuetify = useTheme()

watch(theme, value => {
  vuetify.change(value === 'dark' ? 'skollaDark' : 'skollaLight')
  if (import.meta.client) {
    document.documentElement.dataset.dashboardTheme = value
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', value === 'dark' ? '#0e1622' : '#f4f7fb')
    try { sessionStorage.setItem(dashboardThemeKey, value) } catch { /* The current tab can still switch themes. */ }
  }
}, { immediate: true, flush: 'sync' })
</script>

<template>
  <VApp class="dashboard-app">
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </VApp>
</template>
